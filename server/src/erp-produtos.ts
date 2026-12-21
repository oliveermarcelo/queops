/**
 * Recebe produto do ERP — o outro lado da API v1.
 *
 * O ERP manda o produto no MESMO formato em que a loja o devolve
 * (`GET /api/v1/products`), o que evita duas linguagens para a mesma coisa: o
 * time do ERP lê um item, muda o preço e devolve o mesmo objeto.
 *
 * Três regras governam a gravação, e as três existem por um motivo específico:
 *
 *   1. CAMPO TRAVADO NÃO É SOBRESCRITO. Quando alguém edita preço ou estoque no
 *      painel, aquele campo entra em `locked_fields` e passa a ignorar o ERP. É
 *      o que concilia "o ERP é a fonte da verdade" com "o painel precisa ter
 *      autonomia": sem isso, a correção feita à mão volta sozinha no próximo
 *      ciclo e a conclusão de quem cuida da loja é "o site está com defeito".
 *
 *   2. A RESPOSTA DIZ O QUE FOI APLICADO E O QUE FOI IGNORADO. Recusar a
 *      requisição inteira por causa de um campo travado faria o ERP repetir
 *      para sempre um envio que nunca vai passar; responder 200 mudo faria ele
 *      acreditar que aplicou. Aceitar o que dá e relatar o resto é a única
 *      saída que deixa os dois lados sabendo o que aconteceu.
 *
 *   3. CAMPO DESCONHECIDO VIRA AVISO, NÃO ERRO. Um `preco` no lugar de `price`
 *      seria aceito em silêncio e o preço nunca mudaria — defeito caro e
 *      invisível. O aviso aparece na resposta, e a gravação continua.
 */

import { q, type Q, type Row } from './db.ts';
import { traduzirCodigo } from './erp-categorias.ts';
import { FABRICACAO_MAX_DIAS } from './fabricacao.ts';
import { round2 } from './http.ts';
import { baixarImagem, ehUrlDeMidia } from './midia.ts';
import { pesoEmGramas } from './pricing.ts';
import { safeImageUrl } from './routes/admin.ts';
import { getSettings } from './store.ts';

/** Campos que o ERP pode gravar → coluna correspondente. */
const CAMPOS: Record<string, string> = {
  sku: 'sku',
  name: 'name',
  category: 'category',
  subcategory: 'subcategory',
  categoryLabel: 'category_label',
  description: 'description',
  longDescription: 'long_description',
  price: 'price',
  oldPrice: 'old_price',
  stock: 'stock',
  image: 'image',
  // `weight` do ERP é o peso em quilos e vai para a coluna numérica. O texto de
  // medida da vitrine é outro campo, `weightLabel`.
  weight: 'weight_kg',
  weightLabel: 'weight',
  // Dias úteis de fabricação (0 = pronta entrega). Somado ao prazo do frete.
  productionDays: 'production_days',
  // Medidas da CAIXA DE ENVIO, em centímetros (0 = não informada).
  height: 'height_cm',
  width: 'width_cm',
  length: 'length_cm',
  tag: 'tag',
  ingredients: 'ingredients',
  highlight: 'highlight',
  active: 'active',
};

/**
 * Campos aceitos no corpo que não viram coluna diretamente.
 *
 * `categoryCode` está aqui porque é resolvido antes do laço: ele consulta a
 * amarração e preenche `category` e `subcategory` juntos. Sem entrar nesta
 * lista, o laço o trataria como campo desconhecido e devolveria um aviso
 * dizendo que o campo pedido pelo próprio integrador não é gravável.
 */
const EXTRAS = new Set(['id', 'categoryCode', 'image']);

export interface ResultadoGravacao {
  id: string;
  ok: boolean;
  /** Verdadeiro quando o produto não existia e foi criado agora. */
  criado: boolean;
  /** Campos gravados. */
  applied: string[];
  /** Campos recusados, com o motivo — hoje só `locked_in_panel`. */
  ignored: { field: string; reason: string }[];
  /** Problemas que não impedem a gravação, mas que o ERP precisa saber. */
  warnings: string[];
  /** Preenchido quando nada foi gravado. */
  error?: { code: string; message: string };
}

