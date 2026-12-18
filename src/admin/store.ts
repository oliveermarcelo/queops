/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Camada de dados do painel.
 *
 * Este arquivo já era o "ponto de encaixe" previsto para um backend: antes ele
 * lia e gravava tudo no localStorage do navegador — cada visitante via a sua
 * própria loja. Agora cada função é uma chamada à API, e as telas continuam
 * exatamente iguais.
 */

import { api } from '../api/client';
import { Banners, MenuCategory, Product } from '../types';
import {
  AdminState, OrderStatus, Coupon, StoreSettings, IntegrationConfig,
  IntegrationId, AbandonedStatus, RecoveryConfig, ShippingConfig, TrackingEvent, Webhook,
  PanelUser, ErpCategory, ProdutosParados, ProductGroupAdmin,
} from './types';

/** Estado completo do painel numa requisição só. */
export function loadState(): Promise<AdminState> {
  return api.get<AdminState>('/admin/state');
}

// ------------------------------------------------------------- produtos ----

/**
 * `editedFields` diz ao servidor em quais campos a pessoa mexeu na tela.
 *
 * O produto vai inteiro no corpo, mas ele vem de uma lista carregada quando o
 * painel abriu. Sem esta lista, o servidor gravava de volta nome, estoque e
 * preço como estavam horas atrás — por cima do que o ERP tinha atualizado — e
 * ainda travava esses campos. Produto novo não precisa: não há o que preservar.
 */
export function upsertProduct(
  product: Product, editedFields?: string[],
): Promise<{ product: Product }> {
  return api.post<{ product: Product }>(
    '/admin/products',
    editedFields === undefined ? product : { ...product, editedFields },
  );
}

/** Solta travas de um produto. Sem `fields`, todas. Devolve as que restaram. */
export function liberarTravasDoProduto(
  id: string, fields: string[] | null,
): Promise<{ lockedFields: string[] }> {
  const filtro = fields === null ? '' : `?fields=${encodeURIComponent(fields.join(','))}`;
  return api.del(`/admin/products/${encodeURIComponent(id)}/locks${filtro}`);
}

/**
 * Solta travas em massa: dos produtos em `ids`, ou do catálogo inteiro quando
 * `ids` é nulo. Sem `fields`, todas as travas. Devolve a lista já atualizada.
 */
export function liberarTravasEmMassa(
  ids: string[] | null, fields: string[] | null,
): Promise<{ released: number; products: Product[] }> {
  return api.post('/admin/products/locks/liberar', {
    ...(ids === null ? { all: true } : { ids }),
    ...(fields === null ? {} : { fields }),
  });
}

/**
 * Trava campos à mão ("o painel manda"), sem editar valor. Sempre em produtos
 * escolhidos — não existe travar o catálogo inteiro. Devolve a lista atualizada.
 */
export function travarCamposEmMassa(
  ids: string[], fields: string[],
): Promise<{ locked: number; products: Product[] }> {
  return api.post('/admin/products/locks/travar', { ids, fields });
}

/**
 * Sem `definitivo`, tira o produto da vitrine (exclusão suave) e o mantém no
 * painel. Com `definitivo`, apaga a linha — o servidor recusa com 409 se o
 * produto já foi vendido, porque o pedido de quem comprou ficaria sem o item.
 */
export function deleteProduct(id: string, definitivo = false): Promise<void> {
  const rota = `/admin/products/${encodeURIComponent(id)}`;
  return api.del(definitivo ? `${rota}?definitivo=1` : rota);
}

/**
 * Envia uma imagem e recebe a URL dela.
 *
 * A foto sobe uma vez, aqui, e o produto guarda só a URL. Antes ela viajava
 * embutida no corpo do produto como data URL e era cortada pelo tamanho da
 * coluna — salvava com 200 e não aparecia.
 */
export function uploadImagem(dataUrl: string): Promise<{ url: string; bytes: number }> {
  return api.post<{ url: string; bytes: number }>('/admin/midia', { dataUrl });
}

