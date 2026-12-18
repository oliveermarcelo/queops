/**
 * Banners da home — o que a vitrine e o painel compartilham.
 *
 * O dado mora no servidor (server/src/banners.ts) e chega pelo catálogo. Este
 * arquivo guarda o que é do navegador: o padrão de reserva, as medidas que
 * cada banner ocupa na tela e a tradução de "para onde leva" em navegação.
 */

import type { BannerLink, Banners } from './types';

const PRODUTOS: BannerLink = { type: 'products', category: '', subcategory: '', url: '' };
const categoria = (id: string): BannerLink => ({
  type: 'category', category: id, subcategory: '', url: '',
});

/**
 * O mesmo padrão do servidor. Só aparece em dois casos: servidor de versão
 * anterior, que ainda não manda `banners`, e o primeiro instante do painel.
 * Um teste compara este objeto com o do servidor.
 */
export const DEFAULT_BANNERS: Banners = {
  hero: [
    {
      id: 'piramides',
      image: '/banners/hero-piramides.jpg',
      kicker: 'Feito à mão desde 1996',
      title: 'Pirâmides Artesanais',
      highlight: 'proporcionais à de Quéops',
      subtitle: 'Pirâmides de cobre e cristal lapidadas com técnica própria, na geometria exata da Grande Pirâmide.',
      cta: 'Ver pirâmides',
      link: categoria('piramides'),
      veil: true,
      veilStrength: 100,
      active: true,
    },
    {
      id: 'cristais',
      image: '/banners/hero-cristais.jpg',
      kicker: 'Energia e equilíbrio',
      title: 'Cristais Selecionados',
      highlight: '',
      subtitle: 'Ametistas, quartzos e minerais escolhidos individualmente por procedência e beleza natural.',
      cta: 'Ver cristais',
      link: categoria('cristais'),
      veil: true,
      veilStrength: 100,
      active: true,
    },
    {
      id: 'incensos',
      image: '/banners/hero-incensos.jpg',
      kicker: 'Aromas que acalmam',
      title: 'Incensos & Essências',
      highlight: '',
      subtitle: 'Uma seleção completa de incensos, incensários e difusores para criar momentos de paz.',
      cta: 'Ver incensos',
      link: categoria('incensos'),
      veil: true,
      veilStrength: 100,
      active: true,
    },
  ],
  side: [
    {
      title: 'Enviamos para todo o mundo',
      subtitle: 'envio nacional e internacional, com embalagem própria',
      image: '',
      link: PRODUTOS,
      active: true,
    },
    {
      title: 'Destaques da loja',
      subtitle: 'as peças preferidas dos clientes',
      image: '',
      link: categoria('destaques'),
      active: true,
    },
  ],
  promo: {
    image: '/banners/promo.jpg',
    kicker: 'Energia em cada ambiente',
    title: 'Da nossa lapidação',
    highlight: 'para o seu lar',
    text: 'Nosso objetivo é criar possibilidades para que as pessoas alcancem a Harmonia, a Felicidade e a Paz.',
    cta: 'Explorar o catálogo',
    link: PRODUTOS,
    active: true,
  },
};

/** Máximo de slides no carrossel. O servidor corta acima disso. */
export const MAX_SLIDES = 8;

/**
 * Listas que não são categoria do cadastro, mas a vitrine sabe abrir: saem de
 * regras ("em destaque", "chegou há pouco"), e não de uma prateleira.
 */
export const LISTAS_ESPECIAIS: { id: string; nome: string }[] = [
  { id: 'destaques', nome: 'Destaques' },
  { id: 'novidades', nome: 'Novidades' },
];

/**
 * As medidas de cada banner.
 *
 * `recomendado` é o arquivo a enviar: o dobro do maior tamanho em que o banner
 * aparece, para ficar nítido em tela de alta densidade. As medidas "na tela"
 * saem do layout (Hero.tsx e PromoBanner.tsx) — se as alturas de lá mudarem,
 * estas mudam junto.
 *
 * A imagem preenche a moldura e é CORTADA para caber: no computador o banner é
 * largo, no celular é quase quadrado, e a mesma foto serve aos dois. Por isso
 * o assunto vai no centro — é a única parte que aparece em todas as telas.
 */
export const MEDIDAS = {
  hero: {
    recomendado: '1920 × 1000 px',
    proporcao: 1920 / 1000,
    naTela: 'Computador 804 × 420 · tablet até 960 × 360 · celular 358 × 260',
    dica: 'Deixe o assunto no centro: o celular corta as laterais e o tablet corta em cima e embaixo. '
      + 'Com o véu ligado, o texto ocupa a metade esquerda.',
  },
  side: {
    recomendado: '800 × 400 px',
    proporcao: 2,
    naTela: 'Computador 392 × 200 · celular 171 × 120',
    dica: 'Imagem opcional. O título fica embaixo, à esquerda, sobre um véu escuro.',
  },
  promo: {
    recomendado: '1920 × 800 px',
    proporcao: 1920 / 800,
    naTela: 'Computador 1216 × ~480 · celular 358 × ~440',
    dica: 'A foto fica esmaecida atrás do texto, como textura. Detalhe fino não aparece.',
  },
} as const;

/** O que a vitrine sabe fazer com um link de banner. */
export interface NavegacaoDeBanner {
  abrirProdutos: () => void;
  abrirCategoria: (categoria: string, subcategoria?: string) => void;
  /** Ids de categoria que existem hoje no cadastro. */
  categorias: ReadonlySet<string>;
}

/**
 * Transforma o link em ação — ou `null`, se o banner não é clicável.
 *
 * Categoria que deixou de existir cai em "todos os produtos", e não numa
 * lista vazia: foi assim que o botão "Ver incensos" ficou levando a lugar
 * nenhum quando a loja passou a espelhar as categorias do ERP.
 */
export function acaoDoLink(link: BannerLink, nav: NavegacaoDeBanner): (() => void) | null {
  if (link.type === 'none') return null;
  if (link.type === 'url') {
    return link.url === '' ? null : () => { window.location.assign(link.url); };
  }
  if (link.type === 'category') {
    const existe = nav.categorias.has(link.category)
      || LISTAS_ESPECIAIS.some((l) => l.id === link.category);
    if (!existe) return nav.abrirProdutos;
    return () => nav.abrirCategoria(link.category, link.subcategory || undefined);
  }
  return nav.abrirProdutos;
}
