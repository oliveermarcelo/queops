/**
 * Rotas públicas da loja: sessão, catálogo, cotação, pedido e carrinho
 * abandonado. Nada aqui exige login — mas nada aqui confia em preço vindo
 * do navegador.
 */

import { Router, type Request } from 'express';

import { csrfToken, currentAdmin, currentCustomerId } from '../auth.ts';
import { nextCounter, q, transaction } from '../db.ts';
import { bannersDaVitrine, getBanners } from '../banners.ts';
import { fail } from '../errors.ts';
import { config } from '../config.ts';
import {
  body, bodyInt, bodyStr, dateBR, dateSP, digits, jsonOk, validCpf, validEmail,
} from '../http.ts';
import {
  ambiente, cobrar, consultarPedido, credenciais, habilitado, PROVEDOR,
  type CobrancaCartao, type CobrancaPix,
} from '../payments/mercadopago.ts';
import { aplicarPagamento, cancelarSemCobranca } from '../payments/pedidos.ts';
import {
  dadosDaTransportadora, deliveryDaysFor, normalizeCep, quoteCart, ufFromCep,
  type ShippingResult,
} from '../pricing.ts';
import { fireWebhooks } from '../providers.ts';
import {
  fetchProducts, getSettings, getShipping, montarMenu, productRowToApi, publicSettings,
} from '../store.ts';
import { carregarGrupos } from '../variacoes.ts';
import { h } from './helpers.ts';

export const publicRoutes = Router();

// GET /api/session — token CSRF + quem está logado (loja e painel)
publicRoutes.get('/session', h(async (req, res) => {
  const admin = await currentAdmin(req);
  jsonOk(res, {
    csrfToken: await csrfToken(req),
    admin: admin ? { name: admin.name, email: admin.email } : null,
    customer: currentCustomerId(req) !== null,
  });
}));

/**
 * GET /api/payments/config — o que o navegador precisa para cobrar na página.
 *
 * A `publicKey` é pública por definição: serve só para o SDK do Mercado Pago
 * tokenizar o cartão no navegador, e é com ela que o número do cartão vai
 * direto para o Mercado Pago sem passar pelo nosso servidor. O `accessToken`,
 * esse sim secreto, NUNCA sai daqui.
 *
 * Quando o meio de pagamento não está configurado, a resposta diz
 * `enabled: false` — e a tela mostra o aviso em vez de um botão que só falharia
 * no fim do preenchimento.
 */
publicRoutes.get('/payments/config', h(async (_req, res) => {
  const settings = await getSettings();
  const metodos = (settings.payments ?? {}) as Record<string, boolean>;
  const cred = (await habilitado()) ? await credenciais() : null;

  jsonOk(res, {
    provider: PROVEDOR,
    enabled: cred !== null && cred.publicKey !== '',
    publicKey: cred?.publicKey ?? '',
    // 'teste' aparece como aviso na tela: ninguém deve concluir uma compra de
    // verdade achando que pagou num ambiente onde o dinheiro não se move.
    ambiente: cred === null ? null : ambiente(cred),
    installmentsMax: INSTALLMENTS_MAX,
    methods: { card: metodos.card !== false, pix: metodos.pix !== false },
  });
}));

// GET /api/catalog — tudo que a vitrine precisa em uma requisição só
publicRoutes.get('/catalog', h(async (req, res) => {
  const parents = await q.all('SELECT * FROM categories ORDER BY position ASC, name ASC');

  const children = new Map<string, { id: string; name: string }[]>();
  for (const s of await q.all('SELECT * FROM subcategories ORDER BY position ASC, name ASC')) {
    const key = String(s.parent_id);
    const list = children.get(key);
    const entry = { id: String(s.id), name: String(s.name) };
    if (list) list.push(entry);
    else children.set(key, [entry]);
  }

  jsonOk(res, {
    /*
     * Os produtos saem TODOS, inclusive os que pertencem a um grupo.
     *
     * Quem decide não mostrar o card solto de uma variação é a vitrine, não
     * esta consulta: a página do grupo precisa do preço, do estoque, do peso e
     * da foto de cada variação para montar os seletores, e ela lê daqui. Tirar
     * os agrupados da lista obrigaria uma segunda chamada para trazer de volta
     * exatamente os mesmos produtos.
     *
     * `semRetidos` tira os que esperam conferência de agrupamento — esses não
     * podem aparecer em lugar nenhum da loja ainda.
     */
    products: await fetchProducts({ exigirCategoria: true, semRetidos: true }),
    /*
     * Os grupos de variação. Cada um substitui, na listagem, os cards das suas
     * variações — um card por grupo, nunca N cards da mesma peça.
     */
    groups: await carregarGrupos({ apenasAtivos: true }),
    categories: parents.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    // Carrossel do topo, cartões laterais e faixa promocional — editados em
    // Painel → Banners. Só o que está ligado.
    banners: bannersDaVitrine(await getBanners()),
    /*
     * O menu sai de `montarMenu`, que é o mesmo código que o painel usa.
     *
     * Ele resolve o agrupamento: as categorias que a loja pendurou numa
     * categoria geral somem do topo e aparecem dentro dela. Painel e vitrine
     * discordando sobre onde uma categoria está seria o tipo de divergência que
     * ninguém percebe até um produto sumir da navegação.
     */
    menu: montarMenu(parents, children),
    settings: await publicSettings(),
    /*
     * Quem está pedindo é do painel?
     *
     * Vai junto com o catálogo, e não numa chamada à parte, porque decide a
     * PRIMEIRA tela: com a loja fechada, a vitrine mostra o aviso para o
     * visitante e a loja inteira para quem cuida dela. Numa segunda chamada, a
     * loja piscaria antes de o aviso aparecer.
     */
    admin: (await currentAdmin(req)) !== null,
  });
}));