// -------------------------------------------------------------- pedidos ----

/**
 * Muda o status. Ao cancelar, `cancelReason` diz POR QUÊ.
 *
 * O motivo não é enfeite: no ERP, "cliente desistiu" e "pagamento recusado"
 * viram lançamentos diferentes, e a partir de `status = "canceled"` sozinho não
 * há como saber qual dos dois aconteceu.
 */
export function setOrderStatus(
  id: string,
  status: OrderStatus,
  cancelReason = '',
): Promise<void> {
  return api.patch(`/admin/orders/${encodeURIComponent(id)}`, { status, cancelReason });
}

/**
 * Apaga o pedido e os itens dele, de vez.
 *
 * O servidor recusa com 409 se o pedido foi pago ou se tem cobrança em aberto:
 * a linha de um pedido pago é o único registro de dinheiro que entrou, e um Pix
 * ainda pagável cairia depois sem pedido a que se referir.
 */
export function deleteOrder(id: string): Promise<void> {
  return api.del(`/admin/orders/${encodeURIComponent(id)}`);
}

/** Grava o código de rastreio. String vazia limpa o que estava lá. */
export function setOrderTracking(id: string, trackingCode: string): Promise<void> {
  return api.put(`/admin/orders/${encodeURIComponent(id)}/tracking`, { trackingCode });
}

/** Consulta os Correios. `erro` vem preenchido quando não deu para rastrear. */
export function fetchOrderTracking(
  id: string,
): Promise<{ trackingCode: string; eventos: TrackingEvent[]; erro: string }> {
  return api.get(`/admin/orders/${encodeURIComponent(id)}/tracking`);
}

// --------------------------------------------------------------- cupons ----

export function upsertCoupon(coupon: Coupon): Promise<void> {
  return api.post('/admin/coupons', coupon);
}

export function deleteCoupon(id: string): Promise<void> {
  return api.del(`/admin/coupons/${encodeURIComponent(id)}`);
}

// -------------------------------------------------------- configurações ----

export function updateSettings(patch: Partial<StoreSettings>): Promise<void> {
  return api.put('/admin/settings', patch);
}

export function updateShipping(patch: Partial<ShippingConfig>): Promise<void> {
  return api.put('/admin/shipping', patch);
}

export function updateRecovery(patch: Partial<RecoveryConfig>): Promise<void> {
  return api.put('/admin/recovery', patch);
}

// ---------------------------------------------------------- integrações ----

export function updateIntegration(
  id: IntegrationId,
  patch: Partial<IntegrationConfig>,
): Promise<{ integration: IntegrationConfig }> {
  return api.put<{ integration: IntegrationConfig }>(`/admin/integrations/${id}`, patch);
}

/**
 * Testa a conexão do provedor. O handshake roda no servidor, com a credencial
 * cifrada — o navegador nunca vê o token e não esbarra em CORS.
 */
export function testIntegration(id: IntegrationId): Promise<{ ok: boolean; message: string }> {
  return api.post<{ ok: boolean; message: string }>(`/admin/integrations/${id}/test`);
}

/** Envia uma mensagem de teste pelo provedor de WhatsApp ativo. */
export function sendWhatsAppTest(phone: string): Promise<{ ok: boolean; message: string }> {
  return api.post<{ ok: boolean; message: string }>('/admin/whatsapp/test', { phone });
}

// ------------------------------------------------ carrinhos abandonados ----

export function setCartStatus(id: string, status: AbandonedStatus): Promise<void> {
  return api.patch(`/admin/carts/${encodeURIComponent(id)}`, { status });
}

/** Dispara a mensagem de recuperação pelo WhatsApp configurado. */
export function sendCartReminder(id: string): Promise<{ ok: boolean; message: string }> {
  return api.post<{ ok: boolean; message: string }>(`/admin/carts/${encodeURIComponent(id)}/remind`);
}

// ----------------------------------------------------- API e webhooks -----

