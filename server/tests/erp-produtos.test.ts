/**
 * Recepção de produto do ERP — as regras que não dependem de banco.
 *
 * Duas coisas aqui custam dinheiro se estiverem erradas, e as duas são
 * silenciosas: peso que a loja não sabe interpretar (frete calculado por baixo,
 * e ninguém reclama de frete barato) e campo escrito errado pelo ERP ("preco"
 * em vez de "price"), que sem aviso seria aceito e nunca mudaria o preço.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { camposTravados, converter, serializarTravas } from '../src/erp-produtos.ts';

test('lista de campos travados vem da coluna, tolerando espaço e vazio', () => {
  assert.deepEqual(camposTravados({ locked_fields: 'price,stock' } as never), ['price', 'stock']);
  assert.deepEqual(camposTravados({ locked_fields: ' price , stock ' } as never), ['price', 'stock']);
  assert.deepEqual(camposTravados({ locked_fields: '' } as never), []);
  assert.deepEqual(camposTravados(null), []);
});

test('serializar remove duplicatas e ordena, para a coluna ser estável', () => {
  assert.equal(serializarTravas(['stock', 'price', 'stock']), 'price,stock');
  assert.equal(serializarTravas([]), '');
});

/**
 * Campo inventado não entra na trava.
 *
 * Sem esse filtro, um erro de digitação do ERP encheria a coluna de lixo até
 * estourar os 255 caracteres — e aí travas de verdade começariam a ser
 * perdidas em silêncio.
 */
test('só campo gravável pode ser travado', () => {
  assert.equal(serializarTravas(['price', 'campo_inventado', 'id']), 'price');
});

/**
 * Estoque fracionado.
 *
 * O ERP trabalha o saldo como número fracionário; a loja exigia inteiro e
 * recusava 7,5 com 422. Aceitar e arredondar em silêncio seria pior: os dois
 * sistemas passariam a discordar do saldo, cada um confiante no seu número, e
 * a diferença apareceria num inventário meses depois.
 */
test('estoque aceita fração, recusa negativo e avisa ao arredondar', () => {
  assert.equal(converter('stock', 7.5).valor, 7.5);
  assert.equal(converter('stock', 7).valor, 7);
  assert.equal(converter('stock', '7.5').valor, 7.5);
  assert.equal(converter('stock', 0).valor, 0);

  assert.match(String(converter('stock', -1).erro), /maior ou igual a zero/);
  assert.match(String(converter('stock', 'muito').erro), /número/);

  // Além de 3 casas a coluna não guarda: arredonda, mas conta o que fez.
  const quatroCasas = converter('stock', 1.2345);
  assert.equal(quatroCasas.valor, 1.235);
  assert.match(String(quatroCasas.aviso), /arredondado/);
});

/**
 * Peso: número em quilos.
 *
 * Peso errado é a falha mais cara deste DTO e a mais silenciosa — ninguém abre
 * chamado porque o frete saiu barato. Por isso todo caminho duvidoso avisa.
 */
test('peso é número em quilos', () => {
  assert.equal(converter('weight', 0.2).valor, 0.2);
  assert.equal(converter('weight', 3).valor, 3);
  assert.equal(converter('weight', '0,2').valor, 0.2);
  assert.equal(converter('weight', '1.5').valor, 1.5);
});

test('peso vazio ou zero avisa que o frete vai usar o padrão', () => {
  for (const v of [null, undefined, '', 0]) {
    const r = converter('weight', v);
    assert.equal(r.valor, 0, String(v));
    assert.match(String(r.aviso), /peso padrão de 500 g/, String(v));
  }
});

/**
 * Gramas no lugar de quilos multiplica o frete por mil.
 *
 * Não recuso — não me cabe decidir que a loja nunca vai vender uma peça de
 * 150 kg —, mas o aviso já traz a conta feita, para quem lê a resposta não ter
 * que desconfiar por conta própria.
 */
test('peso alto passa, com aviso de unidade e a conta feita', () => {
  const r = converter('weight', 200);
  assert.equal(r.valor, 200);
  assert.match(String(r.aviso), /QUILO/);
  assert.match(String(r.aviso), /0\.2 kg/);
});

