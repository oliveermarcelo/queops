/**
 * Busca da loja — acento e maiúscula não podem mudar o resultado.
 *
 * Veio de um relato da lojista: buscar "pirâmide" trazia um item só. Todos os
 * 151 nomes do catálogo usam "Pirâmide", e a busca comparava letra a letra —
 * "piramide", como se digita no celular, não achava nada.
 *
 * A função mora no front (`src/utils/busca.ts`); o import é em tempo de
 * execução para o `tsc` do servidor não tentar compilar a pasta da vitrine.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { semAcento, contemTermo } = await import(
  new URL('../../src/utils/busca.ts', import.meta.url).href
) as typeof import('../../src/utils/busca.ts');

test('acento e maiúscula somem dos dois lados', () => {
  assert.equal(semAcento('  Pirâmide  de   QUÉOPS '), 'piramide de queops');
  assert.equal(semAcento('Incensário · Açafrão'), 'incensario · acafrao');
  assert.equal(semAcento(null), '');
});

test('"piramide", "Pirâmide" e "PIRAMIDE" acham a mesma peça', () => {
  const nome = 'Pirâmide de Cobre 15 cm';
  for (const termo of ['piramide', 'Pirâmide', 'PIRAMIDE', 'pirâmide ']) {
    assert.equal(contemTermo(nome, termo), true, termo);
  }
  assert.equal(contemTermo('Piramide sem acento no cadastro', 'pirâmide'), true);
});

test('as palavras valem em qualquer ordem, e todas precisam estar', () => {
  const nome = 'Pirâmide de Cobre 15 cm';
  assert.equal(contemTermo(nome, 'piramide cobre'), true);
  assert.equal(contemTermo(nome, 'cobre piramide'), true);
  assert.equal(contemTermo(nome, 'piramide cristal'), false);
  assert.equal(contemTermo(nome, ''), true, 'sem termo, tudo passa');
});
