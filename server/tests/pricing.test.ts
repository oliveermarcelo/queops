/**
 * Testes do motor de preços — o código onde um erro custa dinheiro.
 *
 *   npm run teste
 *
 * Não precisa de banco: as funções de frete e prazo são puras e recebem a
 * configuração por parâmetro. `quoteCart` (que consulta produtos) é coberta
 * pelos testes de ponta a ponta em tests/e2e/.
 *
 * São os MESMOS casos da versão PHP (tests/pricing_test.php), um a um: é o que
 * prova que a troca de runtime não mudou nenhuma regra de cobrança.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { round2 } from '../src/http.ts';
import {
  calculateShipping,
  dadosDaTransportadora,
  deliveryDaysFor,
  diasDeFabricacao,
  fabricacaoDoCarrinho,
  normalizeCep,
  pesoDoProduto,
  pesoEmGramas,
  quoteCart,
  ufFromCep,
} from '../src/pricing.ts';
import type { Q, Row } from '../src/db.ts';
import type { ShippingConfig } from '../src/store.ts';

test('CEP → UF', () => {
  assert.equal(ufFromCep('01310-100'), 'SP', 'capital de SP');
  assert.equal(ufFromCep('19900000'), 'SP', 'interior de SP');
  assert.equal(ufFromCep('20040-002'), 'RJ', 'Rio de Janeiro');
  assert.equal(ufFromCep('90010000'), 'RS', 'Porto Alegre');
  assert.equal(ufFromCep('70040-010'), 'DF', 'Brasília');
  assert.equal(ufFromCep('74000-000'), 'GO', 'Goiânia (depois da faixa do DF)');
  assert.equal(ufFromCep('69050-000'), 'AM', 'Manaus (faixa alta)');
  assert.equal(ufFromCep('1234'), '', 'CEP curto é inválido');
  assert.equal(ufFromCep('abcdefgh'), '', 'CEP com letras');
});

test('normalização de CEP', () => {
  assert.equal(normalizeCep('01310-100'), '01310100');
  assert.equal(normalizeCep('  01310100 '), '01310100');
  assert.equal(normalizeCep('013101001'), '', 'nove dígitos não é CEP');
});

test('prazo de entrega', () => {
  assert.equal(deliveryDaysFor('SP'), 3, 'SP em 3 dias');
  assert.equal(deliveryDaysFor('PR'), 4, 'Sul/Sudeste em 4');
  assert.equal(deliveryDaysFor('BA'), 6, 'Nordeste próximo em 6');
  assert.equal(deliveryDaysFor(''), 7, 'sem UF, estimativa conservadora');
  assert.equal(deliveryDaysFor('ZZ'), 8, 'UF desconhecida');
});

/** A mesma configuração usada nos testes da versão PHP. */
const base: ShippingConfig = {
  defaultPrice: 24.9,
  perState: { SP: 14.9, RJ: 19.9 },
  cepRanges: [
    { id: 'cr1', from: '01000000', to: '05999999', price: 9.9, label: 'Capital SP' },
    { id: 'cr2', from: '06000000', to: '06999999', free: true, label: 'Osasco grátis' },
  ],
  freeShipping: { enabled: true, minOrder: 199.0, states: [] },
  // Sem transportadora declarada: é o caso de quem cobra pela tabela do painel.
  defaultCarrier: '',
};

/** Cópia profunda rasa o suficiente para os casos abaixo. */
const com = (patch: Partial<ShippingConfig['freeShipping']>): ShippingConfig => ({
  ...base,
  freeShipping: { ...base.freeShipping, ...patch },
});