// GET /api/products
publicRoutes.get('/products', h(async (_req, res) => {
  jsonOk(res, { products: await fetchProducts({ exigirCategoria: true }) });
}));

// GET /api/products/:id
publicRoutes.get('/products/:id', h(async (req, res) => {
  const row = await q.one('SELECT * FROM products WHERE id = ? AND active = 1', [req.params.id]);
  if (row === null) fail('Produto não encontrado.', 404, 'not_found');
  jsonOk(res, { product: productRowToApi(row) });
}));

// POST /api/checkout/quote — prévia de frete/cupom/total (sem gravar nada)
publicRoutes.post('/checkout/quote', h(async (req, res) => {
  // Cotar frete numa loja fechada é o primeiro passo de uma compra que não
  // pode acontecer. Recusar aqui dá a mensagem certa antes do checkout.
  if (await lojaFechadaPara(req)) await recusarPorLojaFechada();
  const b = body(req);
  const cotacao = await quoteCart(
    b.items,
    bodyStr(b, 'state', '', 2),
    bodyStr(b, 'cep', '', 12),
    bodyStr(b, 'coupon', '', 40),
    bodyStr(b, 'payment', 'card', 10),
    q,
    // Opção de entrega que o cliente marcou. O preço dela é sempre o que o
    // servidor cotou, nunca o que veio do navegador.
    { escolha: bodyStr(b, 'shipping', '', 40) },
  );

  /*
   * O motivo de os Correios não terem cotado é informação de bastidor: útil
   * para quem cuida da loja, ruído (e às vezes constrangimento) para o cliente,
   * que não precisa saber que falta cadastrar um CEP de origem. Então só sai
   * para quem está logado no painel — para todo o resto, o campo nem existe.
   */
  const { shippingNote, ...publico } = cotacao;
  const admin = await currentAdmin(req);
  jsonOk(res, admin === null || !shippingNote ? publico : { ...publico, shippingNote });
}));

/**
 * A loja está fechada para quem está pedindo?
 *
 * Esconder a vitrine no navegador não fecha loja nenhuma: o endereço do
 * checkout continua respondendo, e basta um link antigo, um robô ou uma aba
 * aberta de ontem para um pedido entrar no meio da montagem. A trava precisa
 * estar AQUI, onde o pedido é criado.
 *
 * Quem está logado no painel passa. É o que permite à lojista percorrer a
 * própria loja de ponta a ponta — inclusive comprando, para conferir — sem
 * reabrir para o público.
 */
async function lojaFechadaPara(req: Request): Promise<boolean> {
  const s = await getSettings();
  if (s.storeClosed !== true) return false;
  return (await currentAdmin(req)) === null;
}

/** 503 com o texto que a lojista escreveu, ou um padrão. */
async function recusarPorLojaFechada(): Promise<never> {
  const s = await getSettings();
  const msg = String(s.closedMessage ?? '').trim();
  return fail(
    msg !== '' ? msg : 'A loja está em preparação e ainda não está aceitando pedidos.',
    503,
    'store_closed',
  );
}

