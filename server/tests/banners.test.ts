/**
 * Banners da home.
 *
 * O que vai aqui é enviado direto para a vitrine. Estes testes fixam duas
 * coisas: que qualquer entrada torta vira um banner utilizável (a home não
 * pode cair por um campo faltando), e que nada perigoso passa para um `href`
 * ou um `src`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  bannersDaVitrine, DEFAULT_BANNERS, MAX_SLIDES, normalizarBanners,
} from '../src/banners.ts';

/**
 * A vitrine guarda uma cópia do padrão, para o servidor de versão anterior e
 * para o primeiro instante do painel. O endereço é montado em tempo de
 * execução de propósito: é um arquivo do navegador, e o compilador do servidor
 * não deve tentar checá-lo.
 */
test('o padrão do servidor e o de reserva da vitrine são o mesmo', async () => {
  const daVitrine = await import(new URL('../../src/banners.ts', import.meta.url).href);
  assert.deepEqual(daVitrine.DEFAULT_BANNERS, DEFAULT_BANNERS);
  assert.equal(daVitrine.MAX_SLIDES, MAX_SLIDES);
});

/** No dia em que isto sobe, a home tem de continuar como estava. */
test('sem nada gravado, vale exatamente o que estava cravado no código', () => {
  const b = normalizarBanners(DEFAULT_BANNERS);
  assert.deepEqual(b, DEFAULT_BANNERS);
  assert.deepEqual(b.hero.map((s) => s.title), [
    'Pirâmides Artesanais', 'Cristais Selecionados', 'Incensos & Essências',
  ]);
});

test('entrada vazia ou torta cai no padrão, sem quebrar', () => {
  for (const lixo of [null, undefined, 'texto', 42, [], { hero: 'x', side: 7, promo: [] }]) {
    const b = normalizarBanners(lixo);
    assert.equal(b.side.length, 2);
    assert.equal(typeof b.promo.title, 'string');
    assert.ok(Array.isArray(b.hero));
  }
  assert.equal(normalizarBanners({}).hero.length, 3, 'sem lista de slides, vale a padrão');
});

test('lista de slides vazia é respeitada: a loja pode ficar sem carrossel', () => {
  assert.deepEqual(normalizarBanners({ hero: [] }).hero, []);
});

test('slide incompleto ganha valores seguros', () => {
  const [s] = normalizarBanners({ hero: [{ title: '  Natal   na loja  ' }] }).hero;
  assert.equal(s.title, 'Natal na loja', 'espaço sobrando sai');
  assert.equal(s.id, 'slide-1');
  assert.equal(s.image, '');
  assert.equal(s.veil, true);
  assert.equal(s.veilStrength, 100, 'banner antigo, sem o campo, fica com o véu cheio');
  assert.equal(s.active, true);
  assert.deepEqual(s.link, { type: 'products', category: '', subcategory: '', url: '' });
});

test('ids de slide são únicos — são a chave da animação na vitrine', () => {
  const ids = normalizarBanners({ hero: [{ id: 'a' }, { id: 'a' }, { id: 'A' }, {}] })
    .hero.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test(`o carrossel tem no máximo ${MAX_SLIDES} slides`, () => {
  const muitos = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, title: `Slide ${i}` }));
  assert.equal(normalizarBanners({ hero: muitos }).hero.length, MAX_SLIDES);
});

test('texto é cortado no tamanho que o layout aguenta', () => {
  const [s] = normalizarBanners({ hero: [{ title: 'x'.repeat(500), cta: 'y'.repeat(500) }] }).hero;
  assert.equal(s.title.length, 60);
  assert.equal(s.cta.length, 30);
});

test('imagem: caminho da loja e http(s) passam; data: e o resto viram vazio', () => {
  const img = (image: unknown) => normalizarBanners({ hero: [{ image }] }).hero[0].image;
  assert.equal(img('/midia/abc.png'), '/midia/abc.png');
  assert.equal(img('https://exemplo.com.br/b.jpg'), 'https://exemplo.com.br/b.jpg');
  assert.equal(img('data:image/png;base64,AAAA'), '', 'imagem embutida não entra na configuração');
  assert.equal(img('javascript:alert(1)'), '');
  assert.equal(img('//outro-site.com/x.png'), '', 'endereço sem protocolo aponta para fora');
  assert.equal(img(123), '');
});

test('link do tipo endereço não aceita javascript: nem similares', () => {
  const link = (l: unknown) => normalizarBanners({ hero: [{ link: l }] }).hero[0].link;
  assert.deepEqual(link({ type: 'url', url: 'https://exemplo.com.br/promo' }),
    { type: 'url', category: '', subcategory: '', url: 'https://exemplo.com.br/promo' });
  assert.equal(link({ type: 'url', url: '/politica-de-troca' }).url, '/politica-de-troca');
  for (const ruim of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'vbscript:x', '']) {
    assert.equal(link({ type: 'url', url: ruim }).type, 'products', `"${ruim}" não pode virar link`);
  }
});

test('link de categoria guarda só o slug; categoria vazia cai em todos os produtos', () => {
  const link = (l: unknown) => normalizarBanners({ hero: [{ link: l }] }).hero[0].link;
  assert.deepEqual(link({ type: 'category', category: 'Estatuas-E-Enfeites', subcategory: 'natal' }),
    { type: 'category', category: 'estatuas-e-enfeites', subcategory: 'natal', url: '' });
  assert.equal(link({ type: 'category', category: '' }).type, 'products');
  assert.equal(link({ type: 'category', category: '"><script>' }).category, 'script');
  assert.equal(link({ type: 'none' }).type, 'none');
  assert.equal(link({ type: 'qualquer' }).type, 'products');
});

test('os cartões laterais são sempre dois', () => {
  assert.equal(normalizarBanners({ side: [] }).side.length, 2);
  assert.equal(normalizarBanners({ side: [{ title: 'Só um' }] }).side[1].title, 'Destaques da loja');
  const tres = normalizarBanners({ side: [{ title: 'a' }, { title: 'b' }, { title: 'c' }] }).side;
  assert.deepEqual(tres.map((s) => s.title), ['a', 'b']);
});

test('a vitrine só recebe os slides ligados', () => {
  const b = normalizarBanners({
    hero: [{ id: 'a', title: 'No ar' }, { id: 'b', title: 'Rascunho', active: false }],
  });
  assert.deepEqual(bannersDaVitrine(b).hero.map((s) => s.id), ['a']);
  assert.equal(b.hero.length, 2, 'o painel continua vendo os dois');
});

test('intensidade do véu fica entre 0 e 100', () => {
  const hero = normalizarBanners({ hero: [
    { title: 'a', veilStrength: 40 },
    { title: 'b', veilStrength: 250 },
    { title: 'c', veilStrength: -3 },
    { title: 'd', veilStrength: 'abc' },
    { title: 'e', veilStrength: '35' },
  ] }).hero;
  assert.deepEqual(hero.map((s) => s.veilStrength), [40, 100, 0, 100, 35]);
});