test('cálculo do frete', () => {
  assert.equal(
    calculateShipping(base, 100, 'SP', '01310-100').cost, 9.9,
    'faixa de CEP tem prioridade sobre a UF',
  );
  assert.equal(
    calculateShipping(base, 100, 'SP', '06000-000').cost, 0,
    'faixa marcada como grátis zera o frete',
  );
  assert.equal(
    calculateShipping(base, 100, 'SP', '19900-000').cost, 14.9,
    'fora das faixas, usa o preço da UF',
  );
  assert.equal(
    calculateShipping(base, 100, 'BA', '40000-000').cost, 24.9,
    'UF sem preço cai no padrão',
  );

  const acima = calculateShipping(base, 250, 'BA', '40000-000');
  assert.equal(acima.cost, 0, 'acima do mínimo, frete grátis');
  assert.equal(acima.reason, 'free_min_order', 'e o motivo é registrado');

  assert.equal(
    calculateShipping(base, 0, 'SP', '01310-100').cost, 9.9,
    'sacola vazia não ganha frete grátis por valor',
  );
  assert.equal(
    calculateShipping(com({ states: ['SP'] }), 10, 'SP', '01310-100').cost, 0,
    'UF em freeShipping.states zera qualquer valor',
  );
  assert.equal(
    calculateShipping(com({ enabled: false }), 5000, 'BA', '40000-000').cost, 24.9,
    'com frete grátis desligado, sempre cobra',
  );
});

test('regressões já corrigidas', () => {
  assert.equal(
    calculateShipping(com({ minOrder: 0 }), 5, 'BA', '40000-000').cost, 24.9,
    'minOrder 0 significa regra desligada, não tudo grátis',
  );
  assert.equal(
    calculateShipping(base, 250, 'SP', '01310-100').cost, 0,
    'mínimo atingido zera até a faixa de CEP',
  );
  assert.equal(
    calculateShipping(base, 250, 'SP', '06000-000').cost, 0,
    'faixa marcada grátis continua grátis acima do mínimo',
  );
  assert.equal(
    calculateShipping(com({ states: ['SP'] }), 10, 'SP', '01310-100').reason, 'free_state',
    'UF sempre grátis vence a faixa de CEP',
  );
});

/**
 * Arredondamento — específico da versão Node.
 *
 * O `Math.round(v * 100) / 100` puro erra em 2.675 (dá 2.67, porque o produto
 * binário é 267.49999999999997), e o PHP dava 2.68. Um centavo de diferença
 * entre a prévia do checkout e o pedido gravado é o tipo de bug que só aparece
 * na conciliação do fim do mês.
 */
test('arredondamento igual ao do PHP', () => {
  assert.equal(round2(2.675), 2.68);
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(0.145), 0.15);
  assert.equal(round2(10), 10);
  assert.equal(round2(19.899999999999999), 19.9);
  // 5% de Pix sobre 249,90
  assert.equal(round2(249.9 * 0.05), 12.5);
});

/**
 * Peso do produto — leitura do texto livre antigo.
 *
 * `pesoEmGramas` deixou de ser a via principal: hoje o peso mora em
 * `products.weight_kg`, numérico. Ele continua existindo, e continua testado,
 * porque ainda lê o rótulo de medida de quem cadastrou "800g" ali antes da
 * separação dos campos — e porque é ele que converte o texto que o ERP
 * eventualmente mande no lugar do número.
 *
 * O caso que motivou o teste: "1.5 kg" era lido como 15 kg, porque o ponto
 * decimal estava sendo removido como se fosse separador de milhar. O frete
 * saía dez vezes maior.
 */
test('peso do produto em gramas', () => {
  // Com unidade explícita
  assert.equal(pesoEmGramas('1,2 kg'), 1200);
  assert.equal(pesoEmGramas('1.5 kg'), 1500);
  assert.equal(pesoEmGramas('2kg'), 2000);
  assert.equal(pesoEmGramas('800g'), 800);
  assert.equal(pesoEmGramas('250 gramas'), 250);
  assert.equal(pesoEmGramas('3 quilos'), 3000);

  // Ponto como separador de milhar (3 dígitos depois) vs. decimal
  assert.equal(pesoEmGramas('1.200 g'), 1200);
  assert.equal(pesoEmGramas('2.5kg'), 2500);

  // Sem unidade: número pequeno é kg, grande é grama
  assert.equal(pesoEmGramas('0.5'), 500);
  assert.equal(pesoEmGramas('0,3'), 300);
  assert.equal(pesoEmGramas('1500'), 1500);

  // Sem valor utilizável, cai no padrão
  assert.equal(pesoEmGramas(''), 500);
  assert.equal(pesoEmGramas('abc'), 500);
  assert.equal(pesoEmGramas('0'), 500);
  assert.equal(pesoEmGramas('a definir', 800), 800);
});