export function createApiKey(name: string): Promise<{ id: string; name: string; token: string }> {
  return api.post<{ id: string; name: string; token: string }>('/admin/api-keys', { name });
}

export function revokeApiKey(id: string): Promise<void> {
  return api.patch(`/admin/api-keys/${encodeURIComponent(id)}`, { revoked: true });
}

export function deleteApiKey(id: string): Promise<void> {
  return api.del(`/admin/api-keys/${encodeURIComponent(id)}`);
}

export function addWebhook(webhook: Omit<Webhook, 'id'>): Promise<void> {
  return api.post('/admin/webhooks', webhook);
}

export function removeWebhook(id: string): Promise<void> {
  return api.del(`/admin/webhooks/${encodeURIComponent(id)}`);
}

// ------------------------------------------------ usuários do painel -----

/**
 * As rotas de usuário devolvem a lista inteira já atualizada.
 *
 * É de propósito: nesta tela um clique muda o que os outros cliques podem
 * fazer (desativar o penúltimo usuário faz o último deixar de ser desativável).
 * Devolver a lista de volta mantém a tela e o servidor com a mesma verdade,
 * sem uma segunda ida ao servidor entre um clique e o próximo.
 */
export function createPanelUser(input: {
  name: string; email: string; password: string;
}): Promise<{ id: string; users: PanelUser[] }> {
  return api.post<{ id: string; users: PanelUser[] }>('/admin/users', input);
}

export function updatePanelUser(
  id: string,
  patch: { name?: string; email?: string; active?: boolean; password?: string },
): Promise<{ users: PanelUser[] }> {
  return api.patch<{ users: PanelUser[] }>(`/admin/users/${encodeURIComponent(id)}`, patch);
}

// ---------------------------------------------- categorias do ERP -----

/**
 * Amarra um código do ERP a uma categoria da loja. `category: null` desamarra.
 *
 * Devolve a lista inteira já atualizada, pelo mesmo motivo das rotas de
 * usuário: nesta tela uma amarração muda a contagem de pendentes e pode tirar
 * produtos do limbo, e o número na tela precisa acompanhar sem uma segunda
 * viagem ao servidor.
 */
export function linkErpCategory(
  code: string,
  category: string | null,
  subcategory: string | null,
): Promise<{ erpCategories: ErpCategory[]; productsWithoutCategory: number; released: number }> {
  return api.put(`/admin/erp-categories/${encodeURIComponent(code)}`, { category, subcategory });
}

/**
 * Move vários produtos para uma categoria de uma vez.
 *
 * NÃO trava a categoria contra o ERP, ao contrário do que o salvamento
 * produto a produto faz. É decisão do dono da loja, e ela tem lógica: a
 * arrumação em massa é um desempate provisório, feito porque o cadastro do
 * outro lado ainda não resolveu. No dia em que o ERP mandar o código certo,
 * ele deve valer.
 */
export function moverProdutosParaCategoria(
  ids: string[],
  category: string,
  subcategory: string | null,
): Promise<{ updated: number; ignored: number; products: Product[] }> {
  return api.post('/admin/products/categoria', { ids, category, subcategory });
}

/**
 * Quais produtos estão fora da vitrine, e por quê.
 *
 * Carregado sob demanda, quando a pessoa pede para ver — e não junto do estado
 * do painel. A contagem é um número e cabe no estado; a lista pode ter
 * milhares de linhas no dia de uma carga errada do ERP, e ninguém deveria
 * pagar por isso ao abrir o painel para outra coisa.
 */
export function fetchProdutosParados(): Promise<ProdutosParados> {
  return api.get('/admin/erp-categories/parados');
}

/**
 * Aplica agora a categoria de um código que JÁ está amarrado.
 *
 * Existe porque amarrar é um evento: produto que ficou sem categoria depois da
 * amarração não é alcançado por ela, e o único contorno seria desamarrar e
 * amarrar de novo — tirando da vitrine, no intervalo, todos os outros produtos
 * daquele código.
 */
