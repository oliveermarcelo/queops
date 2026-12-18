/**
 * Banners da loja — o carrossel do topo, os dois cartões ao lado dele e a
 * faixa promocional do meio da home.
 *
 * Tudo isso era texto e imagem CRAVADOS no código da vitrine. Dois defeitos
 * nasceram daí, e os dois chegaram à produção:
 *
 *  - As imagens apontavam para arquivos em `/banners/`, baixados por um script
 *    de desenvolvimento e que nunca foram para o servidor. O carrossel ficou
 *    só com o véu verde, sem foto nenhuma, e ninguém tinha como trocar.
 *  - Os botões levavam a categorias pelo id (`incensos`). Quando a loja passou
 *    a espelhar a árvore do ERP, parte desses ids deixou de existir, e o botão
 *    passou a abrir uma lista vazia.
 *
 * Aqui os banners viram configuração da loja (chave `banners` em
 * `store_config`), editada em Painel → Banners. O padrão abaixo é exatamente o
 * que estava cravado, para a vitrine não mudar no dia em que isto sobe.
 */

import { type Q, q } from './db.ts';

/** Para onde o banner leva. */
export interface BannerLink {
  /**
   * `products`: todos os produtos. `category`: uma categoria (e, opcional, uma
   * subcategoria). `url`: endereço livre. `none`: o banner não é clicável.
   */
  type: 'products' | 'category' | 'url' | 'none';
  category: string;
  subcategory: string;
  url: string;
}

export interface HeroSlide {
  id: string;
  image: string;
  kicker: string;
  title: string;
  highlight: string;
  subtitle: string;
  /** Texto do botão. Vazio = sem botão; o banner inteiro vira o link. */
  cta: string;
  link: BannerLink;
  /**
   * Véu verde sobre a foto, que dá leitura ao texto branco. Desligado, a
   * imagem aparece limpa — para arte que já vem com o texto desenhado.
   */
  veil: boolean;
  /** Intensidade do véu, de 0 a 100 (%). 100 é o véu cheio de sempre. */
  veilStrength: number;
  active: boolean;
}

export interface SideBanner {
  title: string;
  subtitle: string;
  /** Opcional. Sem imagem, o cartão usa o degradê de sempre. */
  image: string;
  link: BannerLink;
  active: boolean;
}

export interface PromoBanner {
  image: string;
  kicker: string;
  title: string;
  highlight: string;
  text: string;
  cta: string;
  link: BannerLink;
  active: boolean;
}

export interface Banners {
  hero: HeroSlide[];
  /** Sempre dois: o de cima e o de baixo. */
  side: [SideBanner, SideBanner];
  promo: PromoBanner;
}

/** Teto de slides do carrossel. Acima disso ninguém chega ao último. */
export const MAX_SLIDES = 8;

const PRODUTOS: BannerLink = { type: 'products', category: '', subcategory: '', url: '' };
const categoria = (id: string): BannerLink => ({
  type: 'category', category: id, subcategory: '', url: '',
});

/** O que a vitrine mostrava com tudo cravado no código. */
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

const texto = (v: unknown, max: number): string =>
  (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);

const ligado = (v: unknown, padrao: boolean): boolean =>
  (typeof v === 'boolean' ? v : padrao);