/**
 * De onde sai o peso de um produto, e em que ordem.
 *
 * A ordem é o que este teste protege. Quando existem os dois — número e
 * rótulo —, quem manda é o número: um produto com `weight_kg = 3` e o rótulo
 * "Base 15cm" não pode ir para o frete como 15 cm interpretados como 15 kg.
 * Foi para acabar com esse tipo de adivinhação que o campo numérico existe.
 */
test('peso vem do campo numérico; o rótulo é só reserva', () => {
  // Número presente: manda ele, mesmo com rótulo que "parece" peso.
  assert.deepEqual(pesoDoProduto({ weight_kg: 3, weight: '800g' }), {
    gramas: 3000,
    origem: 'weight_kg',
  });

  // Sem número, aproveita o que estiver escrito no rótulo.
  assert.deepEqual(pesoDoProduto({ weight_kg: 0, weight: '800g' }), {
    gramas: 800,
    origem: 'rotulo',
  });

  /*
   * Rótulo que é MEDIDA, não peso: cai no padrão.
   *
   * Este é o caso que mais importa. Sem a exigência de unidade de massa,
   * "Base 15cm · cobre" era lido como 15 kg — o parser achava o 15, não achava
   * unidade, e assumia quilo. Trinta vezes o peso real, a partir de um campo
   * que nunca falou de peso, e sem erro nenhum aparecendo.
   */
  assert.deepEqual(pesoDoProduto({ weight_kg: 0, weight: 'Base 15cm · cobre' }), {
    gramas: 500,
    origem: 'padrao',
  });
  assert.equal(pesoDoProduto({ weight: '15cm' }).origem, 'padrao');
  assert.equal(pesoDoProduto({ weight: 'tamanho 40' }).origem, 'padrao');

  // Com unidade de massa escrita, o rótulo antigo continua valendo.
  assert.equal(pesoDoProduto({ weight: '1,2 kg' }).gramas, 1200);
  assert.equal(pesoDoProduto({ weight: '250 gramas' }).gramas, 250);

  // Produto inexistente no mapa, ou sem nenhum dos dois campos.
  assert.equal(pesoDoProduto(undefined).origem, 'padrao');
  assert.equal(pesoDoProduto({}).gramas, 500);

  // Fração de quilo sobrevive à conversão para gramas.
  assert.equal(pesoDoProduto({ weight_kg: 0.2 }).gramas, 200);
  assert.equal(pesoDoProduto({ weight_kg: 1.234 }).gramas, 1234);
});

/**
 * A transportadora do pedido sai da COTAÇÃO, nunca do texto do rótulo.
 *
 * Este teste nasceu de um defeito encontrado pelo integrador do ERP: os campos
 * `shippingCarrier`, `shippingServiceCode` e `shippingServiceName` chegavam
 * sempre vazios. A causa era ler a transportadora da cotação feita DENTRO da
 * transação do pedido — que recebe o frete já resolvido justamente para não
 * repetir a chamada de rede e, por isso, devolve `shippingOptions` vazio.
 * Estava se lendo de uma lista garantidamente vazia.
 *
 * O que estes casos fixam é o contrato da função: dada uma cotação COM opções,
 * ela devolve os dados da opção escolhida; sem opções, devolve o padrão da
 * loja — e vazio, se a loja não declarou nenhum.
 */