export function camposTravados(row: Row | null): string[] {
  const bruto = String(row?.locked_fields ?? '');
  return bruto.split(',').map((x) => x.trim()).filter((x) => x !== '');
}

/** Texto para a coluna, sem duplicatas e em ordem estável. */
export function serializarTravas(campos: Iterable<string>): string {
  return [...new Set([...campos].filter((c) => c in CAMPOS))].sort().join(',').slice(0, 255);
}

interface Convertido {
  valor: unknown;
  erro?: string;
  aviso?: string;
}

/**
 * Converte e valida um campo do DTO para o formato da coluna.
 *
 * Exportada para o teste. É aqui que moram as decisões que custam dinheiro em
 * silêncio — peso na unidade errada, saldo arredondado —, e testá-las por
 * dentro é bem mais barato que reproduzi-las por HTTP com banco.
 */
/** Acima disto a medida é gravada, mas com aviso: quase sempre é cadastro errado. */
export const DIMENSAO_ALTA_CM = 300;
/** Acima disto é recusada: dez metros de caixa é unidade trocada, não produto. */
export const DIMENSAO_MAX_CM = 1000;

export function converter(campo: string, valor: unknown): Convertido {
  const texto = (max: number): Convertido => ({ valor: String(valor ?? '').slice(0, max) });

  switch (campo) {
    case 'name': {
      const n = String(valor ?? '').trim().slice(0, 255);
      if (n === '') return { valor: null, erro: 'name não pode ser vazio' };
      return { valor: n };
    }
    case 'price':
    case 'oldPrice': {
      const n = Number(valor);
      if (!Number.isFinite(n) || n < 0) {
        return { valor: null, erro: `${campo} precisa ser um número maior ou igual a zero` };
      }
      // oldPrice zero significa "sem preço de" — a coluna aceita nulo.
      if (campo === 'oldPrice' && n === 0) return { valor: null };
      return { valor: round2(n) };
    }
    /*
     * Estoque aceita fração.
     *
     * Exigia inteiro, e o ERP trabalha o saldo como número fracionário —
     * então 7,5 era recusado com 422. A alternativa que parece gentil (aceitar
     * e arredondar) é pior: os dois sistemas passariam a discordar do saldo em
     * silêncio, cada um confiante no seu número, e a diferença só apareceria
     * num inventário meses depois.
     *
     * Três casas é o que a coluna guarda; mandar mais é arredondado aqui, com
     * aviso, para o ERP saber que o valor gravado não é idêntico ao enviado.
     */
    case 'stock': {
      const n = Number(valor);
      if (!Number.isFinite(n) || n < 0) {
        return { valor: null, erro: 'stock precisa ser um número maior ou igual a zero' };
      }
      const gravado = Math.round(n * 1000) / 1000;
      if (gravado !== n) {
        return {
          valor: gravado,
          aviso: `stock ${n} foi arredondado para ${gravado}: a loja guarda 3 casas decimais.`,
        };
      }
      return { valor: gravado };
    }
    /*
     * `weight` é o peso em QUILOS, número.
     *
     * Era texto livre, e o frete tentava achar o peso no meio da frase —
     * "0,2kg" nenhum sistema lê como número, e "Base 15cm · cobre", que também
     * caía aqui, não é peso nenhum.
     *
     * Peso errado é prejuízo silencioso: ninguém abre chamado porque o frete
     * saiu barato. Por isso todo caminho duvidoso aqui devolve aviso, e o
     * único erro possível é texto que não tem número.
     */
    case 'weight': {
      if (valor === null || valor === undefined || String(valor).trim() === '') {
        return {
          valor: 0,
          aviso: 'weight vazio: a cotação de frete deste produto vai usar o peso padrão de 500 g.',
        };
      }

      const bruto = String(valor).trim();
      // Número, ou texto que é só um número ("0.2", "0,2"): quilos, direto.
      const limpo = bruto.replace(',', '.');
      if (/^\d+(\.\d+)?$/.test(limpo)) {
        const kg = Math.round(Number(limpo) * 1000) / 1000;
        if (kg === 0) {
          return {
            valor: 0,
            aviso: 'weight 0: a cotação de frete deste produto vai usar o peso padrão de 500 g.',
          };
        }
        /*
         * Erro de unidade é a falha mais provável deste campo, e a mais cara:
         * gramas no lugar de quilos multiplica o peso por mil e o frete
         * cotado deixa de ter relação com a realidade. Não recuso — não me
         * cabe decidir que a loja nunca vai vender algo de 150 kg — mas
         * ninguém pode dizer que não foi avisado.
         */
        if (kg > 100) {
          return {
            valor: kg,
            aviso: `weight ${kg} kg é um valor alto. A unidade esperada é QUILO — se o ERP `
              + `enviou gramas, o valor correto seria ${Math.round(kg) / 1000} kg.`,
          };
        }
        return { valor: kg };
      }

      // Texto com unidade ("0,2kg", "800 g"): aceito para não quebrar o que já
      // está integrado, convertido, e avisado — o campo agora é numérico.
      const gramas = pesoEmGramas(bruto, -1);
      if (gramas <= 0) {
        return {
          valor: null,
          erro: `weight "${bruto}" não tem número que dê para ler como peso. `
            + 'O campo agora é numérico, em quilos (ex.: 0.2). Texto de medida vai em weightLabel.',
        };
      }
      return {
        valor: Math.round(gramas) / 1000,
        aviso: `weight "${bruto}" foi lido como ${Math.round(gramas) / 1000} kg. O campo agora é `
          + 'numérico, em quilos — mande 0.2 em vez de "0,2kg".',
      };
    }
    /*
     * `image` NÃO é gravada por aqui — o download acontece em
     * `gravarProdutoDoErp`, fora do laço, porque é assíncrono.
     *
     * Este caso existe só para a TRAVA: quando a lojista troca a foto pelo
     * painel, `travarCamposEditados` compara o valor novo com o antigo e
     * precisa de uma conversão que não falhe. Sem ele, a conversão caía no
     * `default` ("campo não gravável"), a comparação era pulada, e a foto
     * escolhida à mão voltava a ser sobrescrita pelo ERP no ciclo seguinte.
     */
    case 'image':
      return texto(500);
    case 'weightLabel':
      // Só rótulo de vitrine ("Base 15cm · cobre"). Não influencia frete.
      return texto(120);
    /*
     * `productionDays` é o prazo de fabricação em DIAS ÚTEIS, inteiro.
     *
     * Vazio e nulo valem zero (pronta entrega): é assim que se desliga o prazo
     * de um produto, e recusar obrigaria o ERP a saber mandar 0 em vez de nada.
     *
     * Fração é arredondada PARA CIMA, com aviso. Arredondar para baixo
     * prometeria a entrega um dia antes do que a fábrica consegue — e prazo
     * estourado é reclamação certa, enquanto um dia de folga ninguém nota.
     */
    case 'productionDays': {
      if (valor === null || valor === undefined || String(valor).trim() === '') {
        return { valor: 0 };
      }
      const n = Number(String(valor).trim().replace(',', '.'));
      if (!Number.isFinite(n) || n < 0) {
        return {
          valor: null,
          erro: 'productionDays precisa ser um número de dias maior ou igual a zero',
        };
      }
      if (n > FABRICACAO_MAX_DIAS) {
        return {
          valor: null,
          erro: `productionDays ${n} passa do limite de ${FABRICACAO_MAX_DIAS} dias. `
            + 'A unidade esperada é DIA ÚTIL.',
        };
      }
      const dias = Math.ceil(n);
      if (dias !== n) {
        return {
          valor: dias,
          aviso: `productionDays ${n} foi arredondado para ${dias}: o prazo é em dias inteiros.`,
        };
      }
      return { valor: dias };
    }
    /*
     * Medidas da caixa de envio, em CENTÍMETROS, com até 2 casas.
     *
     * Vazio, nulo e zero valem "não informada": a cotação segue pelas medidas
     * mínimas de postagem. Os dois avisos existem porque o erro de unidade é o
     * mais provável e o mais caro — o ERP guarda em metros e converte antes
     * de enviar. Esquecer a conversão manda 0.9 no lugar de 90, e a caixa de
     * quase um metro é cotada como envelope; converter duas vezes manda 9000.
     * Nenhum dos dois é recusado (caixa de 0,8 cm não existe, mas a loja não
     * sabe o que o ERP quis dizer): grava e avisa, com a conta feita.
     */
    case 'height':
    case 'width':
    case 'length': {
      if (valor === null || valor === undefined || String(valor).trim() === '') {
        return { valor: 0 };
      }
      const n = Number(String(valor).trim().replace(',', '.'));
      if (!Number.isFinite(n) || n < 0) {
        return {
          valor: null,
          erro: `${campo} precisa ser um número de centímetros maior ou igual a zero`,
        };
      }
      if (n > DIMENSAO_MAX_CM) {
        return {
          valor: null,
          erro: `${campo} ${n} passa do limite de ${DIMENSAO_MAX_CM} cm. A unidade esperada é CENTÍMETRO.`,
        };
      }
      const cm = Math.round(n * 100) / 100;
      if (cm > DIMENSAO_ALTA_CM) {
        return {
          valor: cm,
          aviso: `${campo} ${cm} cm é uma medida alta (${(cm / 100).toFixed(2)} m). A unidade `
            + 'esperada é CENTÍMETRO, e a medida é a da caixa de envio — confira o cadastro.',
        };
      }
      if (cm > 0 && cm < 1) {
        return {
          valor: cm,
          aviso: `${campo} ${cm} cm é menos de 1 centímetro. A unidade esperada é CENTÍMETRO — `
            + `se o ERP guarda em metros, o valor certo seria ${Math.round(cm * 10000) / 100}.`,
        };
      }
      return { valor: cm };
    }
    case 'highlight':
    case 'active':
      return { valor: valor === true || valor === 1 || valor === '1' || valor === 'true' ? 1 : 0 };
    case 'subcategory':
    case 'tag': {
      const t = String(valor ?? '').trim().slice(0, 100);
      return { valor: t === '' ? null : t };
    }
    case 'sku':
      return texto(64);
    case 'category':
      return texto(100);
    case 'categoryLabel':
      return texto(120);
    case 'description':
    case 'ingredients':
      return texto(2000);
    case 'longDescription':
      return texto(20000);
    default:
      return { valor: null, erro: 'campo não gravável' };
  }
}

