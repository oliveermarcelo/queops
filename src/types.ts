/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  name: string;
  category: string; // slug da categoria-mãe, ex.: 'piramides', 'cristais'
  subcategory?: string; // slug da subcategoria, ex.: 'piramides-de-cobre'
  categoryLabel: string; // rótulo exibido, ex.: 'Pirâmides de Cobre'
  description: string;
  longDescription?: string;
  price: number;
  oldPrice?: number; // original price when on sale (renders strikethrough + % off)
  /** Saldo em estoque. Pode ter fração: o ERP trabalha o saldo assim. */
  stock?: number;
  image: string;
  highlight?: boolean;
  tag?: string; // ex.: 'DESTAQUE', 'NOVIDADE'
  /**
   * Peso da peça em QUILOS — é o que a cotação de frete usa.
   *
   * Era texto livre fazendo dois papéis ao mesmo tempo: rótulo na vitrine e
   * peso para o frete. Como texto, ninguém lia "0,2kg" como número — nem o
   * ERP, nem o próprio cálculo de frete, que garimpava o valor no meio da
   * frase. O rótulo passou a ser `weightLabel`.
   */
  weight: number;
  /** Medida/formato exibido na vitrine, ex.: 'Base 15cm · cobre'. Só texto. */
  weightLabel?: string;
  /**
   * Campos travados contra o ERP: foram alterados no painel, e o que o ERP
   * enviar para eles é ignorado até a trava ser solta. Ausente = nenhum.
   * Só interessa ao painel; a vitrine não usa.
   */
  lockedFields?: string[];
  /**
   * Dias úteis de FABRICAÇÃO da peça. Ausente ou 0 = pronta entrega.
   *
   * Parte do catálogo é de fabricação própria: a peça é produzida depois da
   * venda. Este prazo é somado ao do frete em tudo que o cliente lê — a
   * transportadora só conta os dias a partir da postagem.
   */
  productionDays?: number;
  /**
   * Medidas da CAIXA DE ENVIO, em centímetros. Ausente = não informada.
   * São da embalagem, não da peça. A vitrine não mostra; servem à cotação.
   */
  height?: number;
  width?: number;
  length?: number;
  /**
   * Fotos extras, além da capa (`image`), na ordem de exibição.
   *
   * A capa NÃO entra aqui: ela é usada sozinha na vitrine, no carrinho e no
   * e-mail de pedido. Repeti-la obrigaria cada um desses lugares a saber que o
   * primeiro item é especial, e alguém acabaria mostrando a mesma foto duas
   * vezes.
   */
  images?: string[];
  sku: string;
  /** Materiais e composição da peça. */
  ingredients?: string;
  /** false = fora da vitrine (exclusão suave). Só o painel recebe este campo. */
  active?: boolean;
  /**
   * Criado pelo ERP e retido até a conferência de agrupamento.
   *
   * Produto retido não aparece na vitrine. A vitrine nem o recebe — quem usa
   * este campo é o painel, para montar a fila de conferência.
   */
  pendingReview?: boolean;
  /**
   * O grupo de variações, quando este "produto" é na verdade um produto pai.
   *
   * A vitrine representa o grupo como um Product — com o nome, a foto e a
   * categoria do grupo, e o MENOR preço entre as variações disponíveis. É o
   * que permite que o card, a listagem, a busca, os filtros e os trilhos
   * continuem funcionando sem saber que variação existe: para eles, é um
   * produto como outro qualquer.
   *
   * Quem precisa saber é só a página do produto, que lê daqui para montar os
   * seletores — e o carrinho, que NUNCA recebe este objeto: ele recebe a
   * variação escolhida, com o id e o SKU de verdade. Essa é a regra que faz o
   * pedido sair indistinguível de um pedido de produtos soltos.
   */
  group?: ProductGroup;
  /**
   * Texto extra que a busca enxerga e a tela não mostra.
   *
   * Existe para o grupo poder ser encontrado por QUALQUER SKU das variações
   * dele. Sem isso, quem copia o código da etiqueta e cola na busca não acha
   * nada — e o código que ela tem na mão é o da variação, nunca o do grupo.
   */
  searchTerms?: string;
}

/** Um eixo de variação ("Cor", "Tamanho") com as opções na ordem do seletor. */
export interface VariantAxis {
  name: string;
  position: number;
  options: { value: string; position: number }[];
}

/**
 * Uma variação dentro do grupo.
 *
 * Só o id e os valores dos eixos. Preço, estoque, SKU e foto NÃO se repetem
 * aqui: eles são do produto, que vem inteiro no mesmo catálogo. Duas fontes
 * para o mesmo número acabam divergindo, e o dia em que divergissem o seletor
 * mostraria um preço e o carrinho cobraria outro.
 */
export interface VariantRef {
  productId: string;
  position: number;
  /** { "Tamanho": "15cm" } */
  values: Record<string, string>;
}

export interface ProductGroup {
  id: string;
  /** Código do grupo (GRP-...). Para diagnóstico — não é SKU e não compra. */
  code: string;
  axes: VariantAxis[];
  variants: VariantRef[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

// Mega-menu taxonomy
export interface SubCategory {
  id: string;
  name: string;
  /**
   * Verdadeiro quando este item do segundo nível é, ele próprio, uma
   * CATEGORIA agrupada — e não uma subcategoria.
   *
   * O ERP manda categorias soltas ("Pirâmides de Cristal", "de Madeira"); a
   * loja as pendura numa categoria geral sem mover produto nenhum. Filtrar por
   * uma delas é comparar com `product.category`, e não com `product.subcategory`.
   */
  isCategory?: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  icon: string; // lucide icon name
  featured?: boolean; // highlighted entry (e.g. Promoções, Novidades)
  /**
   * Vitrine da categoria, editada em Painel → Vitrine das Categorias.
   *
   * `home` decide quem aparece na seção "Explore por categoria". Ela era seis
   * cartões cravados no código, com ids que deixaram de existir quando a loja
   * passou a espelhar a árvore do ERP — os cartões levavam a uma lista vazia.
   */
  image?: string;
  blurb?: string;
  home?: boolean;
  position?: number;
  /** Criada no painel (categoria geral), e não vinda do ERP. */
  manual?: boolean;
  /** Categoria geral em que esta está pendurada, ou null. */
  groupId?: string | null;
  subcategories: SubCategory[];
}

export interface ValueProp {
  id: string;
  title: string;
  description: string;
  icon: string;
}

// ---------------------------------------------------------------------
// Banners da home — carrossel do topo, cartões laterais e faixa promocional.
// Editados em Painel → Banners; o formato é o de server/src/banners.ts.
// ---------------------------------------------------------------------

/** Para onde o banner leva. */
export interface BannerLink {
  /** `products`: todos os produtos. `none`: o banner não é clicável. */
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
  /** Véu verde sobre a foto, para o texto branco ter leitura. */
  veil: boolean;
  /** Intensidade do véu, de 0 a 100 (%). Ausente = 100, o véu cheio. */
  veilStrength?: number;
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

export interface PromoBannerConfig {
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
  promo: PromoBannerConfig;
}

