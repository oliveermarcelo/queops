/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Banners, MenuCategory, Product } from '../types';

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'shipped'
  | 'delivered'
  | 'canceled';

export interface OrderItem {
  productId: string;
  sku?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalPrice?: number;
}

/** Para onde a encomenda vai. O ERP não emite nota nem etiqueta sem isto. */
export interface ShippingAddress {
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  recipientName?: string;
  phone?: string | null;
}

/**
 * Como o pedido foi pago.
 *
 * `detail` é o motivo da recusa quando houve — é o campo que responde "por que
 * esse pedido não virou venda", e sem ele a resposta exige abrir o painel do
 * gateway.
 */
export interface PaymentDetails {
  method: string;
  brand?: string | null;
  installments?: number;
  paidAmount?: number | null;
  gateway?: string | null;
  transactionId?: string | null;
  paidAt?: string | null;
  detail?: string | null;
}

export interface Order {
  id: string;
  createdAt: string; // ISO
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode: string | null;
  status: OrderStatus;
  payment: 'card' | 'pix' | 'boleto';
  channel: 'site' | 'whatsapp' | 'erp';
  /** Código dos Correios (AA123456789BR). Vazio enquanto não despachado. */
  trackingCode?: string;
  /** Último status consultado, para não bater na API a cada abertura da tela. */
  trackingStatus?: string;
  /** PDF da etiqueta já emitida. Null = ainda não emitida. */
  labelUrl?: string | null;
  /** Id do envio no provedor — é a prova de que a etiqueta já foi paga. */
  shipmentRef?: string | null;
  /** Quem emitiu ('envia'). Decide de quem é a API de rastreio. */
  labelProvider?: string | null;
  /**
   * Quando o pagamento entrou (ISO), ou null.
   *
   * É o que decide se o pedido pode ser apagado — e não `status`, que é
   * editável no próprio painel: marcar um pedido pago como cancelado não
   * desfaz o pagamento.
   */
  paidAt?: string | null;
  /** Cobrança gerada e ainda pagável — apagar o pedido perderia esse dinheiro. */
  hasOpenCharge?: boolean;
  /** Por que foi cancelado, e por quem (loja, cliente, gateway ou ERP). */
  cancelReason?: string | null;
  canceledBy?: string | null;
  /** Notas fiscais enviadas pelo ERP no faturamento. Um pedido pode ter várias. */
  invoices?: OrderInvoice[];

  /*
   * ------------------------------------------------------------------
   * O QUE A TELA DE PEDIDOS PRECISA PARA RESPONDER "PARA ONDE VAI E COMO
   * FOI PAGO".
   *
   * Estes campos SEMPRE vieram do servidor — a API do ERP os consome desde
   * o começo. Eles só não estavam declarados aqui, então o painel recebia
   * tudo e não mostrava nada: para saber o endereço de um pedido era
   * preciso abrir o banco.
   * ------------------------------------------------------------------
   */
  customerCpf?: string;
  /** Só dígitos, sem máscara. */
  customerDocument?: string | null;
  customerDocumentType?: string | null;
  /** Observação escrita pelo comprador ("entregar após as 18h"). */
  customerNote?: string | null;
  shippingAddress?: ShippingAddress;
  paymentDetails?: PaymentDetails;
  /** "Jadlog · .Package — até 5 dias úteis": o texto que o cliente escolheu. */
  shippingService?: string;
  shippingCarrier?: string | null;
  shippingServiceCode?: string | null;
  shippingMinDays?: number;
  shippingMaxDays?: number;
  /** Dias úteis de fabricação que valiam na compra. Já somados em deliveryEta. */
  productionDays?: number;
  /** Previsão de entrega prometida ao cliente (AAAA-MM-DD), ou null. */
  deliveryEta?: string | null;
  /** Desconto repartido: cupom e meio de pagamento são lançamentos diferentes. */
  discountCoupon?: number;
  discountPayment?: number;
  updatedAt?: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  canceledAt?: string | null;
  trackingUrl?: string | null;
}

/** Uma NF-e do pedido. Os arquivos ficam fora do banco; aqui só as URLs. */
export interface OrderInvoice {
  /** Chave de acesso, 44 dígitos. */
  key: string;
  number: number;
  series: number;
  issuedAt: string | null;
  /** Texto, e não número: valor de nota fiscal não passa por ponto flutuante. */
  totalAmount: string;
  status: 'authorized' | 'canceled';
  xmlUrl: string;
  pdfUrl: string;
}