// POST /api/orders — cria o pedido de verdade
publicRoutes.post('/orders', h(async (req, res) => {
  if (await lojaFechadaPara(req)) await recusarPorLojaFechada();
  const b = body(req);

  const name = bodyStr(b, 'name', '', 160);
  const email = bodyStr(b, 'email', '', 190).toLowerCase();
  const phone = bodyStr(b, 'phone', '', 30);
  const cpf = bodyStr(b, 'cpf', '', 20);
  const payment = bodyStr(b, 'payment', 'pix', 10);

  if (name === '') fail('Informe o nome completo.', 422, 'invalid_name');
  if (!validEmail(email)) fail('Informe um e-mail válido.', 422, 'invalid_email');
  if (digits(phone).length < 10) fail('Informe um telefone com DDD.', 422, 'invalid_phone');
  if (!validCpf(cpf)) fail('CPF inválido.', 422, 'invalid_cpf');
  if (!['card', 'pix'].includes(payment)) fail('Forma de pagamento inválida.', 422, 'invalid_payment');
  // Respeita o que está habilitado no painel: esconder o boleto na tela não
  // adianta se a API continuar aceitando um pedido com boleto.
  const settings = await getSettings();
  if (!(settings.payments as Record<string, boolean>)?.[payment]) {
    fail('Esta forma de pagamento não está disponível.', 422, 'payment_disabled');
  }

  const endereco = b.address !== null && typeof b.address === 'object' && !Array.isArray(b.address)
    ? (b.address as Record<string, unknown>)
    : {};
  const cep = bodyStr(endereco, 'cep', '', 12);
  if (normalizeCep(cep) === '') fail('Informe um CEP válido com 8 dígitos.', 422, 'invalid_cep');

  /*
   * A UF SAI DO CEP, não do que o comprador escolheu.
   *
   * O checkout tinha uma lista de estados com "SP" pré-selecionado, e quem não
   * trocava mandava SP com um CEP da Bahia. O pedido ia para o ERP assim, e a
   * NF-e saía com destino e ICMS errados — e o ERP não tem como desconfiar,
   * porque confia no que a loja manda.
   *
   * O CEP já carrega o estado, e a loja já sabe lê-lo (é assim que o frete é
   * calculado). Então a UF é DERIVADA aqui: o campo da tela vira conferência,
   * não fonte. Quando o CEP não cai em nenhuma faixa conhecida, aí sim vale o
   * que veio da tela — é melhor gravar o que a pessoa afirmou do que gravar
   * vazio.
   */
  const ufDigitada = bodyStr(endereco, 'state', '', 2).toUpperCase();
  const ufDoCep = ufFromCep(cep);
  const uf = ufDoCep !== '' ? ufDoCep : (ufDigitada || 'SP');
  if (ufDoCep !== '' && ufDigitada !== '' && ufDigitada !== ufDoCep) {
    console.warn(
      `[queops] UF corrigida pelo CEP no pedido: ${cep} é ${ufDoCep}, veio ${ufDigitada}`,
    );
  }
  if (
    bodyStr(endereco, 'street') === ''
    || bodyStr(endereco, 'number') === ''
    || bodyStr(endereco, 'city') === ''
  ) {
    fail('Preencha rua, número e cidade.', 422, 'invalid_address');
  }

  /*
   * SEM MEIO DE PAGAMENTO LIGADO, NÃO EXISTE PEDIDO.
   *
   * Antes o pedido era gravado e a tela dizia "PEDIDO CONFIRMADO · Total pago",
   * sem ninguém ter sido cobrado. Mentira pior que a falta: a lojista recebia
   * pedidos acreditando que o dinheiro tinha entrado, e o cliente ia embora
   * achando que pagou. Recusar aqui, antes de gravar qualquer coisa, é a única
   * resposta honesta — e o erro aparece para quem instalou, não para o cliente.
   */
  if (!(await habilitado())) {
    fail(
      'A loja ainda não está aceitando pagamentos online. Fale com a gente para concluir a sua compra.',
      503,
      'payments_disabled',
    );
  }
  const cred = await credenciais();
  if (cred === null) {
    fail(
      'A loja ainda não está aceitando pagamentos online. Fale com a gente para concluir a sua compra.',
      503,
      'payments_disabled',
    );
  }

  // Cartão exige o token que o navegador gerou. Sem ele não há o que cobrar.
  const cartao = b.card !== null && typeof b.card === 'object' && !Array.isArray(b.card)
    ? (b.card as Record<string, unknown>)
    : {};
  const cardToken = bodyStr(cartao, 'token', '', 120);
  const cardMethodId = bodyStr(cartao, 'paymentMethodId', '', 40);
  const parcelas = Math.max(1, Math.min(bodyInt(cartao, 'installments', 1), INSTALLMENTS_MAX));
  if (payment === 'card' && (cardToken === '' || cardMethodId === '')) {
    fail('Preencha os dados do cartão.', 422, 'missing_card_token');
  }

  const sessionCustomerId = currentCustomerId(req);
  const etaDays = deliveryDaysFor(uf);

  /*
   * O FRETE É COTADO ANTES DE ABRIR A TRANSAÇÃO.
   *
   * Cotar transportadora é chamada de rede, com segundos de latência. Feita
   * dentro da transação, ela seguraria as linhas de produto travadas por todo
   * esse tempo — e um dia ruim dos Correios viraria fila de espera na loja
   * inteira. Aqui fora, o preço é obtido primeiro e entra na transação já
   * resolvido (`freteFixado`), que continua sendo número calculado pelo
   * servidor: o navegador manda o ID da opção, nunca o valor.
   */
  const escolhaFrete = bodyStr(b, 'shipping', '', 40);
  const previa = await quoteCart(
    b.items, uf, cep, bodyStr(b, 'coupon', '', 40), payment, q, { escolha: escolhaFrete },
  );

  /*
   * Escolheu uma opção que não existe mais? Recusar, não corrigir em silêncio.
   *
   * Entre ver a lista e clicar em finalizar, uma transportadora pode parar de
   * cotar. Trocar por outra sem avisar cobraria um valor que o cliente não
   * escolheu — e é justamente o tipo de surpresa que gera contestação.
   */
  if (escolhaFrete !== '' && previa.shippingChoice !== escolhaFrete) {
    fail(
      'A opção de entrega que você escolheu não está mais disponível. Confira as opções e '
      + 'escolha de novo.',
      409,
      'shipping_option_gone',
    );
  }

  const freteFixado = {
    cost: previa.shipping,
    label: previa.shippingLabel,
    reason: (previa.shippingReason ?? 'default') as ShippingResult['reason'],
    option: previa.shippingChoice ?? '',
  };

  /*
   * A TRANSPORTADORA SAI DA `previa`, e não da cotação de dentro da transação.
   *
   * Esta linha é a correção de um defeito que o integrador do ERP encontrou:
   * os campos `shippingCarrier`, `shippingServiceCode` e `shippingServiceName`
   * chegavam SEMPRE vazios, com ou sem transportadora ligada.
   *
   * O motivo é sutil. A cotação de dentro da transação recebe `freteFixado`
   * justamente para NÃO repetir a chamada de rede — e, por isso, ela devolve
   * `shippingOptions` vazio: não cotou ninguém. Ler a transportadora de lá era
   * ler de uma lista garantidamente vazia. A lista com as opções de verdade é
   * a da `previa`, cotada aqui fora.
   *
   * Vazio continua sendo possível, e aí é a verdade: quando o frete vem da
   * tabela do painel, não houve cotação e não há transportadora a declarar.
   */
  const transporte = dadosDaTransportadora(previa, (await getShipping()).defaultCarrier ?? '');

  /*
   * PREVISÃO DE ENTREGA = transporte + fabricação.
   *
   * O transporte é o prazo da opção que o cliente escolheu; sem cotação, a
   * estimativa por região. A fabricação é o maior prazo entre as peças do
   * pedido (ver `fabricacaoDoCarrinho`) e é lida da cotação de DENTRO da
   * transação, a mesma que define preço e estoque — por isso esta função
   * recebe o número, em vez de usar o da `previa`.
   *
   * A data prometida na tela de confirmação e a gravada em `delivery_eta` saem
   * daqui, as duas: são a mesma promessa e não podem divergir.
   */
  const diasAteEntrega = (fabricacao: number): number =>
    (transporte.maxDays || etaDays) + fabricacao;

  let gravado: { orderId: string; quote: Awaited<ReturnType<typeof quoteCart>> };

  try {
    gravado = await transaction(async (tx) => {
      /*
       * O total é recalculado DENTRO da transação — o valor que veio do
       * navegador é ignorado, e o preço lido é o mesmo que a baixa de estoque
       * logo abaixo enxerga. Só o frete vem pronto de fora, pelo motivo acima.
       */
      const quote = await quoteCart(
        b.items,
        uf,
        cep,
        bodyStr(b, 'coupon', '', 40),
        payment,
        tx,
        { freteFixado },
      );
      if (quote.items.length === 0) {
        throw new EmptyCart();
      }
      /*
       * O prazo que o cliente leu ainda vale?
       *
       * Com venda sob encomenda, o saldo pode acabar entre a tela de checkout
       * e o clique em "finalizar": o pedido que era pronta entrega passa a
       * levar 20 dias de fabricação. Gravar assim mesmo seria cobrar por um
       * prazo que a pessoa não viu. O checkout manda o prazo que mostrou; se o
       * de agora for maior, o pedido é recusado e a tela refaz a cotação.
       * Tela antiga, que não manda o campo, segue como sempre.
       */
      if (b.productionDays !== undefined && b.productionDays !== null) {
        const visto = Math.max(0, Math.trunc(Number(b.productionDays) || 0));
        if (quote.productionDays > visto) throw new PrazoMudou(quote.productionDays);
      }

      /*
       * Vínculo com o cliente.
       *
       * Se houver sessão, é o próprio dono da conta: pode atualizar o
       * cadastro. Sem sessão (compra como visitante), o pedido é apenas
       * ASSOCIADO ao cadastro existente daquele e-mail — nada do perfil é
       * sobrescrito. Caso contrário, quem soubesse o e-mail de um cliente
       * conseguiria trocar nome, CPF, telefone e endereço padrão dele
       * apenas finalizando um pedido.
       */
      let customerId = sessionCustomerId;
      const isOwner = customerId !== null;

      if (isOwner) {
        await tx.run('UPDATE customers SET name = ?, phone = ?, cpf = ? WHERE id = ?', [name, phone, cpf, customerId]);
      } else {
        const existing = await tx.one('SELECT id FROM customers WHERE email = ?', [email]);
        if (existing) {
          customerId = Number(existing.id);
        } else {
          await tx.run('INSERT INTO customers (name, email, phone, cpf) VALUES (?, ?, ?, ?)', [name, email, phone, cpf]);
          customerId = tx.lastId();
        }
      }

      const id = 'QP-' + String(await nextCounter(tx, 'order')).padStart(6, '0');

      await tx.run(
        `INSERT INTO orders (
            id, customer_id, customer_name, customer_email, customer_phone, customer_cpf,
            subtotal, shipping_cost, discount, total, coupon_code, status, payment, channel,
            ship_cep, ship_street, ship_number, ship_complement, ship_neighborhood, ship_city, ship_state,
            delivery_eta, shipping_service,
            shipping_carrier, shipping_service_code, shipping_service_name,
            shipping_min_days, shipping_max_days, production_days, shipping_cost_owner,
            discount_coupon, discount_payment, customer_note,
            ship_recipient, ship_phone, ship_country, currency,
            payment_installments, payment_status, fulfillment_status
         ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          id, customerId, name, email, phone, cpf,
          quote.subtotal, quote.shipping, quote.discount, quote.total,
          quote.couponCode, 'pending', payment, 'site',
          cep, bodyStr(endereco, 'street', '', 160), bodyStr(endereco, 'number', '', 20),
          bodyStr(endereco, 'complement', '', 120), bodyStr(endereco, 'neighborhood', '', 120),
          bodyStr(endereco, 'city', '', 120), uf,
          dateSP(diasAteEntrega(quote.productionDays)),
          // Por onde a encomenda vai: sem isto, a lojista tem o valor do frete
          // e nenhuma pista de qual transportadora o cliente escolheu.
          quote.shippingLabel.slice(0, 120),
          transporte.carrier.slice(0, 80), transporte.serviceCode.slice(0, 40),
          transporte.serviceName.slice(0, 80),
          // Prazo mínimo e máximo: a cotação dá um número só, que é o teto.
          transporte.minDays || etaDays, transporte.maxDays || etaDays,
          // Fabricação, separada do transporte: os dois campos acima continuam
          // sendo só o prazo da transportadora, que é o que o ERP espera neles.
          quote.productionDays,
          /*
           * Custo do frete para a loja. Hoje é o mesmo que o cliente pagou —
           * a loja não subsidia. Gravado separado porque no dia em que
           * subsidiar (frete grátis acima de um valor já é um caso), a margem
           * do pedido no ERP sairia errada se os dois números fossem um só.
           */
          quote.shipping,
          quote.couponDiscount, quote.pixDiscount,
          bodyStr(b, 'note', '', 500),
          // Entrega para terceiro: o checkout ainda não pergunta, então fica
          // o próprio comprador — o contrato já existe para quando perguntar.
          '', phone.slice(0, 30), 'BR', 'BRL',
          payment === 'card' ? parcelas : 1,
          'pending', 'unpacked',
        ],
      );

      for (const it of quote.items) {
        await tx.run(
          `INSERT INTO order_items
             (order_id, product_id, sku, name, quantity, unit_price, discount, total_price, stock_taken)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [
            id, it.productId,
            /*
             * O SKU do produto, gravado no momento da venda.
             *
             * Vem da coluna `sku` do produto e cai para o id quando ela está
             * vazia — hoje os dois coincidem, porque todo produto nasce no
             * ERP. Gravar no item, e não deduzir na leitura, é o que mantém o
             * pedido antigo legível se o produto for renomeado ou apagado
             * depois.
             */
            it.sku || it.productId,
            it.name, it.quantity, it.unitPrice,
            // Desconto por item: a loja desconta no rodapé do pedido, não na
            // linha. Zero explícito diz isso ao ERP, em vez de omitir.
            0,
            it.lineTotal,
            // Sob encomenda baixa só o que havia; o resto vai ser fabricado.
            it.madeToOrder === true ? 0 : it.quantity,
          ],
        );
        const itemId = tx.lastId();

        if (it.madeToOrder === true) {
          /*
           * Pedido sob encomenda: baixa o que houver de saldo e para no zero.
           *
           * A linha é travada antes (FOR UPDATE) para a conta ser feita sobre
           * o saldo de verdade. Se, entre a cotação e agora, outro pedido
           * mudou o saldo, não importa: este já tinha o prazo de fabricação
           * prometido, e baixar menos ou mais peças prontas não muda o prazo.
           */
          const linha = await tx.one('SELECT stock FROM products WHERE id = ? FOR UPDATE', [it.productId]);
          const saldo = Math.max(0, Number(linha?.stock) || 0);
          const baixa = Math.min(saldo, it.quantity);
          if (baixa > 0) {
            await tx.run('UPDATE products SET stock = stock - ? WHERE id = ?', [baixa, it.productId]);
          }
          await tx.run('UPDATE order_items SET stock_taken = ? WHERE id = ?', [baixa, itemId]);
        } else {
          // Baixa de estoque com trava no próprio UPDATE: nunca fica negativo,
          // mesmo com dois pedidos simultâneos do último item. Vale também
          // para a peça fabricada que foi cotada como pronta entrega: se o
          // saldo sumiu neste meio-tempo, o pedido falha e a tela cota de novo
          // — agora com o prazo de fabricação à vista.
          const affected = await tx.run(
            'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
            [it.quantity, it.productId, it.quantity],
          );
          if (affected === 0) throw new Error('Estoque insuficiente para ' + it.name);
        }
      }

      if (quote.couponCode !== null) {
        // O UPDATE condicional é a própria checagem do limite: se outro
        // pedido consumiu a última utilização entre a cotação e agora,
        // nenhuma linha é afetada e a transação inteira é desfeita.
        const usado = await tx.run(
          `UPDATE coupons SET uses = uses + 1
            WHERE code = ? AND active = 1
              AND (max_uses IS NULL OR uses < max_uses)`,
          [quote.couponCode],
        );
        if (usado === 0) throw new Error('Cupom esgotado: ' + quote.couponCode);
      }

      // O endereço só entra na agenda de quem está logado. O endereço de
      // entrega do pedido fica gravado no próprio pedido, de qualquer forma.
      if (isOwner) {
        await tx.run('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?', [customerId]);
        await tx.run(
          `INSERT INTO customer_addresses
             (customer_id, label, cep, street, number, complement, neighborhood, city, state, is_default)
           VALUES (?,?,?,?,?,?,?,?,?,1)`,
          [
            customerId, 'Principal', cep, bodyStr(endereco, 'street', '', 160),
            bodyStr(endereco, 'number', '', 20), bodyStr(endereco, 'complement', '', 120),
            bodyStr(endereco, 'neighborhood', '', 120), bodyStr(endereco, 'city', '', 120), uf,
          ],
        );
      }

      return { orderId: id, quote };
    });
  } catch (e) {
    if (e instanceof EmptyCart) {
      fail('A sua sacola está vazia ou os itens não estão mais disponíveis.', 422, 'empty_cart');
    }
    if (e instanceof PrazoMudou) {
      fail(
        'O estoque de uma das peças acabou de mudar: agora o pedido é feito sob encomenda, com até '
        + `${e.dias} ${e.dias === 1 ? 'dia útil' : 'dias úteis'} de fabricação. `
        + 'Confira o novo prazo de entrega e finalize de novo.',
        409, 'production_changed',
      );
    }
    console.error('[queops] falha ao gravar pedido:', e);
    fail('Não foi possível concluir o pedido. Confira o estoque e tente de novo.', 409, 'order_failed');
  }

  const { orderId, quote } = gravado;

  /*
   * A cobrança acontece FORA da transação, de propósito.
   *
   * Chamar o Mercado Pago com as linhas de produto travadas seguraria o estoque
   * de outros compradores pelo tempo da rede — e uma indisponibilidade do
   * provedor viraria uma loja parada. O preço disso é a janela entre gravar e
   * cobrar, coberta pelo cancelamento abaixo.
   */
  const nomePartes = name.trim().split(/\s+/);
  const dadosBase = {
    orderId,
    total: quote.total,
    descricao: `Pedido ${orderId} — Quéops Pirâmides`,
    pagador: {
      email,
      nome: nomePartes[0] ?? name,
      sobrenome: nomePartes.slice(1).join(' ') || (nomePartes[0] ?? name),
      cpf: digits(cpf),
    },
    webhookUrl: `${config.appUrl.replace(/\/+$/, '')}/api/webhooks/mercadopago`,
  };

  let cobranca: Awaited<ReturnType<typeof cobrar>>;
  try {
    cobranca = payment === 'card'
      ? await cobrar({
        ...dadosBase,
        metodo: 'card',
        token: cardToken,
        parcelas,
        paymentMethodId: cardMethodId,
      } satisfies CobrancaCartao, cred)
      : await cobrar({
        ...dadosBase,
        metodo: 'pix',
        expiraEmMinutos: PIX_EXPIRA_MINUTOS,
      } satisfies CobrancaPix, cred);
  } catch (e) {
    /*
     * Não conseguimos cobrar. O pedido já está gravado e o estoque já baixou,
     * mas ninguém pagou — então o pedido é desfeito e a peça volta à prateleira.
     * Deixar o pedido pendente seguraria mercadoria que continua à venda.
     *
     * A limpeza vai dentro do try DELA: se ela falhar, o erro que sobe tem de
     * continuar sendo o da COBRANÇA. Já aconteceu exatamente o contrário — um
     * banco sem a migração fazia o cancelamento estourar e o cliente lia "Erro
     * interno" no lugar do motivo real, que estava logo ali. Erro de faxina
     * escondendo erro de causa é o pior tipo de rastro.
     */
    try {
      await cancelarSemCobranca(orderId, 'gateway_unavailable');
    } catch (falhaNaLimpeza) {
      console.error(
        `[queops] pedido ${orderId}: a cobrança falhou E o cancelamento também.`,
        'O pedido ficou pendente com o estoque baixado — confira em Painel → Pedidos.',
        falhaNaLimpeza,
      );
    }
    throw e;
  }

  // Reflete no pedido o que o provedor respondeu (paga, cancela ou aguarda).
  await aplicarPagamento({
    orderId,
    status: cobranca.status,
    detalhe: cobranca.detalhe,
    provedor: PROVEDOR,
    ref: cobranca.ref,
    /*
     * Bandeira e parcelas da própria cobrança que acabou de ser feita.
     *
     * `cardMethodId` é o que o formulário do Mercado Pago detectou do número
     * digitado ("visa", "master"), e é o que foi mandado para a autorização —
     * no Pix não existe bandeira, e a parcela é sempre uma. O valor pago fica
     * de fora aqui de propósito: é o webhook, consultando o provedor, que traz
     * quanto entrou de verdade.
     */
    bandeira: payment === 'card' ? cardMethodId : '',
    parcelas: payment === 'card' ? parcelas : 1,
  });

  if (cobranca.status === 'recusado') {
    /*
     * 402 com o motivo traduzido. O pedido fica cancelado e o estoque já voltou
     * — o cliente pode tentar outro cartão sem que a peça tenha ficado presa.
     */
    fail(cobranca.mensagem ?? 'O pagamento não foi aprovado.', 402, 'payment_rejected');
  }

  /*
   * O pedido fica anotado na sessão para que ESTE navegador possa acompanhar o
   * pagamento (o Pix leva alguns segundos). É o que autoriza a consulta de
   * status sem exigir login: sem isso, como os números são sequenciais
   * (QP-000141, QP-000142…), qualquer pessoa leria o estado dos pedidos alheios.
   */
  const anotados = Array.isArray(req.qp.data.pedidos) ? req.qp.data.pedidos : [];
  req.qp.data.pedidos = [...anotados.filter((x) => x !== orderId), orderId].slice(-20);
  await req.qp.save();

  // Marca como recuperado qualquer carrinho abandonado deste e-mail.
  await q.run("UPDATE abandoned_carts SET status = 'recovered' WHERE customer_email = ? AND status = 'open'", [email]);

  fireWebhooks('order.created', { orderId, total: quote.total, email, status: cobranca.status });

  if (ambiente(cred) === 'teste') {
    console.log(`[queops] pedido ${orderId} cobrado em AMBIENTE DE TESTE — nenhum dinheiro se moveu.`);
  }

  jsonOk(res, {
    order: {
      id: orderId,
      customerName: name,
      total: quote.total,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      discount: quote.discount,
      payment,
      deliveryEta: dateBR(diasAteEntrega(quote.productionDays)),
      /** Dias úteis de fabricação já incluídos na previsão acima. 0 = não há. */
      productionDays: quote.productionDays,
      /** "Jadlog · .Package — até 5 dias úteis": o que o cliente escolheu. */
      shippingLabel: quote.shippingLabel,
      // O que a tela precisa para não afirmar "pago" quando ainda não está:
      //   'aprovado'   → dinheiro confirmado
      //   'aguardando' → Pix emitido (vem o QR) ou cartão em análise
      paymentStatus: cobranca.status,
      pix: cobranca.pix ?? null,
      ambiente: ambiente(cred),
    },
  }, 201);
}));