test('transportadora do pedido: vem da opção cotada, não do rótulo', () => {
  const cotado = {
    shippingOptions: [
      { id: 'correios:03298', label: 'PAC', carrier: 'Correios', price: 26.6, days: 7,
        source: 'correios' as const },
      { id: 'melhorenvio:2', label: 'Jadlog · .Package', carrier: 'Jadlog', price: 22.1, days: 5,
        source: 'melhorenvio' as const },
    ],
    shippingChoice: 'melhorenvio:2',
    deliveryDays: 7,
  };

  const escolhida = dadosDaTransportadora(cotado);
  assert.equal(escolhida.carrier, 'Jadlog', 'a transportadora da opção escolhida');
  assert.equal(escolhida.serviceCode, '2', 'o código do serviço, sem o prefixo do provedor');
  assert.equal(escolhida.serviceName, 'Jadlog · .Package');
  assert.equal(escolhida.maxDays, 5, 'o prazo em número, e não dentro de uma frase');

  /*
   * Sem escolha explícita vale a primeira da lista: é a mais barata, e é a que
   * o motor de preços usou para calcular o total. Devolver vazio aqui faria o
   * pedido sair sem transportadora mesmo tendo sido cotado.
   */
  const semEscolha = dadosDaTransportadora({ ...cotado, shippingChoice: '' });
  assert.equal(semEscolha.carrier, 'Correios', 'sem escolha, a primeira cotada');
});

test('sem cotação, a transportadora é a que a loja declarou — ou nenhuma', () => {
  const semOpcoes = { shippingOptions: [], shippingChoice: '', deliveryDays: 6 };

  /*
   * Frete pela tabela do painel: não houve cotação, então não há transportadora
   * a afirmar. Vazio vira null no pedido, e o ERP usa o padrão dele — que é
   * exatamente o que acontecia antes destes campos existirem.
   */
  assert.equal(dadosDaTransportadora(semOpcoes).carrier, '', 'nada declarado, nada afirmado');
  assert.equal(dadosDaTransportadora(semOpcoes).serviceCode, '');
  assert.equal(dadosDaTransportadora(semOpcoes).maxDays, 6, 'o prazo estimado ainda sai');

  // Com a transportadora padrão configurada, ela é quem vai no pedido.
  assert.equal(dadosDaTransportadora(semOpcoes, 'Correios').carrier, 'Correios');
});

/**
 * PRAZO DE FABRICAÇÃO.
 *
 * Parte do catálogo é de fabricação própria: a peça é produzida depois da
 * venda. A transportadora só conta os dias a partir da postagem, então sem
 * este número a loja prometia ao cliente um prazo que já nascia estourado.
 */
test('dias de fabricação: o que não é número positivo vira pronta entrega', () => {
  assert.equal(diasDeFabricacao({ production_days: 5 }), 5);
  assert.equal(diasDeFabricacao({ production_days: '7' }), 7, 'o MySQL pode devolver texto');
  assert.equal(diasDeFabricacao({ production_days: 0 }), 0);
  assert.equal(diasDeFabricacao({ production_days: -3 }), 0, 'negativo não encurta prazo');
  assert.equal(diasDeFabricacao({ production_days: null }), 0);
  assert.equal(diasDeFabricacao({ production_days: 'abc' }), 0);
  assert.equal(diasDeFabricacao({}), 0, 'banco ainda sem a coluna: nada muda');
  assert.equal(diasDeFabricacao(undefined), 0);
  assert.equal(diasDeFabricacao({ production_days: 9999 }), 365, 'teto de um ano');
});

/**
 * As peças são produzidas em paralelo e seguem na mesma caixa: o pedido sai
 * quando a mais demorada fica pronta. Somar faria duas peças de 5 dias
 * prometerem 10 — um prazo que a loja não pratica e que espanta a venda.
 */
test('fabricação do carrinho é o MAIOR prazo, não a soma', () => {
  assert.equal(fabricacaoDoCarrinho([5, 5]), 5);
  assert.equal(fabricacaoDoCarrinho([0, 3, 10, 2]), 10);
  assert.equal(fabricacaoDoCarrinho([0, 0]), 0, 'tudo pronta entrega');
  assert.equal(fabricacaoDoCarrinho([]), 0);
});

/**
 * Banco de mentira para a cotação: devolve os produtos pedidos e nenhuma
 * configuração, o que faz frete, Pix e cupom caírem nos padrões do código.
 */