/** Um evento do rastreio dos Correios. */
export interface TrackingEvent {
  data: string;
  descricao: string;
  local: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number; // % ou R$
  active: boolean;
  minOrder?: number | null;
  expiresAt?: string | null;
  /** Quantas vezes o cupom já foi usado (somente leitura). */
  uses?: number;
}

export interface StoreSettings {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  pixDiscountPct: number;
  /** Mínimo em produtos para o desconto do Pix valer. 0 = vale sempre. */
  pixMinOrder: number;
  payments: { card: boolean; pix: boolean; boleto: boolean };
  /**
   * Loja fechada ao público.
   *
   * A vitrine vira um aviso e nenhum pedido é aceito. Nada é apagado: é uma
   * cortina na frente da loja, não uma desmontagem.
   */
  storeClosed?: boolean;
  /** O que o visitante lê quando está fechada. Vazio usa um texto padrão. */
  closedMessage?: string;
  /** Produto novo do ERP nasce retido para conferência de agrupamento. */
  holdNewProducts?: boolean;
  /** Venda sob encomenda: peça com prazo de fabricação vende sem saldo. */
  madeToOrder?: boolean;
}

// ---- Abandoned carts ----
export type AbandonedStatus = 'open' | 'recovered' | 'discarded';

export interface AbandonedCart {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  abandonedAt: string; // ISO
  status: AbandonedStatus;
  remindersSent: number;
}

export interface RecoveryConfig {
  enabled: boolean;
  delayMinutes: number; // wait before sending the first reminder
  message: string; // template, supports {nome} {valor} {cupom}
  couponCode: string; // coupon offered to recover
}

// ---- Shipping / delivery ----
export interface CepRange {
  id: string;
  from: string; // 8-digit cep start
  to: string;   // 8-digit cep end
  price: number;
  free?: boolean; // free shipping for this range
  label?: string;
}

export interface ShippingConfig {
  defaultPrice: number;       // fallback flat rate
  perState: Record<string, number>; // UF -> price (overrides default)
  cepRanges: CepRange[];      // highest priority
  freeShipping: {
    enabled: boolean;
    minOrder: number;         // free above this cart value
    states: string[];         // UFs with always-free shipping
  };
  /**
   * Quem entrega quando o frete sai da tabela acima, e não de uma cotação.
   *
   * Vai no pedido como `shippingCarrier`, que é por onde o ERP acha a
   * transportadora no cadastro dele. Vazio é legítimo: com Correios ou Melhor
   * Envio ligados, a transportadora vem da cotação e este campo é ignorado.
   */
  defaultCarrier?: string;
}

// ---- Integrations ----
export type IntegrationId =
  | 'uno'
  | 'erp'
  | 'zapi'
  | 'evolution'
  | 'chatwoot'
  | 'chatvolt'
  // payment gateways
  | 'mercadopago'
  | 'pagseguro'
  | 'stripe'
  | 'pagarme'
  // logistics / shipping
  | 'correios'
  | 'melhorenvio'
  | 'frenet'
  | 'envia';

export interface IntegrationConfig {
  id: IntegrationId;
  enabled: boolean;
  /**
   * Campos de configuração. Os que são segredo (token, apiKey, secretKey…)
   * voltam SEMPRE vazios do servidor: a credencial fica cifrada no banco e
   * nunca trafega para o navegador. Enviar '' num campo secreto significa
   * "manter o valor atual".
   */
  fields: Record<string, string>;
  /** Nomes dos campos já preenchidos no servidor — inclusive os secretos. */
  configured?: string[];
  lastStatus?: 'unknown' | 'connected' | 'error';
  lastCheckedAt?: string | null;
}

// ---- Public API (for external tools to consume this store) ----
export interface ApiKey {
  id: string;
  name: string;
  /** Apenas o prefixo mascarado; o token completo só aparece na criação. */
  token: string;
  createdAt: string;
  lastUsedAt?: string | null;
  revoked?: boolean;
}

export interface Webhook {
  id: string;
  url: string;
  event: string; // e.g. 'order.created', 'order.status_changed'
  active: boolean;
}

/**
 * Uma pessoa com acesso ao painel.
 *
 * Não há senha aqui, nem mascarada: a senha não sai do servidor de forma
 * alguma. `isYou` também vem de lá, porque só o servidor sabe de qual sessão a
 * requisição veio.
 */