export function reaplicarCodigoDoErp(
  code: string,
): Promise<{ erpCategories: ErpCategory[]; productsWithoutCategory: number; released: number }> {
  return api.post(`/admin/erp-categories/${encodeURIComponent(code)}/reaplicar`, {});
}

/**
 * Registra um código que veio em produto e nunca veio como categoria.
 *
 * O nome nasce sendo o próprio código: é um lugar para amarrar, não um
 * cadastro. Quando o ERP mandar a categoria de verdade, a carga corrige o nome
 * e mantém a amarração.
 */
export function registrarCodigoDoErp(
  code: string,
  name: string,
): Promise<{
  code: string; waiting: number;
  erpCategories: ErpCategory[]; productsWithoutCategory: number;
}> {
  return api.post('/admin/erp-categories', { code, name });
}

/**
 * Fotos que o catálogo usa e o servidor não tem mais.
 *
 * O banco guarda a URL; o arquivo pode ter sumido do disco. Quando isso
 * acontece a loja mostra um quadrado cinza e nada explica o motivo.
 */
export function fotosAusentes(): Promise<{
  referenciadas: number;
  ausentes: number;
  exemplos: string[];
  pasta: string;
  /** A pasta sobrevive a uma publicação? Decide o que o aviso manda fazer. */
  duravel: boolean;
}> {
  return api.get('/admin/midia/ausentes');
}

/**
 * Cria na loja a categoria que falta para um código do ERP, e amarra.
 *
 * Para quando o ERP ganha uma categoria nova: o seletor só oferece o que a
 * loja já tem, e as outras saídas eram misturar prateleira ou espelhar a
 * árvore inteira.
 */
export function criarDestinoDoCodigo(code: string): Promise<{
  category: string;
  subcategory: string | null;
  dentroDe: string;
  released: number;
  menu: MenuCategory[];
  erpCategories: ErpCategory[];
  productsWithoutCategory: number;
}> {
  return api.post(`/admin/erp-categories/${encodeURIComponent(code)}/criar-destino`);
}

/**
 * Desfaz a criação acima: desamarra e apaga a prateleira, se estiver vazia.
 */
export function desfazerDestinoDoCodigo(code: string): Promise<{
  apagou: string;
  menu: MenuCategory[];
  erpCategories: ErpCategory[];
  productsWithoutCategory: number;
}> {
  return api.post(`/admin/erp-categories/${encodeURIComponent(code)}/desfazer-destino`);
}

/**
 * Refaz a árvore de categorias da loja como cópia da do ERP.
 *
 * Destrutivo: apaga as categorias atuais. Pede `confirmar` explícito porque um
 * clique a mais não pode ser o que esvazia a vitrine.
 */
export function espelharCategoriasDoErp(): Promise<{
  categorias: number; subcategorias: number; amarrados: number;
  orfaos: number; apagadas: number; warnings: string[];
}> {
  return api.post('/admin/erp-categories/espelhar', { confirmar: true });
}

/**
 * Foto, frase e destaque na home de uma categoria.
 *
 * Só o que é da LOJA: nome e hierarquia continuam vindo do ERP, para o nome não
 * deixar de bater com o do outro lado na hora de amarrar.
 */
export function updateCategoryShowcase(
  id: string,
  patch: {
    image?: string; blurb?: string; home?: boolean; position?: number;
    /** Nome da categoria na loja. O id (o endereço) não muda. */
    name?: string;
    /** Categoria geral em que esta fica. String vazia desagrupa. */
    groupId?: string;
  },
): Promise<{ categories: { id: string; image: string; blurb: string; home: boolean }[] }> {
  return api.patch(`/admin/categories/${encodeURIComponent(id)}`, patch);
}

/**
 * Cria uma categoria geral, à mão.
 *
 * O ERP manda "Pirâmides de Cristal", "de Madeira" e "de Impressão 3D" soltas,
 * no mesmo nível — não existe uma "Pirâmides" para o cliente clicar, e não vai
 * existir enquanto o ERP não mandar a hierarquia. Esta é a da loja.
 */