function bancoCom(produtos: Row[]): Q {
  return {
    all: async (sql: string, params: unknown[] = []) =>
      /FROM products/i.test(sql) ? produtos.filter((p) => params.includes(p.id)) : [],
    one: async () => null,
    run: async () => 0,
    lastId: () => 0,
  };
}

const FRETE_FIXO = {
  freteFixado: { cost: 20, label: 'Entrega padrão', reason: 'default' as const, option: '' },
};

test('cotação soma a fabricação ao prazo do transporte', async () => {
  const banco = bancoCom([
    { id: 'pronta', name: 'Cristal', price: 50, stock: 10, active: 1, production_days: 0 },
    { id: 'feita', name: 'Pirâmide de cobre', price: 300, stock: 10, active: 1, production_days: 5 },
    { id: 'lenta', name: 'Pirâmide grande', price: 900, stock: 10, active: 1, production_days: 12 },
  ]);

  // Só pronta entrega: nada muda em relação ao que a loja fazia.
  const semFabricacao = await quoteCart(
    [{ productId: 'pronta', quantity: 2 }], '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.equal(semFabricacao.productionDays, 0);
  assert.equal(semFabricacao.deliveryDays, 3, 'SP em 3 dias');
  assert.equal(semFabricacao.totalDays, 3, 'sem fabricação, o total é o transporte');

  // Uma peça de fabricação própria: 3 de transporte + 5 de fabricação.
  const comFabricacao = await quoteCart(
    [{ productId: 'pronta', quantity: 1 }, { productId: 'feita', quantity: 3 }],
    '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.equal(comFabricacao.productionDays, 5, 'quantidade não multiplica o prazo');
  assert.equal(comFabricacao.deliveryDays, 3, 'o transporte continua limpo, para o ERP');
  assert.equal(comFabricacao.totalDays, 8);
  assert.deepEqual(
    comFabricacao.items.map((i) => [i.productId, i.productionDays]),
    [['pronta', 0], ['feita', 5]],
    'cada item diz o próprio prazo, para a tela apontar qual peça demora',
  );

  // Duas peças de fabricação: vale a mais demorada.
  const duas = await quoteCart(
    [{ productId: 'feita', quantity: 1 }, { productId: 'lenta', quantity: 1 }],
    '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.equal(duas.productionDays, 12);
  assert.equal(duas.totalDays, 15);
});

/**
 * Peça removida da sacola por falta de estoque não pode esticar o prazo de um
 * pedido em que ela não está.
 */
test('item sem estoque não conta para a fabricação', async () => {
  const banco = bancoCom([
    { id: 'pronta', name: 'Cristal', price: 50, stock: 10, active: 1, production_days: 0 },
    { id: 'esgotada', name: 'Sob encomenda', price: 300, stock: 0, active: 1, production_days: 20 },
  ]);
  const cotacao = await quoteCart(
    [{ productId: 'pronta', quantity: 1 }, { productId: 'esgotada', quantity: 1 }],
    '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.equal(cotacao.items.length, 1);
  assert.equal(cotacao.productionDays, 0);
  assert.equal(cotacao.totalDays, 3);
});

/**
 * O prazo da transportadora escolhida vale mais que a estimativa por região —
 * e os dados que vão para o ERP continuam sendo só o transporte.
 */
test('dados da transportadora não carregam a fabricação', () => {
  const cotacao = {
    shippingOptions: [
      { id: 'correios:03298', label: 'PAC', carrier: 'Correios', price: 26.6, days: 7,
        source: 'correios' as const },
    ],
    shippingChoice: 'correios:03298',
    deliveryDays: 3,
  };
  const t = dadosDaTransportadora(cotacao);
  assert.equal(t.minDays, 7);
  assert.equal(t.maxDays, 7, 'shippingMaxDays é o prazo da transportadora, sem fabricação');
});

/**
 * VENDA SOB ENCOMENDA.
 *
 * A regra veio da lojista: havendo saldo, a peça sai na hora; passando do
 * saldo, o produto continua à venda e o pedido INTEIRO leva o prazo de
 * fabricação. Só vale para produto com prazo cadastrado e com a chave ligada.
 */
function bancoComEncomenda(produtos: Row[]): Q {
  return {
    ...bancoCom(produtos),
    one: async (_sql: string, params: unknown[] = []) =>
      params[0] === 'settings' ? { config_val: JSON.stringify({ madeToOrder: true }) } : null,
  };
}

const CONJUNTO = { id: 'conjunto', name: 'Conjunto Pirâmide + Suporte', price: 900, active: 1, production_days: 20 };
const CRISTAL = { id: 'cristal', name: 'Cristal', price: 50, active: 1, production_days: 0 };

test('sob encomenda: com saldo sai na hora, sem prazo de fabricação', async () => {
  const banco = bancoComEncomenda([{ ...CONJUNTO, stock: 3 }]);
  for (const quantidade of [1, 2, 3]) {
    const c = await quoteCart([{ productId: 'conjunto', quantity: quantidade }], '', '01310-100', '', 'card', banco, FRETE_FIXO);
    assert.equal(c.productionDays, 0, `${quantidade} de 3 em estoque é pronta entrega`);
    assert.equal(c.totalDays, 3);
    assert.equal(c.items[0].madeToOrder, false);
  }
});

test('sob encomenda: passou do saldo, o pedido inteiro leva o prazo', async () => {
  const banco = bancoComEncomenda([{ ...CONJUNTO, stock: 3 }]);
  const c = await quoteCart([{ productId: 'conjunto', quantity: 5 }], '', '01310-100', '', 'card', banco, FRETE_FIXO);
  assert.equal(c.items[0].quantity, 5, 'a quantidade NÃO é cortada para o saldo');
  assert.equal(c.items[0].madeToOrder, true);
  assert.equal(c.productionDays, 20);
  assert.equal(c.totalDays, 23);
  assert.deepEqual(c.issues, [], 'nada de "ajustamos a quantidade"');
});

test('sob encomenda: sem saldo o produto continua à venda', async () => {
  const banco = bancoComEncomenda([{ ...CONJUNTO, stock: 0 }, { ...CRISTAL, stock: 0 }]);
  const c = await quoteCart(
    [{ productId: 'conjunto', quantity: 1 }, { productId: 'cristal', quantity: 1 }],
    '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.deepEqual(c.items.map((i) => i.productId), ['conjunto'], 'o cristal não é fabricado: sem saldo, sai');
  assert.equal(c.productionDays, 20);
  assert.equal(c.issues.length, 1);
});

test('sob encomenda: peça sem prazo de fabricação segue a regra de sempre', async () => {
  const banco = bancoComEncomenda([{ ...CRISTAL, stock: 2 }]);
  const c = await quoteCart([{ productId: 'cristal', quantity: 5 }], '', '01310-100', '', 'card', banco, FRETE_FIXO);
  assert.equal(c.items[0].quantity, 2, 'cortada para o saldo');
  assert.equal(c.productionDays, 0);
});

test('sob encomenda: quantidade absurda é limitada', async () => {
  const banco = bancoComEncomenda([{ ...CONJUNTO, stock: 0 }]);
  const c = await quoteCart([{ productId: 'conjunto', quantity: 500 }], '', '01310-100', '', 'card', banco, FRETE_FIXO);
  assert.equal(c.items[0].quantity, 20);
  assert.equal(c.issues.length, 1);
});

test('chave desligada: nada muda — sem saldo não vende e o prazo soma sempre', async () => {
  const banco = bancoCom([{ ...CONJUNTO, stock: 3 }, { ...CONJUNTO, id: 'zerado', stock: 0 }]);
  const c = await quoteCart(
    [{ productId: 'conjunto', quantity: 5 }, { productId: 'zerado', quantity: 1 }],
    '', '01310-100', '', 'card', banco, FRETE_FIXO,
  );
  assert.equal(c.items.length, 1);
  assert.equal(c.items[0].quantity, 3, 'cortada para o saldo, como sempre foi');
  assert.equal(c.productionDays, 20, 'com saldo e chave desligada, o prazo continua somado');
});