/**
 * GET /api/orders/:id/status — a tela do Pix pergunta aqui se o dinheiro caiu.
 *
 * Duas coisas importam:
 *
 *   1. QUEM PODE VER. Só o navegador que criou o pedido (registrado na sessão)
 *      ou o cliente logado dono dele. Para todo o resto é 404 — a mesma
 *      resposta de um pedido inexistente, para não confirmar que ele existe.
 *
 *   2. O STATUS É CONSULTADO, não presumido. Enquanto o pedido está pendente,
 *      perguntamos ao Mercado Pago em vez de esperar o webhook: em
 *      desenvolvimento o webhook não chega (não há endereço público), e em
 *      produção ele pode atrasar. A resposta passa pelo mesmo
 *      `aplicarPagamento` do webhook, então as travas de estoque valem igual.
 */
publicRoutes.get('/orders/:id/status', h(async (req, res) => {
  const id = String(req.params.id ?? '').slice(0, 20);

  const linha = await q.one(
    'SELECT id, status, payment, payment_ref, customer_id, total FROM orders WHERE id = ?',
    [id],
  );
  const naSessao = (Array.isArray(req.qp.data.pedidos) ? req.qp.data.pedidos : []).includes(id);
  const clienteId = currentCustomerId(req);
  const eDono = linha !== null && clienteId !== null && Number(linha.customer_id) === clienteId;
  if (linha === null || (!naSessao && !eDono)) {
    fail('Pedido não encontrado.', 404, 'not_found');
  }

  let status = String(linha.status);
  const ref = linha.payment_ref === null ? '' : String(linha.payment_ref);

  if (status === 'pending' && ref !== '') {
    const cred = await credenciais();
    if (cred !== null) {
      const real = await consultarPedido(ref, cred);
      if (real !== null) {
        await aplicarPagamento({
          orderId: id, status: real.status, detalhe: real.detalhe, provedor: PROVEDOR, ref,
          bandeira: real.bandeira, parcelas: real.parcelas, valorPago: real.valorPago,
        });
        const depois = await q.one('SELECT status FROM orders WHERE id = ?', [id]);
        if (depois !== null) status = String(depois.status);
      }
    }
  }

  jsonOk(res, {
    id,
    // 'pending' | 'paid' | 'canceled' | … — o mesmo vocabulário do painel.
    status,
    pago: status === 'paid',
    cancelado: status === 'canceled',
  });
}));