export function createCategory(name: string): Promise<{ id: string; name: string }> {
  return api.post<{ id: string; name: string }>('/admin/categories', { name });
}

/** Apaga uma categoria geral criada aqui. O servidor recusa as vindas do ERP. */
export function deleteCategory(id: string): Promise<void> {
  return api.del(`/admin/categories/${encodeURIComponent(id)}`);
}

/**
 * Apaga uma subcategoria VAZIA. O servidor recusa (409, com a explicação) se
 * ela tiver produto, grupo de variações ou código do ERP amarrado.
 */
export function renameSubcategory(category: string, sub: string, name: string): Promise<void> {
  return api.patch(
    `/admin/categories/${encodeURIComponent(category)}/subcategories/${encodeURIComponent(sub)}`,
    { name },
  );
}

export function deleteSubcategory(category: string, sub: string): Promise<void> {
  return api.del(
    `/admin/categories/${encodeURIComponent(category)}/subcategories/${encodeURIComponent(sub)}`,
  );
}

/**
 * Grava os banners da home — o conjunto inteiro, na ordem em que estão.
 * Devolve o que ficou gravado, já com os ajustes do servidor.
 */
export function saveBanners(banners: Banners): Promise<{ banners: Banners }> {
  return api.put('/admin/banners', banners);
}

/** Trocar a própria senha exige a atual — a sessão aberta não basta. */
export function changeOwnPassword(currentPassword: string, newPassword: string): Promise<void> {
  return api.put('/admin/me/password', { currentPassword, newPassword });
}

// ------------------------------------------------- variações (grupos) -----

/**
 * Grava o grupo INTEIRO — conteúdo, eixos, opções e variações.
 *
 * Uma chamada só, e não uma por pedacinho. Eixo, opção e variação são
 * interdependentes: uma opção que some precisa levar junto as variações que a
 * usavam. Salvando em pedaços, cada passo intermediário seria um grupo
 * inválido no banco, e bastaria fechar a aba no meio para a vitrine ficar com
 * um seletor quebrado.
 */
export function saveProductGroup(
  id: string,
  grupo: Record<string, unknown>,
): Promise<EstadoDeVariacoes & { id: string }> {
  return id === ''
    ? api.post('/admin/product-groups', grupo)
    : api.put(`/admin/product-groups/${encodeURIComponent(id)}`, grupo);
}

/** Desfaz o agrupamento. Os produtos voltam a ser cards soltos; nada é apagado. */
export function deleteProductGroup(id: string): Promise<EstadoDeVariacoes & { released: number }> {
  return api.del(`/admin/product-groups/${encodeURIComponent(id)}`);
}

/** Tira produtos da fila de conferência e publica cada um solto na vitrine. */
export function publishProducts(ids: string[]): Promise<EstadoDeVariacoes & { released: number }> {
  return api.post('/admin/products/publicar', { ids });
}

/** O que toda gravação de variação devolve, para a tela não precisar recarregar. */
export interface EstadoDeVariacoes {
  productGroups: ProductGroupAdmin[];
  products: Product[];
  productsPendingGroup: number;
}

// -------------------------------------------------------- etiquetas ------

/**
 * Emite a etiqueta do pedido na Envia.
 *
 * GASTA DINHEIRO: a Envia debita o frete do saldo da conta. O servidor recusa
 * a segunda emissão para o mesmo pedido, e é bom que recuse — etiqueta
 * duplicada é frete pago duas vezes, e a segunda não volta sozinha.
 */
export function gerarEtiqueta(orderId: string): Promise<{
  labelUrl: string; trackingCode: string; trackingUrl: string;
  shipmentRef: string; price: number;
}> {
  return api.post(`/admin/orders/${encodeURIComponent(orderId)}/etiqueta`, {});
}

/** Cancela o envio emitido. O estorno segue as regras da Envia. */
export function cancelarEtiqueta(orderId: string): Promise<{ ok: boolean }> {
  return api.del(`/admin/orders/${encodeURIComponent(orderId)}/etiqueta`);
}