const objeto = (v: unknown): Record<string, unknown> =>
  (v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

/**
 * Endereço de imagem aceito: caminho da própria loja (`/midia/...`) ou http(s).
 *
 * Nada de `data:`: a imagem embutida iria inteira para dentro da configuração,
 * que viaja em toda abertura da vitrine. O painel sobe o arquivo antes e manda
 * só o endereço. Inválido vira vazio — o banner aparece sem foto, e não quebrado.
 */
function imagem(v: unknown): string {
  const url = typeof v === 'string' ? v.trim().slice(0, 500) : '';
  if (/^\/[^/\\]/.test(url)) return url;
  if (/^https?:\/\//i.test(url)) {
    try { new URL(url); return url; } catch { return ''; }
  }
  return '';
}

/**
 * Link aceito no tipo `url`: http(s) ou caminho da loja. `javascript:` e
 * parentes não passam — o endereço vai para um `href` na vitrine.
 */
function endereco(v: unknown): string {
  const url = typeof v === 'string' ? v.trim().slice(0, 500) : '';
  if (/^\/[^/\\]/.test(url) || url === '/') return url;
  if (/^https?:\/\//i.test(url)) {
    try { new URL(url); return url; } catch { return ''; }
  }
  return '';
}

const slug = (v: unknown): string =>
  (typeof v === 'string' ? v : '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 100);

function link(v: unknown, padrao: BannerLink): BannerLink {
  const o = objeto(v);
  const tipo = o.type;
  if (tipo === 'category') {
    const cat = slug(o.category);
    // Categoria vazia não é link para categoria nenhuma: cai em "todos".
    if (cat === '') return { ...PRODUTOS };
    return { type: 'category', category: cat, subcategory: slug(o.subcategory), url: '' };
  }
  if (tipo === 'url') {
    const url = endereco(o.url);
    return url === '' ? { ...PRODUTOS } : { type: 'url', category: '', subcategory: '', url };
  }
  if (tipo === 'none') return { type: 'none', category: '', subcategory: '', url: '' };
  if (tipo === 'products') return { ...PRODUTOS };
  return { ...padrao };
}

/**
 * Deixa qualquer entrada no formato certo.
 *
 * Vale para o que vem do painel e para o que está no banco: a vitrine recebe
 * isto direto, e um campo faltando ou do tipo errado não pode derrubar a home.
 * O que não é reconhecido cai no padrão; texto é cortado no tamanho que o
 * layout aguenta.
 */
/**
 * Intensidade do véu, de 0 a 100.
 *
 * Banner gravado antes deste campo existir não tem o valor: vale 100, que é o
 * véu de sempre — publicar a novidade não pode clarear o banner de ninguém.
 */
function intensidade(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizarBanners(bruto: unknown): Banners {
  const o = objeto(bruto);

  const usados = new Set<string>();
  const hero: HeroSlide[] = [];
  const lista = Array.isArray(o.hero) ? o.hero : DEFAULT_BANNERS.hero;
  for (const item of lista.slice(0, MAX_SLIDES)) {
    const s = objeto(item);
    // Id estável e único: é a chave do slide na animação da vitrine.
    let id = slug(s.id) || `slide-${hero.length + 1}`;
    for (let n = 2; usados.has(id); n++) id = `${slug(s.id) || 'slide'}-${n}`;
    usados.add(id);
    hero.push({
      id,
      image: imagem(s.image),
      kicker: texto(s.kicker, 60),
      title: texto(s.title, 60),
      highlight: texto(s.highlight, 80),
      subtitle: texto(s.subtitle, 200),
      cta: texto(s.cta, 30),
      link: link(s.link, PRODUTOS),
      veil: ligado(s.veil, true),
      veilStrength: intensidade(s.veilStrength),
      active: ligado(s.active, true),
    });
  }

  const lados = Array.isArray(o.side) ? o.side : [];
  const lado = (i: 0 | 1): SideBanner => {
    const padrao = DEFAULT_BANNERS.side[i];
    if (lados[i] === undefined) return { ...padrao, link: { ...padrao.link } };
    const s = objeto(lados[i]);
    return {
      title: texto(s.title, 50),
      subtitle: texto(s.subtitle, 90),
      image: imagem(s.image),
      link: link(s.link, padrao.link),
      active: ligado(s.active, true),
    };
  };

  const p = o.promo === undefined ? null : objeto(o.promo);
  const promo: PromoBanner = p === null
    ? { ...DEFAULT_BANNERS.promo, link: { ...DEFAULT_BANNERS.promo.link } }
    : {
      image: imagem(p.image),
      kicker: texto(p.kicker, 60),
      title: texto(p.title, 60),
      highlight: texto(p.highlight, 60),
      text: texto(p.text, 240),
      cta: texto(p.cta, 30),
      link: link(p.link, PRODUTOS),
      active: ligado(p.active, true),
    };

  return { hero, side: [lado(0), lado(1)], promo };
}

/** Os banners como estão gravados — ou o padrão, se a loja nunca os editou. */
export async function getBanners(exec: Q = q): Promise<Banners> {
  const linha = await exec.one(
    'SELECT config_val FROM store_config WHERE config_key = ?', ['banners'],
  );
  if (linha === null) return normalizarBanners(DEFAULT_BANNERS);
  try {
    return normalizarBanners(JSON.parse(String(linha.config_val)));
  } catch {
    return normalizarBanners(DEFAULT_BANNERS);
  }
}

/** Grava os banners (já normalizados) e devolve o que ficou. */
export async function salvarBanners(bruto: unknown, exec: Q = q): Promise<Banners> {
  const banners = normalizarBanners(bruto);
  await exec.run(
    `INSERT INTO store_config (config_key, config_val) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE config_val = VALUES(config_val)`,
    ['banners', JSON.stringify(banners)],
  );
  return banners;
}

/**
 * O que vai para a vitrine: só o que está ligado.
 *
 * Slide desligado é rascunho da loja — não tem por que viajar para o
 * navegador de todo visitante, nem aparecer para quem abrir a resposta.
 */
export function bannersDaVitrine(b: Banners): Banners {
  return { ...b, hero: b.hero.filter((s) => s.active) };
}
