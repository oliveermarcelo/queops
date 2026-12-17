/**
 * Apagar subcategoria vazia.
 *
 * O ERP excluiu uma categoria dele, os produtos saíram, e a subcategoria ficou
 * no menu da loja levando a uma lista vazia — sem botão para tirar. A regra
 * que estes testes fixam é a recusa: só sai o que não tem nada pendurado.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Q, Row } from '../src/db.ts';
import { apagarSubcategoria } from '../src/erp-categorias.ts';

function banco(estado: {
  existe?: boolean; produtos?: number; fora?: number; grupos?: number; codigos?: string[];
}) {
  const apagadas: unknown[][] = [];
  const exec: Q = {
    one: async (sql: string) => {
      if (/FROM subcategories/.test(sql)) {
        return estado.existe === false ? null : ({ name: 'Fotos e Porta Retratos' } as Row);
      }
      if (/FROM products/.test(sql)) {
        return { n: estado.produtos ?? 0, fora: estado.fora ?? 0 } as Row;
      }
      if (/FROM product_groups/.test(sql)) return { n: estado.grupos ?? 0 } as Row;
      return null;
    },
    all: async () => (estado.codigos ?? []).map((code) => ({ code }) as Row),
    run: async (_sql: string, params: unknown[] = []) => { apagadas.push(params); return 1; },
    lastId: () => 0,
  };
  return { exec, apagadas };
}

const apagar = (exec: Q) =>
  apagarSubcategoria('estatuas-e-enfeites', 'fotos-e-porta-retratos', exec);

test('subcategoria vazia e desamarrada é apagada', async () => {
  const { exec, apagadas } = banco({});
  const r = await apagar(exec);
  assert.equal(r.erro, '');
  assert.equal(r.apagou, 'Fotos e Porta Retratos');
  assert.deepEqual(apagadas, [['estatuas-e-enfeites', 'fotos-e-porta-retratos']]);
});

test('com produto dentro, recusa — inclusive produto fora da vitrine', async () => {
  const { exec, apagadas } = banco({ produtos: 3, fora: 3 });
  const r = await apagar(exec);
  assert.equal(r.codigo, 'subcategory_has_products');
  assert.match(r.erro, /3 produto\(s\)/);
  assert.match(r.erro, /3 fora da vitrine/, 'diz que são produtos que a vitrine não mostra');
  assert.equal(apagadas.length, 0);
});

test('com código do ERP amarrado, recusa e diz qual código', async () => {
  const { exec, apagadas } = banco({ codigos: ['68'] });
  const r = await apagar(exec);
  assert.equal(r.codigo, 'subcategory_linked_to_erp');
  assert.match(r.erro, /68/);
  assert.equal(apagadas.length, 0);
});

test('com grupo de variações dentro, recusa', async () => {
  const { exec, apagadas } = banco({ grupos: 1 });
  assert.equal((await apagar(exec)).codigo, 'subcategory_has_groups');
  assert.equal(apagadas.length, 0);
});

test('subcategoria que não existe responde não encontrada', async () => {
  const { exec, apagadas } = banco({ existe: false });
  assert.equal((await apagar(exec)).codigo, 'not_found');
  assert.equal(apagadas.length, 0);
});
