/**
 * Travas do ERP — travar só o que foi editado, e poder destravar.
 *
 * O que estes testes fixam veio de produção: 1.456 de 1.495 produtos com algum
 * campo travado, e o time do ERP sem conseguir atualizar um nome. Duas causas
 * de trava que ninguém pediu, e uma falta:
 *
 *   1. comparação que confundia "vazio" com "mudou" (descrição nula x vazia,
 *      quebra de linha do Windows);
 *   2. tela do painel aberta há horas devolvendo nome/estoque antigos, que
 *      diferiam do banco — o campo travava, com o valor velho por cima;
 *   3. não havia como soltar a trava pela tela.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { Q, Row } from '../src/db.ts';
import {
  CAMPOS_TRAVAVEIS, destravarEmMassa, mesmoValor, travarCamposEditados, travarEmMassa,
} from '../src/erp-produtos.ts';

/** Banco de mentira: guarda `locked_fields` por id e registra os UPDATEs. */
function banco(inicial: Record<string, string>) {
  const travas = new Map(Object.entries(inicial));
  let updates = 0;
  const exec: Q = {
    all: async (sql: string, params: unknown[] = []) => {
      const ids = /IN \(/.test(sql) ? params.map(String) : [...travas.keys()];
      return ids
        .filter((id) => (travas.get(id) ?? '') !== '')
        .map((id) => ({ id, locked_fields: travas.get(id) }) as Row);
    },
    one: async (_sql: string, params: unknown[] = []) => {
      const id = String(params[0]);
      return travas.has(id) ? ({ locked_fields: travas.get(id) } as Row) : null;
    },
    run: async (_sql: string, params: unknown[] = []) => {
      const [valor, ...ids] = params.map(String);
      for (const id of ids) travas.set(id, valor);
      updates += 1;
      return ids.length;
    },
    lastId: () => 0,
  };
  return { exec, travas, updates: () => updates };
}

test('vazio, nulo e zero são o mesmo número — não é edição', () => {
  assert.equal(mesmoValor('weight', 0, null), true);
  assert.equal(mesmoValor('weight', null, '0.000'), true);
  assert.equal(mesmoValor('oldPrice', null, '0.00'), true);
  assert.equal(mesmoValor('stock', 5, '5.000'), true);
  assert.equal(mesmoValor('price', 100, '100.00'), true);
  assert.equal(mesmoValor('active', 1, 1), true);
  assert.equal(mesmoValor('active', true, 1), true);
  assert.equal(mesmoValor('price', 100, '100.01'), false, 'mudança de verdade continua sendo vista');
  assert.equal(mesmoValor('stock', 4, '5.000'), false);
});

test('texto: nulo x vazio, espaço nas pontas e quebra de linha não são edição', () => {
  assert.equal(mesmoValor('description', '', null), true);
  assert.equal(mesmoValor('description', 'linha 1\nlinha 2', 'linha 1\r\nlinha 2'), true,
    'a caixa de texto do navegador troca \\r\\n por \\n sozinha');
  assert.equal(mesmoValor('name', 'Pirâmide de cobre', 'Pirâmide de cobre '), true);
  assert.equal(mesmoValor('name', 'Pirâmide de cobre', 'Pirâmide de Cobre'), false);
});

test('salvar sem mexer em nada não trava nada (antes travava a descrição)', async () => {
  const antes = {
    name: 'Pirâmide', price: '100.00', stock: '5.000', weight_kg: '0.000', old_price: '0.00',
    description: null, long_description: 'a\r\nb', active: 1, highlight: 0, locked_fields: '',
  } as unknown as Row;
  const doPainel = {
    name: 'Pirâmide', price: 100, stock: 5, weight: 0, oldPrice: 0, description: '',
    longDescription: 'a\nb', active: true, highlight: false,
  };
  const { exec, updates } = banco({ p1: '' });
  assert.deepEqual(await travarCamposEditados('p1', doPainel, antes, exec), []);
  assert.equal(updates(), 0);
});

/**
 * O caso do nome que "voltava": a tela tinha o nome antigo, o ERP já tinha
 * corrigido, e a pessoa só subiu uma foto.
 */
test('só trava o que a pessoa editou na tela, mesmo que outro campo difira do banco', async () => {
  const antes = {
    name: 'Nome corrigido no ERP', stock: '2.000', image: '', locked_fields: '',
  } as unknown as Row;
  const telaVelha = { name: 'Nome antigo', stock: 9, image: '/midia/foto.png' };

  const comLista = banco({ p1: '' });
  assert.deepEqual(
    await travarCamposEditados('p1', telaVelha, antes, comLista.exec, new Set(['image'])),
    ['image'],
    'ela só trocou a foto: nome e estoque não travam',
  );

  // Sem a lista (aba antiga do painel), vale a regra de antes.
  const semLista = banco({ p1: '' });
  assert.deepEqual(
    await travarCamposEditados('p1', telaVelha, antes, semLista.exec),
    ['image', 'name', 'stock'],
  );
});

test('campo marcado como editado mas com o mesmo valor não trava', async () => {
  const antes = { name: 'Pirâmide', locked_fields: '' } as unknown as Row;
  const { exec } = banco({ p1: '' });
  assert.deepEqual(
    await travarCamposEditados('p1', { name: 'Pirâmide ' }, antes, exec, new Set(['name'])),
    [],
  );
});

test('destravar em massa: um campo, no catálogo inteiro', async () => {
  const { exec, travas } = banco({
    a: 'image,name', b: 'name', c: 'image', d: 'active,image,name', e: '',
  });
  assert.equal(await destravarEmMassa(null, ['name'], exec), 3, 'conta só quem tinha a trava');
  assert.deepEqual(Object.fromEntries(travas), {
    a: 'image', b: '', c: 'image', d: 'active,image', e: '',
  });
});

test('destravar em massa: só nos produtos marcados', async () => {
  const { exec, travas } = banco({ a: 'image,name', b: 'name', c: 'name' });
  assert.equal(await destravarEmMassa(['a', 'c'], ['name'], exec), 2);
  assert.equal(travas.get('b'), 'name', 'quem não foi marcado fica como estava');
  assert.equal(travas.get('a'), 'image');
});

test('destravar em massa: todas as travas', async () => {
  const { exec, travas } = banco({ a: 'image,name', b: 'stock' });
  assert.equal(await destravarEmMassa(null, null, exec), 2);
  assert.deepEqual([...travas.values()], ['', '']);
});

test('destravar em massa não faz nada com lista vazia nem com campo que não existe', async () => {
  const { exec, travas, updates } = banco({ a: 'name' });
  assert.equal(await destravarEmMassa([], null, exec), 0, 'lista vazia não vira "tudo"');
  assert.equal(await destravarEmMassa(null, ['preco'], exec), 0);
  assert.equal(await destravarEmMassa(null, [], exec), 0);
  assert.equal(travas.get('a'), 'name');
  assert.equal(updates(), 0);
});

/**
 * A tela dá nome a cada campo travado. Campo novo no ERP sem rótulo apareceria
 * como `productionDays` cru para a lojista.
 */
test('todo campo travável tem rótulo na tela do painel', () => {
  const tela = readFileSync(
    new URL('../../src/admin/modules/TravasDoErp.tsx', import.meta.url), 'utf8',
  );
  for (const campo of CAMPOS_TRAVAVEIS) {
    assert.match(tela, new RegExp(`campo: '${campo}'`), `falta o rótulo de "${campo}"`);
  }
});

/**
 * Travar à mão: a lojista escolhe "o painel manda" sem editar o valor.
 *
 * O banco de mentira de cima esconde produto sem trava (é o que o SELECT de
 * destravar faz). Aqui o produto sem trava é justamente o caso principal.
 */
function bancoInteiro(inicial: Record<string, string>) {
  const travas = new Map(Object.entries(inicial));
  let updates = 0;
  const exec: Q = {
    all: async (_sql: string, params: unknown[] = []) => params.map(String)
      .filter((id) => travas.has(id))
      .map((id) => ({ id, locked_fields: travas.get(id) }) as Row),
    one: async () => null,
    run: async (_sql: string, params: unknown[] = []) => {
      const [valor, ...ids] = params.map(String);
      for (const id of ids) travas.set(id, valor);
      updates += 1;
      return ids.length;
    },
  } as unknown as Q;
  return { exec, travas, updates: () => updates };
}

test('travar à mão: soma a trava sem perder as que já existiam', async () => {
  const { exec, travas } = bancoInteiro({ a: '', b: 'image', c: 'image,name' });
  assert.equal(await travarEmMassa(['a', 'b', 'c'], ['name'], exec), 2, 'c já tinha, não conta');
  assert.deepEqual(Object.fromEntries(travas), { a: 'name', b: 'image,name', c: 'image,name' });
});

test('travar à mão: só nos produtos pedidos, e nunca "todos"', async () => {
  const { exec, travas, updates } = bancoInteiro({ a: '', b: '' });
  assert.equal(await travarEmMassa(['a'], ['stock', 'price'], exec), 1);
  assert.equal(travas.get('a'), 'price,stock');
  assert.equal(travas.get('b'), '', 'quem não foi pedido fica solto');
  assert.equal(await travarEmMassa([], ['stock'], exec), 0, 'lista vazia não trava ninguém');
  assert.equal(await travarEmMassa(['b'], ['preco'], exec), 0, 'campo que não existe é ignorado');
  assert.equal(await travarEmMassa(['inexistente'], ['stock'], exec), 0);
  assert.equal(updates(), 1);
});

test('travar e soltar são o inverso um do outro', async () => {
  const { exec, travas } = bancoInteiro({ a: 'image' });
  await travarEmMassa(['a'], ['name'], exec);
  assert.equal(travas.get('a'), 'image,name');
  await destravarEmMassa(['a'], ['name'], exec);
  assert.equal(travas.get('a'), 'image');
});