/**
 * Grava (cria ou atualiza) um produto vindo do ERP.
 *
 * `id` identifica o produto — é a mesma chave devolvida na leitura. Só os
 * campos presentes no corpo são tocados: mandar `{ "price": 10 }` muda o preço
 * e não zera o resto, o que permite ao ERP enviar apenas o que ele controla.
 */
export async function gravarProdutoDoErp(
  id: string,
  dto: Record<string, unknown>,
  exec: Q = q,
): Promise<ResultadoGravacao> {
  const resultado: ResultadoGravacao = {
    id, ok: false, criado: false, applied: [], ignored: [], warnings: [],
  };

  if (id === '' || id.length > 100) {
    resultado.error = { code: 'invalid_id', message: 'Informe um id de até 100 caracteres.' };
    return resultado;
  }

  const atual = await exec.one('SELECT * FROM products WHERE id = ?', [id]);
  const travados = new Set(camposTravados(atual));
  const criando = atual === null;

  const colunas: string[] = [];
  const valores: unknown[] = [];

  /*
   * `categoryCode` — a categoria pelo código do ERP.
   *
   * Tratado fora do laço porque não é um campo: é uma tradução que consulta o
   * banco e resolve DUAS colunas (category e subcategory) de uma vez.
   *
   * A regra que mais importa aqui é o que fazer quando o código não tem
   * destino. A resposta é: aceitar o produto e NÃO mexer na categoria dele.
   * Recusar travaria o ciclo inteiro do ERP por uma decisão que é do dono da
   * loja; e apagar a categoria de um produto que já está na vitrine seria
   * tirá-lo do ar por causa de uma amarração pendente. Produto novo entra sem
   * categoria — invisível na loja, contado na tela de Categorias — e produto
   * antigo fica onde está. Nos dois casos, com aviso.
   */
  const temCodigo = 'categoryCode' in dto
    && dto.categoryCode !== null
    && String(dto.categoryCode ?? '').trim() !== '';

  if (temCodigo) {
    if (travados.has('category')) {
      resultado.ignored.push({ field: 'categoryCode', reason: 'locked_in_panel' });
    } else {
      const code = String(dto.categoryCode).trim();
      const { destino, conhecido, nome } = await traduzirCodigo(code, exec);

      if (destino !== null) {
        colunas.push('category', 'subcategory', 'pending_category_code');
        valores.push(destino.category, destino.subcategory, '');
        resultado.applied.push('categoryCode');
      } else {
        /*
         * Código sem destino: o produto guarda qual código estava esperando.
         *
         * É o que permite liberá-lo sozinho no instante da amarração, sem o
         * ERP reenviar nada. E isso importa porque o ERP guarda "essa
         * categoria eu já mandei" para não mandar de novo: se depender de
         * reenvio, ele nunca reenvia, e o produto fica invisível para sempre —
         * sem erro em lugar nenhum, que é a pior forma de quebrar.
         */
        colunas.push('pending_category_code');
        valores.push(code.slice(0, 60));

        resultado.warnings.push(
          !conhecido
            ? `categoryCode "${code}" não veio em nenhuma carga de categorias. Envie `
              + 'PUT /api/v1/categories/{code} antes do produto. O produto foi gravado e entra na '
              + 'vitrine assim que o código existir e for amarrado — não é preciso reenviá-lo.'
            : `categoryCode "${code}" (${nome}) ainda não está amarrado a uma categoria da loja. `
              + 'O produto foi gravado e fica fora da vitrine até a amarração em '
              + 'Painel → Categorias do ERP; quando ela acontecer, ele entra sozinho.',
        );
      }
    }
  }

  /*
   * `image` — o ERP manda o ENDEREÇO, a loja baixa o ARQUIVO.
   *
   * Fora do laço porque baixar é assíncrono, e porque a decisão não é só
   * converter um valor: é preciso saber se aquela mesma origem já foi baixada
   * antes.
   *
   * Antes a loja guardava o endereço como veio. Três problemas, e os três
   * apareceram: a vitrine ficava refém do servidor do ERP, endereço de rede
   * interna não funciona de fora, e nada garantia que aquilo era imagem. Agora
   * a foto vira arquivo da loja no mesmo instante em que o produto chega — que
   * é o que faz "o produto já vem com imagem" ser verdade.
   *
   * Falha ao baixar NÃO derruba a gravação. O produto é bem mais importante
   * que a foto dele: recusar o produto inteiro porque uma URL respondeu 404
   * travaria o ciclo do ERP por causa de uma imagem.
   */
  if ('image' in dto) {
    if (travados.has('image')) {
      resultado.ignored.push({ field: 'image', reason: 'locked_in_panel' });
    } else {
      const bruto = String(dto.image ?? '').trim().slice(0, 500);

      if (bruto === '') {
        colunas.push('image', 'image_source');
        valores.push('', '');
        resultado.applied.push('image');
      } else if (ehUrlDeMidia(bruto)) {
        // Já é um arquivo nosso: o ERP está devolvendo o que leu da loja.
        colunas.push('image');
        valores.push(bruto);
        resultado.applied.push('image');
      } else if (!safeImageUrl(bruto)) {
        resultado.error = {
          code: 'invalid_field',
          message: 'image não é um endereço de imagem aceito',
        };
        return resultado;
      } else if (atual !== null && String(atual.image_source ?? '') === bruto
                 && String(atual.image ?? '') !== '') {
        /*
         * Mesma origem de antes: não baixa de novo.
         *
         * Sem isto, cada ciclo de sincronização baixaria as mil e quatrocentas
         * fotos para chegar exatamente no mesmo arquivo — o nome é o hash do
         * conteúdo, então o resultado seria idêntico.
         */
        resultado.ignored.push({ field: 'image', reason: 'unchanged' });
      } else {
        const baixada = await baixarImagem(bruto);
        if (baixada.erro !== '') {
          resultado.warnings.push(
            `image não foi gravada: ${baixada.erro} O produto foi salvo sem mexer na foto atual.`,
          );
        } else {
          colunas.push('image', 'image_source');
          valores.push(baixada.url, bruto);
          resultado.applied.push('image');
        }
      }
    }
  }

  for (const [campo, valor] of Object.entries(dto)) {
    if (EXTRAS.has(campo)) continue;
    if (!(campo in CAMPOS)) {
      resultado.warnings.push(`campo "${campo}" não é gravável e foi ignorado`);
      continue;
    }
    if (travados.has(campo)) {
      resultado.ignored.push({ field: campo, reason: 'locked_in_panel' });
      continue;
    }
    const { valor: convertido, erro, aviso } = converter(campo, valor);
    if (erro !== undefined) {
      resultado.error = { code: 'invalid_field', message: erro };
      return resultado;
    }
    if (aviso !== undefined) resultado.warnings.push(aviso);
    colunas.push(CAMPOS[campo]);
    valores.push(convertido);
    resultado.applied.push(campo);
  }

  if (criando && !resultado.applied.includes('name')) {
    resultado.error = {
      code: 'missing_name',
      message: 'Produto novo precisa de "name". Para atualizar um existente, confira o id.',
    };
    return resultado;
  }

  if (colunas.length === 0) {
    // Nada a gravar não é erro: pode ser um ciclo em que tudo estava travado.
    resultado.ok = true;
    return resultado;
  }

  if (criando) {
    /*
     * PRODUTO NOVO NASCE RETIDO, quando a loja está configurada assim.
     *
     * O motivo é o card duplicado. Quando existe um grupo de variações e o ERP
     * cria a variação nova, ela apareceria na vitrine como card solto AO LADO
     * do card do grupo — a mesma peça em dois lugares, sem erro em lugar
     * nenhum, até alguém reparar. O ERP pediu explicitamente que isso não
     * pudesse acontecer em silêncio.
     *
     * A retenção mora numa coluna da LOJA (`pending_group`), e não em
     * `active`. `active` é do ERP: ele manda, e manda de novo a cada ciclo —
     * se a retenção morasse ali, o envio seguinte publicaria o produto sozinho
     * e a conferência não teria valido nada.
     *
     * Vale só para quem é CRIADO aqui. Produto que já estava na loja não é
     * tocado, e atualização nenhuma volta a reter: ninguém perde da vitrine um
     * produto que já estava vendendo.
     */
    const reter = (await getSettings(exec)).holdNewProducts !== false;
    if (reter) {
      colunas.push('pending_group');
      valores.push(1);
      resultado.warnings.push(
        'Produto criado e RETIDO para conferência: ele não aparece na vitrine até alguém '
        + 'liberá-lo em Painel → Variações, onde dá para publicá-lo solto ou anexá-lo a um grupo. '
        + 'Isso evita que uma variação nova apareça como card duplicado ao lado do grupo. '
        + 'A retenção é desligável em Painel → Configurações.',
      );
    }
    await exec.run(
      `INSERT INTO products (id, ${colunas.join(', ')}) VALUES (?${', ?'.repeat(colunas.length)})`,
      [id, ...valores],
    );
    resultado.criado = true;
  } else {
    await exec.run(
      `UPDATE products SET ${colunas.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
      [...valores, id],
    );
  }

  /*
   * Categoria que não existe na loja não impede a gravação, mas o produto não
   * aparece em menu nenhum — fica só na busca. Avisar é o que evita a pergunta
   * "cadastrei e não apareceu".
   */
  const categoria = String(dto.category ?? (atual?.category ?? ''));
  if (categoria !== '') {
    const existe = await exec.one('SELECT id FROM categories WHERE id = ?', [categoria]);
    if (existe === null) {
      resultado.warnings.push(
        `a categoria "${categoria}" não existe na loja: o produto não vai aparecer no menu. `
        + 'Cadastre a categoria no painel ou use uma existente.',
      );
    }
  }

  resultado.ok = true;
  return resultado;
}

/** Os campos que podem ser travados — os mesmos que o ERP grava. */
export const CAMPOS_TRAVAVEIS: readonly string[] = Object.keys(CAMPOS);

/** A coluna do banco de um campo da API, ou vazio se o campo não existe. */
export function colunaDoCampo(campo: string): string {
  return campo in CAMPOS ? CAMPOS[campo] : '';
}

const CAMPOS_NUMERICOS = new Set([
  'price', 'oldPrice', 'stock', 'weight', 'productionDays', 'height', 'width', 'length',
  'highlight', 'active',
]);

/**
 * Dois valores de um campo são o MESMO valor?
 *
 * A comparação antiga confundia "vazio" com "mudou", e travava campo que
 * ninguém tinha editado:
 *
 *   - texto NULL no banco (descrição que o ERP nunca mandou) e '' vindo do
 *     formulário: os dois são "sem descrição", e a descrição travava no
 *     primeiro salvamento — bastava abrir o produto para subir uma foto;
 *   - descrição com quebra de linha do Windows (\r\n) no banco: a caixa de
 *     texto do navegador devolve \n, e era lida como edição;
 *   - preço antigo 0.00 no banco e vazio no formulário, o mesmo defeito.
 *
 * Número compara como número (vazio = 0, três casas); texto compara sem
 * espaço nas pontas e com a quebra de linha normalizada.
 */
export function mesmoValor(campo: string, a: unknown, b: unknown): boolean {
  if (CAMPOS_NUMERICOS.has(campo)) {
    const numero = (v: unknown): number => {
      if (v === true) return 1;
      const n = Number(v ?? 0);
      return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
    };
    return numero(a) === numero(b);
  }
  const texto = (v: unknown): string => String(v ?? '').replace(/\r\n?/g, '\n').trim();
  return texto(a) === texto(b);
}

/**
 * Marca como travados os campos que uma edição do painel mudou de fato.
 *
 * Chamado quando a lojista salva um produto: o que ela ajustou passa a resistir
 * ao ERP. Comparação por valor, e não "veio no corpo": o painel envia o produto
 * inteiro a cada salvamento, então tratar tudo como edição travaria o cadastro
 * completo no primeiro clique — e o ERP nunca mais atualizaria nada.
 *
 * `somente` restringe a trava aos campos que a pessoa REALMENTE editou na
 * tela. Comparar só com o banco não basta: a tela do painel pode estar aberta
 * há horas, e nesse meio-tempo o ERP atualizou nome, estoque ou preço. O
 * formulário devolvia o valor antigo, que diferia do banco, e o campo travava
 * — com o valor velho por cima do novo. Foi assim que nomes corrigidos no ERP
 * "voltavam" e ficavam presos sem ninguém ter mexido neles.
 */
export async function travarCamposEditados(
  id: string,
  dto: Record<string, unknown>,
  antes: Row | null,
  exec: Q = q,
  somente: ReadonlySet<string> | null = null,
): Promise<string[]> {
  if (antes === null) return [];

  const mudados: string[] = [];
  for (const [campo, valor] of Object.entries(dto)) {
    if (!(campo in CAMPOS)) continue;
    if (somente !== null && !somente.has(campo)) continue;
    const { valor: convertido, erro } = converter(campo, valor);
    if (erro !== undefined) continue;
    if (!mesmoValor(campo, convertido, antes[CAMPOS[campo]])) mudados.push(campo);
  }
  if (mudados.length === 0) return camposTravados(antes);

  const todos = serializarTravas([...camposTravados(antes), ...mudados]);
  await exec.run('UPDATE products SET locked_fields = ? WHERE id = ?', [todos, id]);
  return todos.split(',').filter((x) => x !== '');
}

/** Solta as travas de um produto: ele volta a seguir o ERP. */
export async function destravarCampos(
  id: string,
  campos: string[] | null,
  exec: Q = q,
): Promise<string[]> {
  const atual = await exec.one('SELECT locked_fields FROM products WHERE id = ?', [id]);
  if (atual === null) return [];
  const restantes = campos === null
    ? []
    : camposTravados(atual).filter((c) => !campos.includes(c));
  await exec.run('UPDATE products SET locked_fields = ? WHERE id = ?', [
    serializarTravas(restantes), id,
  ]);
  return restantes;
}

/**
 * Trava campos À MÃO, sem editar o valor.
 *
 * Até aqui a única forma de travar era mudar o campo e salvar. Faltava o caso
 * de quem quer o valor que já está lá e não quer que o ERP mexa — para travar,
 * tinha que alterar o nome e voltar atrás. Agora a trava é uma escolha direta.
 *
 * `ids` é obrigatório de propósito: soltar tudo é seguro (o ERP volta a
 * mandar), travar tudo não é — "travar o estoque do catálogo inteiro" num
 * clique faria a loja vender sem saldo. Travar em massa é sempre nos produtos
 * escolhidos.
 *
 * Devolve quantos produtos ganharam ao menos uma trava nova.
 */
export async function travarEmMassa(
  ids: string[],
  campos: string[],
  exec: Q = q,
): Promise<number> {
  const novos = campos.filter((c) => c in CAMPOS);
  if (ids.length === 0 || novos.length === 0) return 0;

  const linhas = await exec.all(
    `SELECT id, locked_fields FROM products WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids,
  );
  const porResultado = new Map<string, string[]>();
  for (const linha of linhas) {
    const antes = camposTravados(linha);
    if (novos.every((c) => antes.includes(c))) continue;
    const chave = serializarTravas([...antes, ...novos]);
    const lista = porResultado.get(chave);
    if (lista) lista.push(String(linha.id));
    else porResultado.set(chave, [String(linha.id)]);
  }

  let mudados = 0;
  for (const [travas, lista] of porResultado) {
    for (let i = 0; i < lista.length; i += 500) {
      const lote = lista.slice(i, i + 500);
      await exec.run(
        `UPDATE products SET locked_fields = ? WHERE id IN (${lote.map(() => '?').join(',')})`,
        [travas, ...lote],
      );
      mudados += lote.length;
    }
  }
  return mudados;
}

/**
 * Solta travas de VÁRIOS produtos de uma vez.
 *
 * `ids` nulo = o catálogo inteiro; `campos` nulo = todas as travas. Devolve
 * quantos produtos mudaram de fato — produto que não tinha a trava pedida não
 * conta, para a tela não anunciar "1.456 liberados" quando liberou 47.
 *
 * Soltar a trava NÃO muda o valor: o produto continua com o que está gravado
 * até o ERP enviar de novo. A tela diz isso, porque a leitura natural de
 * "voltar a seguir o ERP" é que o valor do ERP volta na hora.
 */
export async function destravarEmMassa(
  ids: string[] | null,
  campos: string[] | null,
  exec: Q = q,
): Promise<number> {
  if (ids !== null && ids.length === 0) return 0;
  const soltar = campos === null ? null : new Set(campos.filter((c) => c in CAMPOS));
  if (soltar !== null && soltar.size === 0) return 0;

  const linhas = ids === null
    ? await exec.all("SELECT id, locked_fields FROM products WHERE locked_fields <> ''")
    : await exec.all(
      `SELECT id, locked_fields FROM products
        WHERE locked_fields <> '' AND id IN (${ids.map(() => '?').join(',')})`,
      ids,
    );

  // Agrupa por resultado: o catálogo tem poucas combinações de travas, então
  // são poucos UPDATEs largos em vez de um por produto.
  const porResultado = new Map<string, string[]>();
  for (const linha of linhas) {
    const antes = camposTravados(linha);
    const depois = soltar === null ? [] : antes.filter((c) => !soltar.has(c));
    if (depois.length === antes.length) continue;
    const chave = serializarTravas(depois);
    const lista = porResultado.get(chave);
    if (lista) lista.push(String(linha.id));
    else porResultado.set(chave, [String(linha.id)]);
  }

  let mudados = 0;
  for (const [travas, lista] of porResultado) {
    for (let i = 0; i < lista.length; i += 500) {
      const lote = lista.slice(i, i + 500);
      await exec.run(
        `UPDATE products SET locked_fields = ? WHERE id IN (${lote.map(() => '?').join(',')})`,
        [travas, ...lote],
      );
      mudados += lote.length;
    }
  }
  return mudados;
}