export interface PanelUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  isYou: boolean;
}

/**
 * Uma categoria como o ERP a enviou, com o estado da amarração.
 *
 * `category` nulo significa pendente: o ERP mandou, ninguém decidiu onde ela
 * entra na loja, e produto que chegar com este código fica fora da vitrine.
 */
export interface ErpCategory {
  code: string;
  name: string;
  parentCode: string | null;
  active: boolean;
  category: string | null;
  subcategory: string | null;
  linked: boolean;
}

/** Um produto que está fora da vitrine por não ter categoria. */
export interface ProdutoParado {
  id: string;
  sku: string;
  name: string;
  active: boolean;
  updatedAt: string | null;
}

/**
 * Por que um grupo de produtos está parado — e, por consequência, onde a
 * pessoa resolve aquilo:
 *
 *   amarrado    o código já está amarrado e mesmo assim sobraram produtos
 *               fora; um clique reaplica a categoria.
 *   pendente    o ERP mandou a categoria, falta amarrar na lista abaixo.
 *   orfao       o código nunca chegou como categoria; registre-o primeiro.
 *   sem_codigo  veio sem código, ou nasceu no painel; resolve em Produtos.
 */
export type MotivoDeParada = 'amarrado' | 'pendente' | 'orfao' | 'sem_codigo';

export interface GrupoParado {
  code: string;
  name: string;
  motivo: MotivoDeParada;
  total: number;
  /** Amostra: a lista é cortada por grupo, e `total` é o número de verdade. */
  produtos: ProdutoParado[];
}

export interface ProdutosParados {
  total: number;
  grupos: GrupoParado[];
}

/** Um grupo de variações, como o painel o edita. */
export interface ProductGroupAdmin {
  id: string;
  /** Código do grupo (GRP-...). Diagnóstico apenas — não é SKU e não compra. */
  code: string;
  name: string;
  description: string;
  longDescription: string;
  image: string;
  category: string;
  subcategory: string | null;
  categoryLabel: string;
  tag: string | null;
  highlight: boolean;
  active: boolean;
  position: number;
  axes: { name: string; position: number; options: { value: string; position: number }[] }[];
  variants: { productId: string; position: number; values: Record<string, string> }[];
}

export interface AdminState {
  /** Taxonomia de categorias, para os seletores do painel. */
  menu: MenuCategory[];
  /** Banners da home, inclusive os desligados. Ausente em servidor antigo. */
  banners?: Banners;
  products: Product[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  settings: StoreSettings;
  integrations: Record<IntegrationId, IntegrationConfig>;
  abandonedCarts: AbandonedCart[];
  recovery: RecoveryConfig;
  apiKeys: ApiKey[];
  webhooks: Webhook[];
  shipping: ShippingConfig;
  users: PanelUser[];
  erpCategories: ErpCategory[];
  /**
   * TODAS as categorias, sem agrupar — inclusive as que já estão dentro de uma
   * categoria geral, que por definição não aparecem no `menu` do topo.
   *
   * É desta lista que a tela de vitrine vive: ela precisa mostrar e mexer
   * também no que está agrupado, senão a única forma de desagrupar seria
   * mexendo no banco.
   */
  allCategories?: {
    id: string;
    name: string;
    image: string;
    blurb: string;
    home: boolean;
    position: number;
    manual: boolean;
    groupId: string | null;
    featured: boolean;
    /** Ausente em servidor de versão anterior. */
    subcategories?: { id: string; name: string }[];
  }[];
  /**
   * Ids de produtos presos em algum pedido que ainda vale.
   *
   * Decide se "excluir" apaga de verdade ou só tira da vitrine. Pedido
   * CANCELADO não entra: o nome era `productsWithOrders` e contava qualquer
   * pedido, o que tornava a trava intransponível — cancelar os pedidos não
   * liberava nada e o produto ficava na lista para sempre.
   */
  productsWithActiveOrders: string[];
  /** Produtos sem categoria — invisíveis na vitrine até a amarração. */
  productsWithoutCategory: number;
  /** Grupos de variação, com eixos, opções e variações. */
  productGroups: ProductGroupAdmin[];
  /** Produtos criados pelo ERP e retidos até a conferência de agrupamento. */
  productsPendingGroup: number;
}