/**
 * Teto de parcelas aceito pelo servidor.
 *
 * É a autoridade: a vitrine recebe este número em `/api/payments/config` e o
 * anuncia, e o pagamento recusa qualquer coisa acima dele. Precisa continuar
 * igual a `INSTALLMENTS` em `src/config.ts`, que é o valor que a tela usa
 * enquanto a configuração não chegou — se os dois divergirem, o cliente escolhe
 * uma parcela que o cartão vai recusar. Um teste compara os dois arquivos.
 */
const INSTALLMENTS_MAX = 10;

/** Quanto tempo o QR code do Pix vale. Depois disso o estoque volta. */
const PIX_EXPIRA_MINUTOS = 30;

/** Sacola vazia: sinaliza 422 em vez do 409 genérico de falha de pedido. */
class EmptyCart extends Error {}

/** O prazo de fabricação cresceu entre o que o checkout mostrou e a gravação. */
class PrazoMudou extends Error {
  dias: number;
  constructor(dias: number) { super('prazo de fabricação mudou'); this.dias = dias; }
}

// POST /api/carts/abandoned — registra a sacola para recuperação
publicRoutes.post('/carts/abandoned', h(async (req, res) => {
  const b = body(req);
  const email = bodyStr(b, 'email', '', 190).toLowerCase();
  if (!validEmail(email)) fail('E-mail inválido.', 422, 'invalid_email');

  const quote = await quoteCart(b.items, '', '', '', 'card');
  if (quote.items.length === 0) {
    jsonOk(res, { ok: true, skipped: true });
    return;
  }

  const nome = bodyStr(b, 'name', '', 160);
  const fone = bodyStr(b, 'phone', '', 30);

  // Um carrinho aberto por e-mail: atualiza em vez de acumular lixo.
  const cartId = await transaction(async (tx) => {
    const existing = await tx.one(
      "SELECT id FROM abandoned_carts WHERE customer_email = ? AND status = 'open'",
      [email],
    );
    const id = existing
      ? String(existing.id)
      : 'AC-' + String(await nextCounter(tx, 'cart')).padStart(5, '0');

    if (existing) {
      await tx.run(
        'UPDATE abandoned_carts SET customer_name = ?, customer_phone = ?, total = ?, abandoned_at = NOW() WHERE id = ?',
        [nome, fone, quote.subtotal, id],
      );
      await tx.run('DELETE FROM abandoned_cart_items WHERE cart_id = ?', [id]);
    } else {
      await tx.run(
        'INSERT INTO abandoned_carts (id, customer_name, customer_email, customer_phone, total) VALUES (?,?,?,?,?)',
        [id, nome, email, fone, quote.subtotal],
      );
    }
    for (const it of quote.items) {
      await tx.run(
        'INSERT INTO abandoned_cart_items (cart_id, product_id, name, quantity, unit_price) VALUES (?,?,?,?,?)',
        [id, it.productId, it.name, it.quantity, it.unitPrice],
      );
    }
    return id;
  });

  jsonOk(res, { ok: true, cartId });
}));
