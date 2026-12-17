/**
 * Categorias editáveis pelo painel: renomear e apagar.
 *
 * A loja não conseguia tirar do menu uma categoria que o ERP tinha excluído,
 * nem trocar um nome. O que estes testes fixam é o cuidado: renomear não mexe
 * no endereço nem no rótulo que não é dela, e apagar só leva o que está vazio.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Q, Row } from '../src/db.ts';
import {
  apagarCategoria, renomearCategoria, renomearSubcategoria,
} from '../src/erp-categorias.ts';

/** Banco de mentira: responde por tabela e anota os comandos que mudam algo. */
function banco(estado: {
  categoria?: string | null; sub?: string | null;
  produtos?: number; fora?: number; grupos?: number; codigos?: string[];
}) {
  const comandos: { sql: string; params: unknown[] }[] = [];
  const exec: Q = {
    one: async (sql: string) => {
      if (/FROM categories/.test(sql)) {
        return estado.categoria == null ? null : ({ name: estado.categoria } as Row);
      }
      if (/FROM subcategories/.test(sql)) {
        return estado.sub == null ? null : ({ name: estado.sub } as Row);
      }
      if (/FROM products/.test(sql)) return { n: estado.produtos ?? 0, fora: estado.fora ?? 0 } as Row;
      if (/FROM product_groups/.test(sql)) return { n: estado.grupos ?? 0 } as Row;
      return null;
    },
    all: async () => (estado.codigos ?? []).map((code) => ({ code }) as Row),
    run: async (sql: string, params: unknown[] = []) => {
      comandos.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
      return 1;
    },
    lastId: () => 0,
  };
  return { exec, comandos };
}

test('renomear categoria muda só o nome — o id (o endereço) fica', async () => {
  const { exec, comandos } = banco({ categoria: 'Estátuas e Enfeites' });
  const r = await renomearCategoria('estatuas-e-enfeites', '  Estátuas   e Decoração ', exec);
  assert.equal(r.erro, '');
  assert.equal(r.nome, 'Estátuas e Decoração', 'espaço sobrando sai');
  assert.match(comandos[0].sql, /^UPDATE categories SET name = \? WHERE id = \?$/);
  assert.deepEqual(comandos[0].params, ['Estátuas e Decoração', 'estatuas-e-enfeites']);
});

/**
 * Em muitos produtos o rótulo é o nome da categoria DO ERP de onde a peça veio
 * ("Cruzes"), e não o da categoria da loja. Esse não é o que está mudando.
 */
test('o rótulo dos produtos só acompanha onde era igual ao nome antigo', async () => {
  const { exec, comandos } = banco({ categoria: 'Estátuas e Enfeites' });
  await renomearCategoria('estatuas-e-enfeites', 'Decoração', exec);
  const produtos = comandos.find((c) => /UPDATE products/.test(c.sql));
  assert.ok(produtos);
  assert.match(produtos.sql, /WHERE category = \? AND category_label = \?$/);
  assert.deepEqual(produtos.params, ['Decoração', 'estatuas-e-enfeites', 'Estátuas e Enfeites']);
});

test('renomear para o mesmo nome, ou para vazio, não grava nada', async () => {
  const igual = banco({ categoria: 'Cristais' });
  assert.equal((await renomearCategoria('cristais', 'Cristais', igual.exec)).erro, '');
  assert.equal(igual.comandos.length, 0);

  const vazio = banco({ categoria: 'Cristais' });
  assert.equal((await renomearCategoria('cristais', '   ', vazio.exec)).codigo, 'invalid_name');
  assert.equal((await renomearCategoria('cristais', 42, vazio.exec)).codigo, 'invalid_name');
  assert.equal(vazio.comandos.length, 0);
});

test('renomear o que não existe responde não encontrada', async () => {
  const { exec } = banco({ categoria: null, sub: null });
  assert.equal((await renomearCategoria('nada', 'X', exec)).codigo, 'not_found');
  assert.equal((await renomearSubcategoria('nada', 'nada', 'X', exec)).codigo, 'not_found');
});

test('renomear subcategoria', async () => {
  const { exec, comandos } = banco({ sub: 'Fotos e Porta Retratos' });
  const r = await renomearSubcategoria('estatuas-e-enfeites', 'fotos-e-porta-retratos', 'Porta-retratos', exec);
  assert.equal(r.nome, 'Porta-retratos');
  assert.deepEqual(comandos[0].params, ['Porta-retratos', 'estatuas-e-enfeites', 'fotos-e-porta-retratos']);
});

/** Antes, só a categoria criada no painel podia sair; a do ERP era recusada. */
test('categoria vazia é apagada, venha de onde vier', async () => {
  const { exec, comandos } = banco({ categoria: 'Quadros' });
  const r = await apagarCategoria('quadros', exec);
  assert.equal(r.erro, '');
  assert.equal(r.apagou, 'Quadros');
  assert.match(comandos[0].sql, /UPDATE categories SET group_id = NULL WHERE group_id = \?/,
    'as categorias que estavam dentro dela voltam para o topo');
  assert.match(comandos[1].sql, /^DELETE FROM categories WHERE id = \?$/);
});

test('categoria com produto não sai — inclusive produto fora da vitrine', async () => {
  const { exec, comandos } = banco({ categoria: 'Quadros', produtos: 2, fora: 1 });
  const r = await apagarCategoria('quadros', exec);
  assert.equal(r.codigo, 'category_has_products');
  assert.match(r.erro, /2 produto\(s\)/);
  assert.match(r.erro, /1 fora da vitrine/);
  assert.equal(comandos.length, 0);
});

test('categoria com código do ERP amarrado ou com grupo de variações não sai', async () => {
  const amarrada = banco({ categoria: 'Quadros', codigos: ['12', '68'] });
  const r = await apagarCategoria('quadros', amarrada.exec);
  assert.equal(r.codigo, 'category_linked_to_erp');
  assert.match(r.erro, /12, 68/);
  assert.equal(amarrada.comandos.length, 0);

  const comGrupo = banco({ categoria: 'Quadros', grupos: 1 });
  assert.equal((await apagarCategoria('quadros', comGrupo.exec)).codigo, 'category_has_groups');
  assert.equal(comGrupo.comandos.length, 0);
});
