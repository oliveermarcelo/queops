/**
 * Limite de opções por eixo de variação.
 *
 * A loja chegou a um grupo com dezenas de tamanhos, bateu no limite antigo
 * (60) e recebeu um erro que não dizia quantas opções havia — enquanto a tela
 * mostrava outro número, o de variações. Estes testes fixam o limite novo e a
 * mensagem que explica a conta.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LIMITE_DE_OPCOES, problemaNosEixos } from '../src/variacoes.ts';

const opcoes = (n: number) => Array.from({ length: n }, (_, i) => `Tamanho ${i + 1}`);

test('o limite é de 80 opções por eixo', () => {
  assert.equal(LIMITE_DE_OPCOES, 80);
});

test('61 opções, que o limite antigo recusava, agora passam', () => {
  assert.equal(problemaNosEixos([{ name: 'Tamanho', options: opcoes(61) }]), '');
});

test('exatamente 80 opções passam; a 81ª é recusada', () => {
  assert.equal(problemaNosEixos([{ name: 'Tamanho', options: opcoes(80) }]), '');
  const erro = problemaNosEixos([{ name: 'Tamanho', options: opcoes(81) }]);
  assert.match(erro, /tem 81 opções/, 'a mensagem diz quantas opções o eixo tem');
  assert.match(erro, /máximo é 80/);
  assert.match(erro, /nenhuma variação usa/, 'e avisa que opção sem variação também conta');
});

test('opção em branco não conta para o limite', () => {
  assert.equal(problemaNosEixos([{ name: 'Tamanho', options: [...opcoes(80), '', '  '] }]), '');
});

/**
 * O painel repete o número para avisar antes de salvar. Se os dois divergirem,
 * a tela deixa passar o que o servidor recusa (ou bloqueia o que ele aceita).
 */
test('o painel usa o mesmo limite do servidor', () => {
  const tela = readFileSync(
    new URL('../../src/admin/modules/VariacoesAdmin.tsx', import.meta.url), 'utf8',
  );
  const achado = /const LIMITE_DE_OPCOES = (\d+);/.exec(tela);
  assert.ok(achado, 'VariacoesAdmin.tsx precisa declarar LIMITE_DE_OPCOES');
  assert.equal(Number(achado[1]), LIMITE_DE_OPCOES);
});