test('peso em texto com unidade é convertido, com aviso', () => {
  const r = converter('weight', '0,2kg');
  assert.equal(r.valor, 0.2);
  assert.match(String(r.aviso), /numérico, em quilos/);

  const g = converter('weight', '800 g');
  assert.equal(g.valor, 0.8);
});

test('texto sem número nenhum no peso é erro, não aviso', () => {
  const r = converter('weight', 'a definir');
  assert.equal(r.valor, null);
  assert.match(String(r.erro), /weightLabel/);
});

test('weightLabel é só rótulo de vitrine', () => {
  assert.equal(converter('weightLabel', 'Base 15cm · cobre').valor, 'Base 15cm · cobre');
  assert.equal(converter('weightLabel', '').valor, '');
});

/**
 * Prazo de fabricação.
 *
 * É somado ao prazo de entrega que o cliente lê. Errar para menos é prometer
 * uma data que a fábrica não cumpre — por isso fração sobe, nunca desce.
 */
test('productionDays é número inteiro de dias úteis', () => {
  assert.deepEqual(converter('productionDays', 5), { valor: 5 });
  assert.deepEqual(converter('productionDays', '10'), { valor: 10 });
  assert.deepEqual(converter('productionDays', 0), { valor: 0 });
});

test('productionDays vazio ou nulo desliga o prazo: pronta entrega', () => {
  assert.deepEqual(converter('productionDays', ''), { valor: 0 });
  assert.deepEqual(converter('productionDays', null), { valor: 0 });
  assert.deepEqual(converter('productionDays', undefined), { valor: 0 });
});

test('productionDays fracionado sobe para o dia inteiro, com aviso', () => {
  const r = converter('productionDays', 2.5);
  assert.equal(r.valor, 3);
  assert.match(String(r.aviso), /arredondado para 3/);
});

test('productionDays negativo, texto ou absurdo é erro', () => {
  assert.equal(converter('productionDays', -1).erro !== undefined, true);
  assert.equal(converter('productionDays', 'uma semana').erro !== undefined, true);
  assert.match(String(converter('productionDays', 5000).erro), /365/);
});

test('productionDays pode ser travado pelo painel, como preço e estoque', () => {
  assert.equal(serializarTravas(['productionDays', 'price']), 'price,productionDays');
});

/**
 * Medidas da caixa de envio. O ERP guarda em metros e converte antes de
 * enviar: o erro provável é de unidade, e os avisos existem para ele.
 */
test('dimensões: centímetros, com decimais, e zero quando não informadas', () => {
  for (const campo of ['height', 'width', 'length']) {
    assert.equal(converter(campo, 90).valor, 90);
    assert.equal(converter(campo, '47,5').valor, 47.5);
    assert.equal(converter(campo, 11.126).valor, 11.13, 'duas casas');
    assert.equal(converter(campo, null).valor, 0);
    assert.equal(converter(campo, '').valor, 0);
    assert.equal(converter(campo, 0).valor, 0);
    assert.equal(converter(campo, 90).aviso, undefined);
  }
});

test('dimensões: medida alta ou minúscula grava, mas avisa', () => {
  const alta = converter('length', 310);
  assert.equal(alta.valor, 310);
  assert.match(String(alta.aviso), /3\.10 m/);
  assert.equal(converter('length', 300).aviso, undefined, '300 cm ainda não avisa');

  const metros = converter('height', 0.9);
  assert.equal(metros.valor, 0.9);
  assert.match(String(metros.aviso), /metros/);
  assert.match(String(metros.aviso), /90/, 'o aviso traz a conta feita');
});

test('dimensões: negativo, texto e absurdo são recusados', () => {
  assert.equal(converter('width', -1).valor, null);
  assert.equal(converter('width', 'grande').valor, null);
  assert.equal(converter('width', 9000).valor, null, 'dez metros é unidade trocada');
  assert.match(String(converter('width', 9000).erro), /CENTÍMETRO/);
});
