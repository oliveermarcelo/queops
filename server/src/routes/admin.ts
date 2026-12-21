/**
 * Painel administrativo. Exceto o login, toda rota daqui exige sessão de
 * administrador — `requireAdmin()` interrompe com 401 caso contrário.
 */

import { randomBytes } from 'node:crypto';

import { Router } from 'express';

import {
  adminLogin, adminLogout, assertLoginAllowed, currentAdmin, hashApiToken, hashPassword,
  recordLoginAttempt, requireAdmin, verifyPassword,
} from '../auth.ts';
import { config } from '../config.ts';
import { encryptPayload } from '../crypto.ts';
import { placeholders, q, type Row } from '../db.ts';
import { fail } from '../errors.ts';
import {
  amarrarCategoria, apagarCategoria, apagarSubcategoria, criarDestinoDoCodigo,
  desfazerDestinoDoCodigo, renomearCategoria, renomearSubcategoria,
  detalheDeProdutosSemCategoria, erpCategoriaParaApi, espelharArvoreDoErp,
  produtosSemCategoria, reaplicarCodigo, registrarCodigoOrfao,
} from '../erp-categorias.ts';
import {
  CAMPOS_TRAVAVEIS, colunaDoCampo, destravarCampos, destravarEmMassa, DIMENSAO_MAX_CM, travarCamposEditados, travarEmMassa,
} from '../erp-produtos.ts';
import { diasDeFabricacao } from '../fabricacao.ts';
import {
  body, bodyBool, bodyFloat, bodyInt, bodyStr, brl, digits, iso, jsonOk, queryStr,
} from '../http.ts';
import { getBanners, salvarBanners } from '../banners.ts';
import { conferirMidia, guardarImagem } from '../midia.ts';
import {
  apagarGrupo, carregarGrupos, gravarGrupo, type GrupoPedido,
} from '../variacoes.ts';
import { fireWebhooks, isInternalHost, providerSendWhatsapp, providerTest } from '../providers.ts';
import {
  configGet, configMerge, configSet, DEFAULT_RECOVERY, DEFAULT_SETTINGS, DEFAULT_SHIPPING,
  fetchIntegrations, fetchOrders, fetchProducts, galeriasDe, getRecovery, getSettings, getShipping,
  integrationSecrets, integrationToApi, INTEGRATION_IDS, INTEGRATION_SECRET_FIELDS,
  montarMenu, productRowToApi, transicaoDeStatus,
} from '../store.ts';
import {
  emailValido, motivoParaNaoDesativar, nomeValido, normalizarEmail, problemaNaSenha,
} from '../usuarios.ts';
import { h } from './helpers.ts';

export const adminRoutes = Router();

const STATUS_PEDIDO = ['pending', 'paid', 'shipped', 'delivered', 'canceled'];

const rid = (prefix: string, bytes: number) => prefix + randomBytes(bytes).toString('hex');

// POST /api/admin/login
adminRoutes.post('/login', h(async (req, res) => {
  const b = body(req);
  const user = await adminLogin(req, bodyStr(b, 'email', '', 190), typeof b.password === 'string' ? b.password : '');
  if (user === null) fail('E-mail ou senha inválidos.', 401, 'invalid_credentials');
  jsonOk(res, { admin: { name: user.name, email: user.email } });
}));

// POST /api/admin/logout
adminRoutes.post('/logout', h(async (req, res) => {
  await adminLogout(req);
  jsonOk(res, { ok: true });
}));

// GET /api/admin/me
adminRoutes.get('/me', h(async (req, res) => {
  const a = await currentAdmin(req);
  jsonOk(res, { admin: a ? { name: a.name, email: a.email } : null });
}));

// GET /api/admin/state — estado completo do painel numa requisição
adminRoutes.get('/state', h(async (req, res) => {
  const eu = await requireAdmin(req);

  const customers = (
    await q.all(
      `SELECT c.id, c.name, c.email, c.phone, c.created_at,
              COUNT(o.id) AS orders_count,
              COALESCE(SUM(CASE WHEN o.status <> 'canceled' THEN o.total ELSE 0 END), 0) AS total_spent
         FROM customers c
         LEFT JOIN orders o ON o.customer_id = c.id
        GROUP BY c.id, c.name, c.email, c.phone, c.created_at
        ORDER BY total_spent DESC`,
    )
  ).map((c) => ({
    id: String(c.id),
    name: c.name,
    email: c.email,
    phone: c.phone,
    ordersCount: Number(c.orders_count) || 0,
    totalSpent: Number(c.total_spent) || 0,
    createdAt: iso(c.created_at),
  }));

  const carts = await q.all('SELECT * FROM abandoned_carts ORDER BY abandoned_at DESC LIMIT 200');
  const cartItems = new Map<string, unknown[]>();
  if (carts.length) {
    const ids = carts.map((c) => c.id);
    for (const i of await q.all(
      `SELECT * FROM abandoned_cart_items WHERE cart_id IN (${placeholders(ids.length)})`,
      ids,
    )) {
      const key = String(i.cart_id);
      const item = {
        productId: i.product_id,
        name: i.name,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unit_price) || 0,
      };
      const list = cartItems.get(key);
      if (list) list.push(item);
      else cartItems.set(key, [item]);
    }
  }

  const subs = new Map<string, { id: string; name: string }[]>();
  for (const sub of await q.all('SELECT * FROM subcategories ORDER BY position ASC, name ASC')) {
    const key = String(sub.parent_id);
    const entry = { id: String(sub.id), name: String(sub.name) };
    const list = subs.get(key);
    if (list) list.push(entry);
    else subs.set(key, [entry]);
  }

  jsonOk(res, {
    /*
     * A mesma árvore que a vitrine vê — inclusive o agrupamento.
     *
     * O painel precisa ver o menu como o cliente vê, senão a tela de vitrine
     * ofereceria destaque na home para uma categoria que já está pendurada
     * dentro de outra e nem aparece no topo.
     */
    menu: montarMenu(await q.all('SELECT * FROM categories ORDER BY position ASC, name ASC'), subs),
    /*
     * A lista CRUA, sem agrupar: é ela que a tela de agrupamento precisa, para
     * poder mostrar e mexer também nas categorias que já estão dentro de um
     * grupo — o menu, por definição, não as traz no topo.
     */
    allCategories: (await q.all('SELECT * FROM categories ORDER BY position ASC, name ASC'))
      .map((c) => ({
        id: String(c.id),
        name: String(c.name),
        image: String(c.image ?? ''),
        blurb: String(c.blurb ?? ''),
        home: Boolean(c.home),
        position: Number(c.position) || 0,
        manual: Boolean(c.manual),
        groupId: c.group_id === null || c.group_id === undefined ? null : String(c.group_id),
        featured: Boolean(c.featured),
        // As subcategorias de CADA categoria, inclusive das que estão dentro de
        // uma categoria geral: o `menu` agrupa, e a tela que apaga subcategoria
        // vazia precisa enxergar todas.
        subcategories: subs.get(String(c.id)) ?? [],
      })),
    banners: await getBanners(),
    // O painel vê tudo: inativo e sem categoria também — é ele quem resolve.
    products: await fetchProducts({ onlyActive: false }),
    /*
     * Quais produtos estão presos em pedido que ainda vale.
     *
     * O painel usa isso para saber, ANTES de perguntar, se o botão de excluir
     * vai apagar de verdade ou só tirar da vitrine. Sem esse dado a tela teria
     * que prometer uma coisa e fazer outra — foi o que aconteceu: o botão
     * dizia "Excluir", o produto continuava na lista, e a conclusão de quem
     * clicou foi que a exclusão não funcionava.
     *
     * Pedido CANCELADO não prende. Antes prendia, e a trava era intransponível
     * na prática: cancelar os pedidos não liberava nada, então um produto de
     * teste vendido uma vez ficava para sempre na lista. A justificativa que a
     * tela dava ("o pedido ficaria sem o item") também não se sustenta —
     * `order_items` guarda cópia própria do nome, da quantidade e do preço, e
     * não tem chave estrangeira para `products`. O histórico continua legível
     * com o produto apagado. O que se perde é o produto nos relatórios, e isso
     * só importa enquanto o pedido vale.
     */
    productsWithActiveOrders: (await q.all(
      `SELECT DISTINCT i.product_id
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE o.status <> 'canceled'`,
    )).map((r) => String(r.product_id)),
    orders: await fetchOrders(),
    customers,
    coupons: (await q.all('SELECT * FROM coupons ORDER BY created_at DESC')).map((c) => ({
      id: c.id,
      code: c.code,
      type: c.type,
      value: Number(c.value) || 0,
      active: Boolean(c.active),
      minOrder: c.min_order === null ? null : Number(c.min_order),
      expiresAt: c.expires_at === null ? null : String(c.expires_at).slice(0, 10),
      uses: Number(c.uses) || 0,
      maxUses: c.max_uses === null ? null : Number(c.max_uses),
    })),
    settings: await getSettings(),
    shipping: await getShipping(),
    recovery: await getRecovery(),
    integrations: await fetchIntegrations(),
    abandonedCarts: carts.map((c) => ({
      id: c.id,
      customerName: c.customer_name,
      customerEmail: c.customer_email,
      customerPhone: c.customer_phone,
      items: cartItems.get(String(c.id)) ?? [],
      total: Number(c.total) || 0,
      abandonedAt: iso(c.abandoned_at),
      status: c.status,
      remindersSent: Number(c.reminders_sent) || 0,
    })),
    apiKeys: (await q.all('SELECT * FROM api_keys ORDER BY created_at DESC')).map((k) => ({
      id: k.id,
      name: k.name,
      // Só o prefixo volta: o token completo aparece uma única vez, na criação.
      token: String(k.token_prefix) + '••••••••••••',
      createdAt: iso(k.created_at),
      lastUsedAt: iso(k.last_used_at),
      revoked: Boolean(k.revoked),
    })),
    webhooks: (await q.all('SELECT * FROM webhooks ORDER BY created_at DESC')).map((w) => ({
      id: w.id,
      url: w.url,
      event: w.event,
      active: Boolean(w.active),
    })),
    users: await listaDeUsuarios(eu.id),
    // Categorias que o ERP mandou, com o estado da amarração.
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
    /*
     * Os grupos de variação, com eixos, opções e variações.
     *
     * Vão no estado porque a tela de Produtos também precisa deles: sem saber
     * quem está agrupado, o painel mostraria "Pirâmide 15cm" como produto
     * solto na mesma lista em que a lojista acabou de agrupá-la.
     */
    productGroups: await carregarGrupos(),
    /** Produtos criados pelo ERP e retidos até a conferência de agrupamento. */
    productsPendingGroup: await produtosRetidos(),
  });
}));

/**
 * PUT /api/admin/erp-categories/:code — amarra um código do ERP.
 *
 * É aqui que a decisão "amarração manual" acontece de verdade. `category:
 * null` desamarra: o código volta a ser pendente, e produto que chegar com ele
 * volta a ficar fora da vitrine.
 */
adminRoutes.put('/erp-categories/:code', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const categoria = b.category === null || b.category === undefined
    ? null
    : bodyStr(b, 'category', '', 100);
  const sub = b.subcategory === null || b.subcategory === undefined
    ? null
    : bodyStr(b, 'subcategory', '', 100);

  const { erro, liberados } = await amarrarCategoria(String(req.params.code ?? ''), categoria, sub);
  if (erro !== '') fail(erro, 422, 'invalid_link');

  jsonOk(res, {
    ok: true,
    // Quantos produtos entraram na vitrine por causa deste clique. A tela
    // mostra o número: é o resultado concreto de uma ação que, sem ele,
    // pareceria não ter feito nada.
    released: liberados,
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
  });
}));

// ------------------------------------------------------- variações ----

/**
 * PUT /api/admin/product-groups/:id — grava o grupo INTEIRO.
 *
 * Uma rota só para conteúdo, eixos, opções e variações, e não uma por
 * pedacinho. As três coisas são interdependentes: uma opção que some precisa
 * levar junto as variações que a usavam, e uma variação só é válida contra os
 * eixos que existem naquele momento. Salvando em pedaços, cada passo
 * intermediário seria um grupo inválido no banco — e bastaria fechar a aba no
 * meio para a vitrine ficar com um seletor quebrado.
 */
adminRoutes.put('/product-groups/:id', h(async (req, res) => {
  await requireAdmin(req);
  const r = await gravarGrupo(String(req.params.id ?? ''), grupoDoCorpo(body(req)));
  if (r.erro !== '') fail(r.erro, 422, 'invalid_group');
  jsonOk(res, { ok: true, id: r.id, ...(await estadoDeVariacoes()) });
}));

// POST /api/admin/product-groups — cria um grupo novo.
adminRoutes.post('/product-groups', h(async (req, res) => {
  await requireAdmin(req);
  const r = await gravarGrupo('', grupoDoCorpo(body(req)));
  if (r.erro !== '') fail(r.erro, 422, 'invalid_group');
  jsonOk(res, { ok: true, id: r.id, ...(await estadoDeVariacoes()) }, 201);
}));

/**
 * DELETE /api/admin/product-groups/:id — desfaz o agrupamento.
 *
 * Os produtos NÃO são apagados: eles são do ERP, têm estoque e podem estar em
 * pedidos. Eles voltam a ser cards soltos na vitrine, exatamente como antes de
 * terem sido agrupados.
 */
adminRoutes.delete('/product-groups/:id', h(async (req, res) => {
  await requireAdmin(req);
  const soltos = await apagarGrupo(String(req.params.id ?? ''));
  jsonOk(res, { ok: true, released: soltos, ...(await estadoDeVariacoes()) });
}));

/** Lê o corpo do grupo com os mesmos limites de sempre. */
function grupoDoCorpo(b: Record<string, any>): GrupoPedido {
  return {
    name: bodyStr(b, 'name', '', 255),
    description: bodyStr(b, 'description', '', 2000),
    longDescription: bodyStr(b, 'longDescription', '', 20000),
    image: bodyStr(b, 'image', '', 500),
    category: bodyStr(b, 'category', '', 100),
    subcategory: bodyStr(b, 'subcategory', '', 100),
    tag: bodyStr(b, 'tag', '', 40),
    highlight: bodyBool(b, 'highlight', false),
    active: bodyBool(b, 'active', true),
    axes: Array.isArray(b.axes) ? b.axes : [],
    variants: Array.isArray(b.variants) ? b.variants : [],
  };
}

/** O que a tela de variações precisa reler depois de qualquer gravação. */
async function estadoDeVariacoes(): Promise<Record<string, unknown>> {
  return {
    productGroups: await carregarGrupos(),
    products: await fetchProducts({ onlyActive: false }),
    productsPendingGroup: await produtosRetidos(),
  };
}

/** Quantos produtos estão retidos esperando conferência de agrupamento. */
async function produtosRetidos(): Promise<number> {
  const r = await q.one('SELECT COUNT(*) AS n FROM products WHERE pending_group = 1');
  return Number(r?.n ?? 0);
}

/**
 * POST /api/admin/products/publicar — solta produtos da fila de conferência.
 *
 * É o "publica solto" da fila: o produto não vai para grupo nenhum e passa a
 * aparecer na vitrine como qualquer outro. Anexar a um grupo é o outro
 * caminho, e acontece na gravação do grupo — que já libera a retenção junto.
 */
adminRoutes.post('/products/publicar', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const ids = Array.isArray(b.ids)
    ? [...new Set(b.ids.map((x: unknown) => String(x ?? '').trim()).filter((x: string) => x !== ''))]
    : [];
  if (ids.length === 0) fail('Selecione ao menos um produto.', 422, 'invalid_batch');
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Máximo de ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, 'batch_too_large');
  }

  const liberados = await q.run(
    `UPDATE products SET pending_group = 0 WHERE id IN (${placeholders(ids.length)})`,
    ids,
  );
  jsonOk(res, { ok: true, released: liberados, ...(await estadoDeVariacoes()) });
}));

/**
 * GET /api/admin/erp-categories/parados — QUAIS produtos estão fora da vitrine.
 *
 * Sob demanda, e não dentro do estado do painel: a contagem cabe no estado
 * (é um número), a lista não — ela pode ter milhares de linhas no dia de uma
 * carga errada, e ninguém deveria pagar por isso ao abrir o painel para
 * qualquer outra coisa.
 *
 * O valor da resposta não está na lista, e sim no MOTIVO de cada grupo: é ele
 * que diz onde a pessoa resolve aquilo. Ver o comentário em
 * `detalheDeProdutosSemCategoria`.
 */
adminRoutes.get('/erp-categories/parados', h(async (req, res) => {
  await requireAdmin(req);
  jsonOk(res, await detalheDeProdutosSemCategoria());
}));

/**
 * POST /api/admin/erp-categories/:code/reaplicar — o código já está amarrado,
 * mas sobraram produtos fora da vitrine.
 *
 * Separado da amarração porque amarrar é um evento, e estes produtos ficaram
 * sem categoria DEPOIS dele. Sem esta rota, a única saída seria desamarrar e
 * amarrar de novo — manobra que ninguém descobre sozinho e que, no intervalo,
 * tira da vitrine todos os outros produtos daquele código.
 */
adminRoutes.post('/erp-categories/:code/reaplicar', h(async (req, res) => {
  await requireAdmin(req);
  const { erro, liberados } = await reaplicarCodigo(String(req.params.code ?? ''));
  if (erro !== '') fail(erro, 422, 'invalid_link');

  jsonOk(res, {
    ok: true,
    released: liberados,
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
  });
}));

/**
 * POST /api/admin/erp-categories — registra um código órfão.
 *
 * Órfão é o código que apareceu em PRODUTO e nunca chegou como CATEGORIA. A
 * loja não consegue amarrar o que não conhece, então sem isto o painel só
 * saberia dizer "peça ao ERP" — e os produtos ficariam invisíveis enquanto o
 * chamado anda do outro lado.
 *
 * Só aceita código que algum produto esteja de fato esperando: isso é o que
 * impede a tela de virar um cadastro livre de categorias do ERP, que
 * desmontaria a razão de a amarração ser manual.
 */
adminRoutes.post('/erp-categories', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const r = await registrarCodigoOrfao(bodyStr(b, 'code', '', 60), bodyStr(b, 'name', '', 160));
  if (r.erro !== '') fail(r.erro, 422, 'invalid_code');

  jsonOk(res, {
    ok: true,
    code: r.code,
    /** Quantos produtos passam a depender só da amarração deste código. */
    waiting: r.aguardando,
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
  });
}));

/** O menu como a vitrine o vê — para a tela repintar o seletor sem recarregar. */
async function menuAtual(): Promise<unknown> {
  const subs = new Map<string, { id: string; name: string }[]>();
  for (const sub of await q.all('SELECT * FROM subcategories ORDER BY position ASC, name ASC')) {
    const key = String(sub.parent_id);
    const entry = { id: String(sub.id), name: String(sub.name) };
    const list = subs.get(key);
    if (list) list.push(entry);
    else subs.set(key, [entry]);
  }
  return montarMenu(await q.all('SELECT * FROM categories ORDER BY position ASC, name ASC'), subs);
}

/**
 * POST /api/admin/erp-categories/:code/criar-destino — cria a prateleira que falta.
 *
 * Categoria nova no ERP chega na lista sem ter onde ser amarrada: o seletor
 * só oferece o que a loja já tem. Sem esta rota, as saídas eram misturar os
 * produtos numa categoria existente ou rodar o espelhamento, que apaga a
 * árvore inteira para resolver um item só.
 */
adminRoutes.post('/erp-categories/:code/criar-destino', h(async (req, res) => {
  await requireAdmin(req);
  const r = await criarDestinoDoCodigo(String(req.params.code ?? ''));
  if (r.erro !== '') fail(r.erro, 422, 'invalid_code');

  jsonOk(res, {
    ok: true,
    category: r.categoria,
    subcategory: r.subcategoria,
    dentroDe: r.dentroDe,
    released: r.liberados,
    menu: await menuAtual(),
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
  });
}));

/**
 * POST /api/admin/erp-categories/:code/desfazer-destino — desfaz a criação.
 *
 * Criar sem poder desfazer é uma armadilha: a tela de vitrine não apaga
 * categoria vinda do ERP, e subcategoria ela nem lista. Recusa quando há
 * produto dentro ou outro código apontando para a mesma prateleira.
 */
adminRoutes.post('/erp-categories/:code/desfazer-destino', h(async (req, res) => {
  await requireAdmin(req);
  const r = await desfazerDestinoDoCodigo(String(req.params.code ?? ''));
  if (r.erro !== '') fail(r.erro, 422, 'invalid_undo');

  jsonOk(res, {
    ok: true,
    apagou: r.apagou,
    menu: await menuAtual(),
    erpCategories: (await q.all('SELECT * FROM erp_categories ORDER BY name ASC'))
      .map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
  });
}));

/**
 * POST /api/admin/erp-categories/espelhar — a loja vira cópia do ERP.
 *
 * Apaga a árvore de categorias da loja e a refaz a partir das categorias do
 * ERP, amarrando cada código à categoria que nasceu dele. É destrutivo, e o
 * pedido de confirmação na tela existe por isso: produtos que estavam nas
 * categorias antigas saem da vitrine até o ERP reenviá-los.
 *
 * Exige `confirmar: true` no corpo. Não é burocracia: é uma rota que esvazia a
 * vitrine, e um POST disparado por engano — um clique duplo, um script de
 * teste apontado para produção — não pode ser suficiente para isso acontecer.
 */
adminRoutes.post('/erp-categories/espelhar', h(async (req, res) => {
  await requireAdmin(req);
  if (bodyBool(body(req), 'confirmar', false) !== true) {
    fail('Confirme a substituição para continuar.', 422, 'confirmation_required');
  }

  const r = await espelharArvoreDoErp();
  jsonOk(res, { ok: true, ...r });
}));

/** Medida em cm vinda do painel: entre 0 e o limite, 2 casas; ausente mantém a atual. */
function medidaDoCorpo(b: Record<string, unknown>, campo: string, atual: unknown): number {
  const bruto = b[campo] === undefined ? Number(atual ?? 0) : bodyFloat(b, campo, 0);
  if (!Number.isFinite(bruto) || bruto <= 0) return 0;
  return Math.min(DIMENSAO_MAX_CM, Math.round(bruto * 100) / 100);
}

// POST /api/admin/products — cria ou atualiza
adminRoutes.post('/products', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const id = bodyStr(b, 'id', '', 64) || rid('p-', 6);

  const atual = await q.one('SELECT * FROM products WHERE id = ?', [id]);

  /*
   * SÓ O QUE FOI EDITADO NA TELA É GRAVADO.
   *
   * O painel envia o produto inteiro, tirado de uma lista carregada quando a
   * tela abriu — que pode ter horas. Nesse intervalo o ERP atualiza nome,
   * estoque e preço, e a loja vende. Gravar o corpo inteiro devolvia esses
   * campos ao valor antigo: o estoque voltava ao número de horas atrás, o nome
   * corrigido no ERP voltava ao errado — e, como o valor "mudou", o campo
   * ainda ficava travado contra o ERP.
   *
   * Com `editedFields`, a tela diz em quais campos a pessoa mexeu. Os demais
   * são trocados aqui pelo valor que está no banco AGORA, e nem gravam valor
   * velho nem travam.
   *
   * Sem o campo no corpo vale o comportamento antigo: é uma aba do painel
   * aberta desde antes desta versão, e ela não pode parar de salvar.
   */
  const editados: Set<string> | null = Array.isArray(b.editedFields)
    ? new Set((b.editedFields as unknown[]).map((c) => String(c)))
    : null;
  if (editados !== null && atual !== null) {
    for (const campo of CAMPOS_TRAVAVEIS) {
      if (!editados.has(campo)) b[campo] = atual[colunaDoCampo(campo)];
    }
  }

  const name = bodyStr(b, 'name', '', 255);
  if (name === '') fail('O produto precisa de um nome.', 422, 'invalid_name');
  const price = bodyFloat(b, 'price');
  if (price < 0) fail('Preço não pode ser negativo.', 422, 'invalid_price');
  const image = bodyStr(b, 'image', '', 500);
  if (image !== '' && !safeImageUrl(image)) fail('Endereço de imagem inválido.', 422, 'invalid_image');

  await q.run(
    `INSERT INTO products (
        id, sku, name, category, subcategory, category_label, description, long_description,
        price, old_price, stock, image, tag, weight_kg, weight, production_days,
        height_cm, width_cm, length_cm,
        ingredients, highlight, active
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE
        sku=VALUES(sku), name=VALUES(name), category=VALUES(category), subcategory=VALUES(subcategory),
        category_label=VALUES(category_label), description=VALUES(description),
        long_description=VALUES(long_description), price=VALUES(price), old_price=VALUES(old_price),
        stock=VALUES(stock), image=VALUES(image), tag=VALUES(tag), weight_kg=VALUES(weight_kg),
        weight=VALUES(weight), production_days=VALUES(production_days),
        height_cm=VALUES(height_cm), width_cm=VALUES(width_cm), length_cm=VALUES(length_cm),
        ingredients=VALUES(ingredients), highlight=VALUES(highlight), active=VALUES(active)`,
    [
      id,
      bodyStr(b, 'sku', '', 64),
      name,
      bodyStr(b, 'category', '', 64),
      bodyStr(b, 'subcategory', '', 64) || null,
      bodyStr(b, 'categoryLabel', '', 120),
      bodyStr(b, 'description', '', 2000),
      bodyStr(b, 'longDescription', '', 20000),
      price,
      bodyFloat(b, 'oldPrice', 0) > 0 ? bodyFloat(b, 'oldPrice') : null,
      // Saldo pode ter fração (o ERP trabalha assim); 3 casas, como a coluna.
      Math.max(0, Math.round(bodyFloat(b, 'stock') * 1000) / 1000),
      image,
      bodyStr(b, 'tag', '', 40) || null,
      // Peso em quilos, numérico — o que o frete usa.
      Math.max(0, Math.round(bodyFloat(b, 'weight') * 1000) / 1000),
      // Rótulo de medida da vitrine, texto.
      bodyStr(b, 'weightLabel', '', 120),
      /*
       * Dias úteis de fabricação. Sem o campo no corpo, mantém o que estava:
       * uma tela antiga do painel, aberta desde antes da atualização, salva o
       * produto sem conhecer o campo — e não pode zerar o prazo por isso.
       */
      b.productionDays === undefined
        ? diasDeFabricacao(atual ?? undefined)
        : diasDeFabricacao({ production_days: Math.ceil(bodyFloat(b, 'productionDays', 0)) }),
      // Caixa de envio, em cm. Mesma regra do prazo: tela antiga, que não
      // conhece o campo, não zera a medida que o ERP mandou.
      medidaDoCorpo(b, 'height', atual?.height_cm),
      medidaDoCorpo(b, 'width', atual?.width_cm),
      medidaDoCorpo(b, 'length', atual?.length_cm),
      bodyStr(b, 'ingredients', '', 2000),
      bodyBool(b, 'highlight') ? 1 : 0,
      // Sem `active` no corpo, mantém o estado atual: salvar uma edição de
      // produto excluído não pode trazê-lo de volta à vitrine.
      bodyBool(b, 'active', atual === null || Boolean(atual.active)) ? 1 : 0,
    ],
  );

  /*
   * O QUE FOI EDITADO AQUI PASSA A RESISTIR AO ERP.
   *
   * O cliente pediu duas coisas que se contradizem sem um mecanismo: o ERP é a
   * fonte da verdade de preço e estoque, E o painel precisa poder alterar. A
   * saída é a trava por campo — o que a lojista muda aqui entra em
   * `locked_fields` e o próximo ciclo do ERP ignora aquele campo (ver
   * erp-produtos.ts). Sem isto, a correção feita à mão volta sozinha e a
   * conclusão de quem cuida da loja é "o site está com defeito".
   *
   * A comparação é por VALOR, não por presença: o painel envia o produto
   * inteiro a cada salvamento, então tratar tudo como edição travaria o
   * cadastro completo no primeiro clique — e o ERP nunca mais atualizaria nada.
   */
  const travados = await travarCamposEditados(id, b, atual, q, editados);

  /*
   * Fotos extras: a lista enviada substitui a que estava lá.
   *
   * Só mexe quando o campo VEM no corpo. O ERP grava produto pela API v1 e não
   * conhece galeria — se a ausência do campo fosse tratada como lista vazia,
   * o primeiro ciclo do ERP apagaria as fotos que alguém subiu à mão aqui.
   */
  if (Array.isArray(b.images)) {
    const urls = (b.images as unknown[])
      .map((u) => String(u ?? '').trim())
      .filter((u) => u !== '' && safeImageUrl(u))
      .slice(0, 12);

    await q.run('DELETE FROM product_images WHERE product_id = ?', [id]);
    for (const [i, url] of urls.entries()) {
      await q.run(
        'INSERT INTO product_images (product_id, url, position) VALUES (?,?,?)',
        [id, url.slice(0, 500), i],
      );
    }
  }

  const row = await q.one('SELECT * FROM products WHERE id = ?', [id]);
  const galeria = (await galeriasDe([id])).get(id);
  jsonOk(res, { product: productRowToApi(row!, undefined, galeria), lockedFields: travados });
}));

/**
 * DELETE /api/admin/products/:id/locks — o produto volta a seguir o ERP.
 *
 * Sem uma forma de soltar, a trava vira armadilha: um preço ajustado numa
 * promoção de um dia congelaria para sempre, e ninguém lembraria o motivo meses
 * depois. `?fields=price,stock` solta só os informados; sem parâmetro, solta
 * todos.
 */
/**
 * POST /api/admin/products/categoria — move vários produtos de uma vez.
 *
 * Nasceu de um caso concreto: 51 produtos chegaram do ERP sem destino e a
 * única saída era abrir um por um. Cinquenta e uma vezes abrir, escolher,
 * salvar, fechar — o tipo de trabalho que ninguém termina, e que por isso
 * deixa a loja com produto invisível por semanas.
 *
 * Decisão explícita do dono da loja: esta gravação NÃO trava a categoria
 * contra o ERP. O painel já trava o que é editado produto a produto (ver o
 * comentário em POST /products), e aqui seria o contrário do que se quer — a
 * arrumação em massa é um desempate provisório, feito porque o cadastro do
 * outro lado ainda não resolveu. No dia em que o ERP mandar o `categoryCode`
 * certo, ele deve valer. Travar faria essa correção nunca chegar, e ninguém
 * lembraria por quê meses depois.
 */
adminRoutes.post('/products/categoria', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);

  const ids = Array.isArray(b.ids)
    ? [...new Set(b.ids.map((x: unknown) => String(x ?? '').trim()).filter((x: string) => x !== ''))]
    : [];
  if (ids.length === 0) fail('Selecione ao menos um produto.', 422, 'invalid_batch');
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Máximo de ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, 'batch_too_large');
  }

  const categoria = bodyStr(b, 'category', '', 100);
  if (categoria === '') fail('Escolha a categoria de destino.', 422, 'invalid_category');
  const cat = await q.one('SELECT id, name FROM categories WHERE id = ?', [categoria]);
  if (cat === null) fail(`A loja não tem a categoria "${categoria}".`, 422, 'invalid_category');

  const subPedida = bodyStr(b, 'subcategory', '', 100);
  let sub: Row | null = null;
  if (subPedida !== '') {
    sub = await q.one('SELECT id, name FROM subcategories WHERE parent_id = ? AND id = ?', [
      categoria, subPedida,
    ]);
    /*
     * Subcategoria que não pertence à categoria é recusada, e não ignorada em
     * silêncio. Gravar só a mãe "porque a filha não existe" deixaria dezenas
     * de produtos num lugar que ninguém pediu, e a tela diria que deu certo.
     */
    if (sub === null) {
      fail(`A categoria "${cat.name}" não tem essa subcategoria.`, 422, 'invalid_category');
    }
  }

  /*
   * `pending_category_code` é zerado: o produto deixou de estar esperando.
   *
   * Sem isso ele continuaria contando como "produto aguardando o código X" na
   * resposta da API v1 — e o ERP leria que a loja ainda depende de uma
   * amarração que já não faz diferença nenhuma para ele.
   */
  const alterados = await q.run(
    `UPDATE products
        SET category = ?, subcategory = ?, category_label = ?, pending_category_code = ''
      WHERE id IN (${placeholders(ids.length)})`,
    [categoria, sub === null ? null : String(sub.id), String(sub?.name ?? cat.name), ...ids],
  );

  jsonOk(res, {
    ok: true,
    updated: alterados,
    /** Pedidos que não existiam: a tela avisa em vez de somar errado. */
    ignored: ids.length - alterados,
    // Inativo entra: a tela do painel lista os dois, e sumir com metade da
    // seleção depois de aplicar pareceria que a gravação falhou.
    products: await fetchProducts({ onlyActive: false }),
  });
}));

/**
 * Teto por chamada. Alto o bastante para o catálogo inteiro da loja caber numa
 * tacada, baixo o bastante para a consulta não virar um `IN (...)` sem fim.
 */
const LOTE_DE_CATEGORIA = 2000;

/**
 * POST /api/admin/products/locks/liberar — volta a seguir o ERP, em massa.
 *
 * Corpo: `{ ids: [...] }` para os produtos marcados, ou `{ all: true }` para o
 * catálogo inteiro; `fields` opcional escolhe quais travas soltar (sem ele,
 * todas). `all` precisa vir explícito: uma lista de ids vazia por engano não
 * pode virar "libere tudo".
 *
 * Existe porque a trava nasceu sem volta na tela: dava para travar (bastava
 * salvar), e não para destravar. O catálogo chegou a ter trava em quase todo
 * produto, parte delas posta sem querer.
 */
adminRoutes.post('/products/locks/liberar', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);

  const todos = bodyBool(b, 'all', false) === true;
  const ids = Array.isArray(b.ids)
    ? [...new Set((b.ids as unknown[]).map((x) => String(x ?? '').trim()).filter((x) => x !== ''))]
    : [];
  if (!todos && ids.length === 0) fail('Marque ao menos um produto.', 422, 'no_products');
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Selecione até ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, 'too_many');
  }

  let campos: string[] | null = null;
  if (Array.isArray(b.fields)) {
    campos = (b.fields as unknown[]).map((x) => String(x ?? '').trim()).filter((x) => x !== '');
    const estranho = campos.find((c) => !CAMPOS_TRAVAVEIS.includes(c));
    if (estranho !== undefined) fail(`Campo desconhecido: ${estranho}.`, 422, 'invalid_field');
    if (campos.length === 0) fail('Escolha ao menos um campo.', 422, 'no_fields');
  }

  const released = await destravarEmMassa(todos ? null : ids, campos);
  jsonOk(res, {
    ok: true,
    released,
    products: await fetchProducts({ onlyActive: false }),
  });
}));

/**
 * POST /api/admin/products/locks/travar — "o painel manda", por escolha.
 *
 * Corpo: `{ ids: [...], fields: [...] }`. Os dois são obrigatórios: não existe
 * "travar tudo no catálogo inteiro" (ver `travarEmMassa`). Serve para um
 * produto só — o cadeado ao lado do campo, no cadastro — e para os marcados na
 * lista.
 *
 * Travar não muda valor nenhum: só faz o próximo envio do ERP ser ignorado
 * naquele campo.
 */
adminRoutes.post('/products/locks/travar', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);

  const ids = Array.isArray(b.ids)
    ? [...new Set((b.ids as unknown[]).map((x) => String(x ?? '').trim()).filter((x) => x !== ''))]
    : [];
  if (ids.length === 0) fail('Marque ao menos um produto.', 422, 'no_products');
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Selecione até ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, 'too_many');
  }

  const campos = Array.isArray(b.fields)
    ? (b.fields as unknown[]).map((x) => String(x ?? '').trim()).filter((x) => x !== '')
    : [];
  if (campos.length === 0) fail('Escolha ao menos um campo.', 422, 'no_fields');
  const estranho = campos.find((c) => !CAMPOS_TRAVAVEIS.includes(c));
  if (estranho !== undefined) fail(`Campo desconhecido: ${estranho}.`, 422, 'invalid_field');

  const locked = await travarEmMassa(ids, campos);
  jsonOk(res, {
    ok: true,
    locked,
    products: await fetchProducts({ onlyActive: false }),
  });
}));

adminRoutes.delete('/products/:id/locks', h(async (req, res) => {
  await requireAdmin(req);
  const pedidos = queryStr(req, 'fields', '', 255)
    .split(',').map((x) => x.trim()).filter((x) => x !== '');
  const restantes = await destravarCampos(
    String(req.params.id ?? ''),
    pedidos.length > 0 ? pedidos : null,
  );
  jsonOk(res, { ok: true, lockedFields: restantes });
}));

/**
 * POST /api/admin/midia — recebe uma imagem e devolve a URL dela.
 *
 * O painel manda os bytes uma vez, aqui, e depois grava só a URL no produto.
 * Antes a imagem viajava embutida no corpo do produto como data URL e era
 * cortada pelo tamanho da coluna, salvando uma imagem quebrada sem erro
 * nenhum.
 */
adminRoutes.post('/midia', h(async (req, res) => {
  await requireAdmin(req);
  const dataUrl = typeof body(req).dataUrl === 'string' ? String(body(req).dataUrl) : '';
  if (dataUrl === '') fail('Envie a imagem no campo "dataUrl".', 422, 'missing_image');

  const r = await guardarImagem(dataUrl);
  if (r.erro !== '') fail(r.erro, 422, 'invalid_image');
  jsonOk(res, { ok: true, url: r.url, bytes: r.bytes, reaproveitada: r.reaproveitada }, 201);
}));

/**
 * GET /api/admin/midia/ausentes — fotos que o catálogo usa e o disco não tem.
 *
 * A falha era invisível: o banco guarda a URL, o arquivo some, e a loja mostra
 * um quadrado cinza. Nada dizia que o problema era o ARQUIVO, então a conclusão
 * de quem cadastrou era "o upload não funciona" — e a reação, subir tudo de
 * novo, que não resolve se a pasta continuar sendo apagada.
 */
adminRoutes.get('/midia/ausentes', h(async (req, res) => {
  await requireAdmin(req);
  // Capa e galeria: a galeria é tabela à parte, e some do mesmo jeito.
  const capas = await q.all("SELECT image AS url FROM products WHERE image <> ''");
  const galeria = await q.all("SELECT url FROM product_images WHERE url <> ''");
  jsonOk(res, conferirMidia([...capas, ...galeria].map((l) => String(l.url ?? ''))));
}));

/**
 * DELETE /api/admin/products/:id — dois caminhos, e a diferença importa.
 *
 * Por padrão é exclusão suave (`active = 0`): o produto sai da vitrine e os
 * pedidos antigos continuam mostrando o item, porque `order_items` aponta para
 * ele. Apagar de verdade um produto já vendido tornaria ilegível o histórico
 * de quem comprou.
 *
 * Com `?definitivo=1` a linha é apagada — mas só se nenhum pedido que ainda
 * vale contiver o produto. É o caso real de quem criou um item errado, ou dos
 * produtos de teste que um ERP em integração deixa para trás: não há histórico
 * a preservar, e esconder em vez de apagar só acumula lixo que reaparece em
 * toda listagem do painel.
 *
 * Pedido CANCELADO não segura o produto.
 *
 * A regra antiga contava qualquer pedido, e por isso era intransponível: um
 * produto vendido uma vez em teste não tinha como sair da lista nunca mais,
 * nem cancelando o pedido. Pior, a razão que a tela dava era falsa — apagar o
 * produto NÃO deixa o pedido sem o item, porque `order_items` guarda cópia
 * própria de nome, quantidade e preço e não referencia `products`. O que
 * realmente se perde é o produto nos relatórios, e enquanto o pedido vale isso
 * é motivo suficiente para segurar; depois de cancelado, não é.
 */
adminRoutes.delete('/products/:id', h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? '');

  if (queryStr(req, 'definitivo', '', 1) === '1') {
    const vendas = await q.one(
      `SELECT COUNT(*) AS n
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE i.product_id = ? AND o.status <> 'canceled'`,
      [id],
    );
    const n = Number(vendas?.n ?? 0);
    if (n > 0) {
      fail(
        `Este produto está em ${n} pedido(s) que ainda valem e não pode ser apagado. `
        + 'Cancele esses pedidos e tente de novo — ou deixe o produto fora da vitrine.',
        409,
        'product_has_orders',
      );
    }
    await q.run('DELETE FROM products WHERE id = ?', [id]);
    jsonOk(res, { ok: true, apagado: true });
    return;
  }

  await q.run('UPDATE products SET active = 0 WHERE id = ?', [id]);
  jsonOk(res, { ok: true, apagado: false });
}));

/**
 * POST /api/admin/categories — cria uma CATEGORIA GERAL, à mão.
 *
 * Existe porque o ERP manda "Pirâmides de Cristal", "de Madeira", "de Impressão
 * 3D" como categorias soltas, todas no mesmo nível: não há uma "Pirâmides" para
 * o cliente clicar, e nunca vai haver enquanto o ERP não mandar a hierarquia.
 * A loja cria a sua.
 *
 * Nasce com `manual = 1`, e é isso que a salva: o espelhamento apaga e recria
 * as categorias a partir do que o ERP mandou, e apagaria junto uma categoria
 * que o ERP não conhece.
 */
adminRoutes.post('/categories', h(async (req, res) => {
  await requireAdmin(req);
  const nome = bodyStr(body(req), 'name', '', 120).trim();
  if (nome === '') fail('Informe o nome da categoria.', 422, 'invalid_name');

  /*
   * O slug vem do nome, e precisa ser único porque é ele que vai na URL
   * pública. Um nome repetido ganha sufixo em vez de sobrescrever a categoria
   * existente — sobrescrever levaria os produtos da outra junto.
   */
  const base = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'categoria';
  let slug = base;
  for (let n = 2; await q.one('SELECT id FROM categories WHERE id = ?', [slug]); n++) {
    slug = `${base}-${n}`;
  }

  const ultima = await q.one('SELECT MAX(position) AS p FROM categories');
  await q.run(
    `INSERT INTO categories (id, name, description, icon, featured, position, manual)
     VALUES (?,?,'','',0,?,1)`,
    [slug, nome, (Number(ultima?.p) || 0) + 1],
  );

  jsonOk(res, { ok: true, id: slug, name: nome }, 201);
}));

/**
 * DELETE /api/admin/categories/:id — apaga uma categoria criada à mão.
 *
 * Só as manuais. Categoria vinda do ERP não se apaga aqui: ela voltaria na
 * próxima sincronização, e o botão teria prometido algo que não se cumpre.
 *
 * Quem estava dentro dela volta ao primeiro nível, e nenhum produto se move —
 * agrupar nunca mexeu em produto, e desagrupar também não.
 */
adminRoutes.delete('/categories/:id', h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? '');

  const r = await apagarCategoria(id);
  if (r.erro !== '') fail(r.erro, r.codigo === 'not_found' ? 404 : 409, r.codigo);
  jsonOk(res, { ok: true });
}));

/**
 * PATCH /api/admin/categories/:id — a vitrine de uma categoria.
 *
 * Mexe no que é DA LOJA: nome, foto, frase e se aparece na home.
 *
 * O nome passou a ser editável a pedido da loja: quem monta o menu é ela, e o
 * nome que o ERP usa internamente nem sempre é o que o cliente deve ler. O
 * nome do ERP continua guardado em `erp_categories` e aparece ao lado na tela
 * de amarração, então as duas pontas seguem legíveis.
 *
 * Campo ausente não é mexido. Isso permite à tela salvar só o que mudou, e
 * impede que uma tela antiga, que não conhece um campo novo, o apague ao gravar.
 */
/**
 * DELETE /api/admin/categories/:id/subcategories/:sub — apaga subcategoria vazia.
 *
 * As recusas (com produto, com código do ERP amarrado) voltam como 409 com a
 * explicação, que a tela mostra como está.
 */
adminRoutes.delete('/categories/:id/subcategories/:sub', h(async (req, res) => {
  await requireAdmin(req);
  const r = await apagarSubcategoria(
    String(req.params.id ?? ''), String(req.params.sub ?? ''),
  );
  if (r.erro !== '') fail(r.erro, r.codigo === 'not_found' ? 404 : 409, r.codigo);
  jsonOk(res, { ok: true, name: r.apagou });
}));

/**
 * PATCH /api/admin/categories/:id/subcategories/:sub — renomeia a subcategoria.
 */
adminRoutes.patch('/categories/:id/subcategories/:sub', h(async (req, res) => {
  await requireAdmin(req);
  const r = await renomearSubcategoria(
    String(req.params.id ?? ''), String(req.params.sub ?? ''), body(req).name,
  );
  if (r.erro !== '') fail(r.erro, r.codigo === 'not_found' ? 404 : 422, r.codigo);
  jsonOk(res, { ok: true, name: r.nome });
}));

adminRoutes.patch('/categories/:id', h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? '');
  const b = body(req);

  const campos: string[] = [];
  const valores: unknown[] = [];

  // O nome vai por um caminho próprio: ele também acerta o rótulo gravado nos
  // produtos, e não pode ser confundido com "nada mudou" quando vem igual.
  let renomeou = false;
  if (b.name !== undefined) {
    const r = await renomearCategoria(id, b.name);
    if (r.erro !== '') fail(r.erro, r.codigo === 'not_found' ? 404 : 422, r.codigo);
    renomeou = true;
  }

  if (typeof b.image === 'string') {
    campos.push('image = ?');
    valores.push(b.image.slice(0, 500));
  }
  if (typeof b.blurb === 'string') {
    campos.push('blurb = ?');
    valores.push(b.blurb.slice(0, 160));
  }
  if (b.home !== undefined) {
    campos.push('home = ?');
    valores.push(bodyBool(b, 'home') ? 1 : 0);
  }
  if (b.position !== undefined) {
    campos.push('position = ?');
    valores.push(bodyInt(b, 'position', 0));
  }

  /*
   * `groupId` pendura esta categoria dentro de outra. String vazia desagrupa.
   *
   * Três recusas, e as três evitam um menu que não fecha ou uma categoria que
   * some: não dá para pendurar numa categoria que não existe, nem em si mesma,
   * nem dentro de uma categoria que já está dentro de outra — só há um nível
   * de agrupamento, e é o que basta para o problema real (o ERP mandando
   * "Pirâmides de X" tudo solto no mesmo nível).
   */
  if (b.groupId !== undefined) {
    const grupo = bodyStr(b, 'groupId', '', 100);
    if (grupo !== '') {
      if (grupo === id) fail('Uma categoria não pode ficar dentro dela mesma.', 422, 'invalid_group');
      const alvo = await q.one('SELECT id, group_id FROM categories WHERE id = ?', [grupo]);
      if (alvo === null) fail('Categoria geral não encontrada.', 422, 'invalid_group');
      if (String(alvo.group_id ?? '') !== '') {
        fail(
          'Essa categoria já está dentro de outra. Escolha uma categoria geral do primeiro nível.',
          422,
          'invalid_group',
        );
      }
      /*
       * E quem JÁ TEM membros não pode virar membro: viraria um nível a mais,
       * e os filhos dela sumiriam do menu sem aviso.
       */
      const temMembros = await q.one(
        'SELECT COUNT(*) AS n FROM categories WHERE group_id = ?',
        [id],
      );
      if (Number(temMembros?.n ?? 0) > 0) {
        fail(
          'Esta categoria já agrupa outras. Tire as de dentro antes de movê-la.',
          422,
          'group_has_members',
        );
      }
    }
    campos.push('group_id = ?');
    valores.push(grupo === '' ? null : grupo);
  }

  if (campos.length === 0 && !renomeou) fail('Nada a alterar.', 422, 'no_fields');

  if (campos.length > 0) {
    const mudou = await q.run(
      `UPDATE categories SET ${campos.join(', ')} WHERE id = ?`,
      [...valores, id],
    );
    if (mudou === 0 && !renomeou) fail('Categoria não encontrada.', 404, 'not_found');
  }

  /*
   * Devolve a lista inteira já atualizada, como as telas de usuário e de
   * categorias do ERP: aqui um clique muda o que os outros mostram — marcar
   * uma categoria para a home muda a contagem exibida na tela —, e uma segunda
   * viagem ao servidor entre um clique e o próximo deixaria a tela mentindo no
   * intervalo.
   */
  const linhas = await q.all('SELECT * FROM categories ORDER BY position ASC, name ASC');
  jsonOk(res, {
    categories: linhas.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      image: String(c.image ?? ''),
      blurb: String(c.blurb ?? ''),
      home: Boolean(c.home),
      position: Number(c.position) || 0,
    })),
  });
}));

// PATCH /api/admin/orders/:id
adminRoutes.patch('/orders/:id', h(async (req, res) => {
  await requireAdmin(req);
  const status = bodyStr(body(req), 'status', '', 20);
  if (!STATUS_PEDIDO.includes(status)) fail('Status inválido.', 422, 'invalid_status');

  /*
   * Quem cancelou é "store": foi alguém clicando no painel.
   *
   * O motivo é perguntado na tela. No ERP, "cliente desistiu" e "pagamento
   * recusado" viram lançamentos diferentes, e a partir de `status =
   * "canceled"` sozinho não há como saber qual dos dois aconteceu.
   */
  const t = transicaoDeStatus(status, bodyStr(body(req), 'cancelReason', '', 200), 'store');
  const mudou = await q.run(
    `UPDATE orders SET ${t.sql} WHERE id = ?`,
    [...t.params, req.params.id],
  );
  if (mudou === 0) fail('Pedido não encontrado.', 404, 'not_found');

  fireWebhooks('order.status_changed', { orderId: req.params.id, status });
  jsonOk(res, { ok: true });
}));

/**
 * DELETE /api/admin/orders/:id — apaga o pedido e os itens dele.
 *
 * Existe para limpar o que a integração e os testes deixam para trás. Serve
 * também de segundo passo para apagar um produto: o produto só sai enquanto
 * nenhum pedido que vale o contiver.
 *
 * PEDIDO PAGO NUNCA É APAGADO. `paid_at` preenchido é dinheiro que entrou, e
 * apagar a linha destrói o único registro que a loja tem de quem pagou o quê —
 * dado que ninguém consegue reconstruir depois. `status` sozinho não bastaria:
 * ele é editável na tela, então marcar "cancelado" num pedido pago liberaria a
 * exclusão do que a regra existe para proteger. As duas condições são checadas.
 *
 * Cobrança em aberto também segura. Um Pix gerado e não pago ainda pode cair a
 * qualquer momento: se o pedido tivesse sumido, o webhook chegaria, não
 * encontraria a que pedido se referir e o dinheiro entraria sem pedido nenhum.
 * Cancelar o pedido primeiro é o caminho — o cancelamento é o que declara que
 * aquela cobrança não vale mais.
 */
adminRoutes.delete('/orders/:id', h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? '');

  const pedido = await q.one(
    'SELECT id, status, paid_at, payment_ref FROM orders WHERE id = ?',
    [id],
  );
  if (!pedido) fail('Pedido não encontrado.', 404, 'not_found');

  const status = String(pedido!.status ?? '');
  const pago = pedido!.paid_at !== null && pedido!.paid_at !== undefined;

  if (pago || ['paid', 'shipped', 'delivered'].includes(status)) {
    fail(
      'Este pedido foi pago e não pode ser apagado — é o registro de dinheiro que entrou. '
      + 'Se ele não deve mais valer, marque como cancelado.',
      409,
      'order_is_paid',
    );
  }

  const temCobrancaAberta = pedido!.payment_ref !== null
    && String(pedido!.payment_ref ?? '') !== ''
    && status !== 'canceled';
  if (temCobrancaAberta) {
    fail(
      'Este pedido tem uma cobrança em aberto. Se alguém pagar depois de ele sumir, o dinheiro '
      + 'entra sem pedido correspondente. Marque como cancelado primeiro e apague em seguida.',
      409,
      'order_has_open_charge',
    );
  }

  // `order_items` cai junto pela chave estrangeira ON DELETE CASCADE.
  await q.run('DELETE FROM orders WHERE id = ?', [id]);
  jsonOk(res, { ok: true, apagado: true });
}));

// POST /api/admin/coupons
adminRoutes.post('/coupons', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const code = bodyStr(b, 'code', '', 40).toUpperCase();
  if (code === '') fail('Informe o código do cupom.', 422, 'invalid_code');
  const type = bodyStr(b, 'type', 'percent', 10);
  if (!['percent', 'fixed'].includes(type)) fail('Tipo de cupom inválido.', 422, 'invalid_type');
  const value = bodyFloat(b, 'value');
  if (value <= 0 || (type === 'percent' && value > 100)) {
    fail('Valor de desconto inválido.', 422, 'invalid_value');
  }
  const id = bodyStr(b, 'id', '', 40) || rid('c-', 5);

  await q.run(
    `INSERT INTO coupons (id, code, type, value, active, min_order, expires_at, max_uses)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE code=VALUES(code), type=VALUES(type), value=VALUES(value),
        active=VALUES(active), min_order=VALUES(min_order), expires_at=VALUES(expires_at),
        max_uses=VALUES(max_uses)`,
    [
      id, code, type, value, bodyBool(b, 'active', true) ? 1 : 0,
      b.minOrder !== undefined && b.minOrder !== null && Number.isFinite(Number(b.minOrder))
        ? Number(b.minOrder)
        : null,
      bodyStr(b, 'expiresAt', '', 10) || null,
      bodyInt(b, 'maxUses', 0) > 0 ? bodyInt(b, 'maxUses') : null,
    ],
  );
  jsonOk(res, { ok: true, id });
}));

// DELETE /api/admin/coupons/:id
adminRoutes.delete('/coupons/:id', h(async (req, res) => {
  await requireAdmin(req);
  await q.run('DELETE FROM coupons WHERE id = ?', [req.params.id]);
  jsonOk(res, { ok: true });
}));

/**
 * PUT /api/admin/banners — grava os banners da home.
 *
 * Vai o conjunto inteiro (carrossel, laterais e faixa), e não um remendo: a
 * ordem dos slides é parte do dado, e mesclar listas por posição trocaria o
 * texto de um slide com a imagem de outro. O que vier fora do formato é
 * normalizado, nunca recusado — a tela mostra de volta o que ficou gravado.
 */
adminRoutes.put('/banners', h(async (req, res) => {
  await requireAdmin(req);
  jsonOk(res, { banners: await salvarBanners(body(req)) });
}));

// PUT /api/admin/settings | shipping | recovery
const CONFIGURAVEIS = {
  settings: DEFAULT_SETTINGS,
  shipping: DEFAULT_SHIPPING,
  recovery: DEFAULT_RECOVERY,
} as const;

for (const key of Object.keys(CONFIGURAVEIS) as (keyof typeof CONFIGURAVEIS)[]) {
  adminRoutes.put(`/${key}`, h(async (req, res) => {
    await requireAdmin(req);
    const def = CONFIGURAVEIS[key] as Record<string, unknown>;
    await configSet(key, configMerge(await configGet(key, def), body(req)));
    jsonOk(res, { [key]: await configGet(key, def) });
  }));
}

// PUT /api/admin/integrations/:id
adminRoutes.put('/integrations/:id', h(async (req, res) => {
  await requireAdmin(req);
  const id = req.params.id;
  if (!(INTEGRATION_IDS as readonly string[]).includes(id)) {
    fail('Integração desconhecida.', 404, 'not_found');
  }
  const b = body(req);

  // Campos em branco preservam o segredo já salvo — o painel nunca recebe o
  // valor de volta, então mandar '' significa "não mexi neste campo".
  const current = await integrationSecrets(id);
  const incoming = b.fields !== null && typeof b.fields === 'object' && !Array.isArray(b.fields)
    ? (b.fields as Record<string, unknown>)
    : {};
  for (const [k, raw] of Object.entries(incoming)) {
    if (raw === null || raw === undefined || typeof raw === 'object') continue;
    const v = String(raw).trim();
    if (v === '' && INTEGRATION_SECRET_FIELDS.includes(k)) continue;
    current[k] = v.slice(0, 2000);
  }

  await q.run(
    `INSERT INTO integrations (id, enabled, fields_enc) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), fields_enc = VALUES(fields_enc)`,
    [id, bodyBool(b, 'enabled') ? 1 : 0, encryptPayload(current)],
  );

  const row = await q.one('SELECT * FROM integrations WHERE id = ?', [id]);
  jsonOk(res, { integration: integrationToApi(row!) });
}));

// POST /api/admin/integrations/:id/test — o handshake acontece aqui, não no navegador
adminRoutes.post('/integrations/:id/test', h(async (req, res) => {
  await requireAdmin(req);
  const id = req.params.id;
  if (!(INTEGRATION_IDS as readonly string[]).includes(id)) {
    fail('Integração desconhecida.', 404, 'not_found');
  }
  const result = await providerTest(id, await integrationSecrets(id));
  await q.run(
    `INSERT INTO integrations (id, last_status, last_checked_at) VALUES (?,?,NOW())
     ON DUPLICATE KEY UPDATE last_status = VALUES(last_status), last_checked_at = NOW()`,
    [id, result.ok ? 'connected' : 'error'],
  );
  jsonOk(res, result);
}));

/**
 * GET /api/admin/melhorenvio/servicos — transportadoras que a conta oferece.
 *
 * A lista sai de uma COTAÇÃO de amostra, não de um catálogo: é a mesma chamada
 * que o checkout faz, então o que aparece aqui é o que o cliente vai ver. Um
 * catálogo listaria serviço que, na prática, não cota para a rota — e a lojista
 * marcaria uma transportadora que nunca apareceria na loja.
 *
 * Os serviços que falharam vêm junto, com o motivo, em vez de sumirem: "a Loggi
 * não aparece" é uma pergunta pior do que "Loggi: não atende este CEP".
 */
adminRoutes.get('/melhorenvio/servicos', h(async (req, res) => {
  await requireAdmin(req);
  const { credsFrom, amostraDeServicos, servicosSelecionados } = await import('../melhorenvio.ts');
  const creds = credsFrom(await integrationSecrets('melhorenvio'));

  if (creds.token === '') {
    jsonOk(res, { opcoes: [], selecionados: [], erro: 'Cadastre o token do Melhor Envio e salve.' });
    return;
  }
  if (creds.originCep.length !== 8) {
    jsonOk(res, {
      opcoes: [],
      selecionados: [],
      erro: 'Preencha o CEP de origem e salve: sem ele o Melhor Envio não cota nada.',
    });
    return;
  }

  const { opcoes, erro } = await amostraDeServicos(creds);
  jsonOk(res, { opcoes, selecionados: servicosSelecionados(creds), erro });
}));

/**
 * GET /api/admin/envia/servicos — transportadoras que a conta da Envia oferece.
 *
 * Mesma ideia do endpoint do Melhor Envio, e aqui ela carrega um peso extra: a
 * documentação pública da Envia não diz quais transportadoras ela opera no
 * Brasil. Esta chamada é a única coisa que responde isso — e responde com a
 * conta real da loja, que é o que importa.
 */
adminRoutes.get('/envia/servicos', h(async (req, res) => {
  await requireAdmin(req);
  const { credsFrom, amostraDeServicos, servicosSelecionados, problemaNasCredenciais } =
    await import('../envia.ts');
  const creds = credsFrom(await integrationSecrets('envia'));

  const falta = problemaNasCredenciais(creds);
  if (falta !== '') {
    jsonOk(res, { opcoes: [], selecionados: [], erro: falta });
    return;
  }

  const { opcoes, erro } = await amostraDeServicos(creds);
  jsonOk(res, { opcoes, selecionados: servicosSelecionados(creds), erro });
}));

// POST /api/admin/whatsapp/test — envia uma mensagem de teste pelo provedor ativo
adminRoutes.post('/whatsapp/test', h(async (req, res) => {
  await requireAdmin(req);
  const phone = digits(bodyStr(body(req), 'phone', '', 20));
  if (phone.length < 10) fail('Informe o número com DDI e DDD.', 422, 'invalid_phone');
  jsonOk(res, await providerSendWhatsapp(phone, 'Mensagem de teste — Quéops Pirâmides ✅'));
}));

/*
 * PUT /api/admin/orders/:id/tracking — grava o código de rastreio do pedido.
 *
 * A consulta aos Correios não acontece aqui: quem quiser o status chama o GET
 * abaixo. Assim salvar o código continua rápido mesmo com a API instável.
 */
adminRoutes.put('/orders/:id/tracking', h(async (req, res) => {
  await requireAdmin(req);
  const code = bodyStr(body(req), 'trackingCode', '', 40).trim().toUpperCase().replace(/\s/g, '');
  if (code !== '' && !/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)) {
    fail('Código de rastreio inválido (formato AA123456789BR).', 422, 'invalid_tracking');
  }
  const existe = await q.one('SELECT id FROM orders WHERE id = ?', [req.params.id]);
  if (!existe) fail('Pedido não encontrado.', 404, 'not_found');
  await q.run(
    "UPDATE orders SET tracking_code = ?, tracking_status = '', tracking_at = NULL WHERE id = ?",
    [code, req.params.id],
  );
  jsonOk(res, { trackingCode: code });
}));

/**
 * POST /api/admin/orders/:id/etiqueta — emite a etiqueta na Envia.
 *
 * ISTO GASTA DINHEIRO: a Envia debita o frete do saldo da conta. Daí as três
 * recusas abaixo, e nenhuma é burocracia:
 *
 *  - pedido já com etiqueta → emitir de novo paga o frete duas vezes, e a
 *    segunda não volta sozinha. Reimprimir usa a URL que já está guardada.
 *  - pedido não pago → etiqueta antes do dinheiro é prejuízo com um clique.
 *  - frete que não foi cotado pela Envia → o serviço escolhido pelo cliente
 *    não existe lá, e emitir por outro caminho cobraria um preço diferente do
 *    que o cliente pagou.
 */
adminRoutes.post('/orders/:id/etiqueta', h(async (req, res) => {
  await requireAdmin(req);
  const pedido = await q.one('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (pedido === null) fail('Pedido não encontrado.', 404, 'not_found');

  if (String(pedido.shipment_ref ?? '') !== '') {
    fail(
      'Este pedido já tem etiqueta emitida. Para reimprimir, use o link que está no pedido — '
      + 'emitir de novo pagaria o frete uma segunda vez.',
      409,
      'label_exists',
    );
  }
  if (!pedido.paid_at) {
    fail(
      'O pedido ainda não foi pago. Emitir a etiqueta agora paga o frete de uma venda que pode '
      + 'não se confirmar.',
      409,
      'order_not_paid',
    );
  }

  const servico = String(pedido.shipping_service_code ?? '');
  const transportadora = String(pedido.shipping_carrier ?? '');
  if (servico === '' || transportadora === '') {
    fail(
      'Este pedido não tem transportadora e serviço gravados — o frete dele não saiu de uma '
      + 'cotação da Envia.',
      422,
      'invalid_shipping',
    );
  }

  const itens = await q.all(
    'SELECT product_id, quantity, unit_price FROM order_items WHERE order_id = ?',
    [req.params.id],
  );
  const pesos = new Map<string, number>();
  for (const linha of await q.all(
    `SELECT id, weight_kg FROM products WHERE id IN (${placeholders(Math.max(1, itens.length))})`,
    itens.length > 0 ? itens.map((i) => i.product_id) : [''],
  )) {
    pesos.set(String(linha.id), Number(linha.weight_kg) || 0);
  }

  const { credsFrom: enviaCreds, gerarEtiqueta } = await import('../envia.ts');
  const r = await gerarEtiqueta(
    enviaCreds(await integrationSecrets('envia')),
    `${transportadora.toLowerCase()}|${servico.toLowerCase()}`,
    {
      name: String(pedido.ship_recipient ?? '') || String(pedido.customer_name ?? ''),
      phone: String(pedido.ship_phone ?? '') || String(pedido.customer_phone ?? ''),
      street: String(pedido.ship_street ?? ''),
      number: String(pedido.ship_number ?? ''),
      district: String(pedido.ship_neighborhood ?? ''),
      city: String(pedido.ship_city ?? ''),
      state: String(pedido.ship_state ?? ''),
      cep: String(pedido.ship_cep ?? ''),
    },
    itens.map((i) => ({
      id: String(i.product_id),
      // O peso do produto está em QUILOS na coluna; a cotação trabalha em gramas.
      pesoGramas: Math.round((pesos.get(String(i.product_id)) ?? 0) * 1000),
      precoUnitario: Number(i.unit_price) || 0,
      quantidade: Number(i.quantity) || 1,
    })),
  );
  if (r.erro !== '') fail(r.erro, 422, 'label_failed');

  /*
   * A gravação acontece DEPOIS da emissão, e numa tacada só.
   *
   * Se o servidor cair entre a cobrança da Envia e a gravação, a loja fica com
   * uma etiqueta paga e sem registro — e a próxima tentativa pagaria de novo.
   * Não há transação distribuída possível aqui; o que dá para fazer é gravar
   * imediatamente e deixar o `shipment_ref` no log de erro quando a gravação
   * falhar, para a recuperação ser manual e possível.
   */
  try {
    await q.run(
      `UPDATE orders
          SET shipment_ref = ?, label_provider = 'envia', label_url = ?,
              tracking_code = CASE WHEN ? <> '' THEN ? ELSE tracking_code END,
              tracking_url = CASE WHEN ? <> '' THEN ? ELSE tracking_url END
        WHERE id = ?`,
      [
        r.envioId, r.etiquetaUrl,
        r.rastreio, r.rastreio,
        r.rastreioUrl, r.rastreioUrl,
        req.params.id,
      ],
    );
  } catch (e) {
    console.error(
      `[queops] ETIQUETA EMITIDA E NÃO GRAVADA — pedido ${String(req.params.id)}, `
      + `envio ${r.envioId}, rastreio ${r.rastreio}, etiqueta ${r.etiquetaUrl}`,
      e,
    );
    throw e;
  }

  jsonOk(res, {
    ok: true,
    labelUrl: r.etiquetaUrl,
    trackingCode: r.rastreio,
    trackingUrl: r.rastreioUrl,
    shipmentRef: r.envioId,
    price: r.preco,
  });
}));

/**
 * DELETE /api/admin/orders/:id/etiqueta — cancela o envio na Envia.
 *
 * O estorno segue as regras da Envia (há prazo, e etiqueta já postada não
 * volta). A loja limpa os campos só quando o cancelamento é aceito: apagar o
 * `shipment_ref` de um envio que continua de pé liberaria uma segunda emissão
 * e um segundo frete.
 */
adminRoutes.delete('/orders/:id/etiqueta', h(async (req, res) => {
  await requireAdmin(req);
  const pedido = await q.one('SELECT shipment_ref FROM orders WHERE id = ?', [req.params.id]);
  if (pedido === null) fail('Pedido não encontrado.', 404, 'not_found');

  const { credsFrom: enviaCreds, cancelarEnvio } = await import('../envia.ts');
  const r = await cancelarEnvio(
    enviaCreds(await integrationSecrets('envia')),
    String(pedido.shipment_ref ?? ''),
  );
  if (!r.ok) fail(r.erro, 422, 'cancel_failed');

  await q.run(
    `UPDATE orders SET shipment_ref = '', label_provider = '', label_url = '' WHERE id = ?`,
    [req.params.id],
  );
  jsonOk(res, { ok: true });
}));

/**
 * GET /api/admin/orders/:id/tracking — o último status do objeto.
 *
 * Quem responde depende de QUEM emitiu: código da Envia não se consulta na API
 * dos Correios, e vice-versa. Antes isto chamava os Correios sempre — o que
 * funcionava porque só existia um caminho de etiqueta, e passaria a dizer
 * "objeto não encontrado" para todo pedido despachado pela Envia.
 */
adminRoutes.get('/orders/:id/tracking', h(async (req, res) => {
  await requireAdmin(req);
  const row = await q.one(
    'SELECT tracking_code, label_provider FROM orders WHERE id = ?',
    [req.params.id],
  );
  if (!row) fail('Pedido não encontrado.', 404, 'not_found');

  const code = String(row.tracking_code ?? '');
  if (code === '') jsonOk(res, { trackingCode: '', eventos: [], erro: 'Pedido sem código de rastreio.' });

  const porEnvia = String(row.label_provider ?? '') === 'envia';
  const { eventos, erro } = porEnvia
    ? await (async () => {
      const { credsFrom: ec, rastrear: re } = await import('../envia.ts');
      return await re(ec(await integrationSecrets('envia')), code);
    })()
    : await (async () => {
      const { credsFrom, rastrear } = await import('../correios.ts');
      return await rastrear(credsFrom(await integrationSecrets('correios')), code);
    })();

  if (erro === '' && eventos.length > 0) {
    await q.run(
      'UPDATE orders SET tracking_status = ?, tracking_at = NOW() WHERE id = ?',
      [eventos[0].descricao.slice(0, 190), req.params.id],
    );
  }
  jsonOk(res, { trackingCode: code, eventos, erro });
}));

// PATCH /api/admin/carts/:id — muda o status do carrinho abandonado
adminRoutes.patch('/carts/:id', h(async (req, res) => {
  await requireAdmin(req);
  const status = bodyStr(body(req), 'status', '', 20);
  if (!['open', 'recovered', 'discarded'].includes(status)) fail('Status inválido.', 422, 'invalid_status');
  await q.run('UPDATE abandoned_carts SET status = ? WHERE id = ?', [status, req.params.id]);
  jsonOk(res, { ok: true });
}));

// POST /api/admin/carts/:id/remind — dispara o WhatsApp de recuperação
adminRoutes.post('/carts/:id/remind', h(async (req, res) => {
  await requireAdmin(req);
  const cart = await q.one('SELECT * FROM abandoned_carts WHERE id = ?', [req.params.id]);
  if (cart === null) fail('Carrinho não encontrado.', 404, 'not_found');

  const rec = await getRecovery();
  const msg = String(rec.message)
    .replaceAll('{nome}', String(cart.customer_name || 'tudo bem?'))
    .replaceAll('{valor}', 'R$ ' + brl(Number(cart.total) || 0))
    .replaceAll('{cupom}', String(rec.couponCode ?? ''))
    + config.appUrl;

  const result = await providerSendWhatsapp(String(cart.customer_phone ?? ''), msg);
  if (result.ok) {
    await q.run('UPDATE abandoned_carts SET reminders_sent = reminders_sent + 1 WHERE id = ?', [req.params.id]);
  }
  jsonOk(res, result);
}));

// POST /api/admin/api-keys — devolve o token completo UMA única vez
adminRoutes.post('/api-keys', h(async (req, res) => {
  await requireAdmin(req);
  const name = bodyStr(body(req), 'name', 'Nova chave', 120);
  const token = 'qp_live_' + randomBytes(20).toString('hex');
  const id = rid('k-', 6);

  await q.run('INSERT INTO api_keys (id, name, token_prefix, token_hash) VALUES (?,?,?,?)', [
    id, name, token.slice(0, 16), await hashApiToken(token),
  ]);
  jsonOk(res, { id, name, token }, 201);
}));

// PATCH /api/admin/api-keys/:id — revogar
adminRoutes.patch('/api-keys/:id', h(async (req, res) => {
  await requireAdmin(req);
  await q.run('UPDATE api_keys SET revoked = 1 WHERE id = ?', [req.params.id]);
  jsonOk(res, { ok: true });
}));

// DELETE /api/admin/api-keys/:id
adminRoutes.delete('/api-keys/:id', h(async (req, res) => {
  await requireAdmin(req);
  await q.run('DELETE FROM api_keys WHERE id = ?', [req.params.id]);
  jsonOk(res, { ok: true });
}));

// POST /api/admin/webhooks
adminRoutes.post('/webhooks', h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const url = bodyStr(b, 'url', '', 500);
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    fail('Informe uma URL http(s) válida.', 422, 'invalid_url');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    fail('Informe uma URL http(s) válida.', 422, 'invalid_url');
  }
  if (await isInternalHost(parsed.hostname)) {
    fail('Não é possível apontar um webhook para um endereço interno.', 422, 'internal_url');
  }
  const id = rid('wh-', 6);
  await q.run('INSERT INTO webhooks (id, url, event, active) VALUES (?,?,?,1)', [
    id, url, bodyStr(b, 'event', 'order.created', 60),
  ]);
  jsonOk(res, { ok: true, id }, 201);
}));

// DELETE /api/admin/webhooks/:id
adminRoutes.delete('/webhooks/:id', h(async (req, res) => {
  await requireAdmin(req);
  await q.run('DELETE FROM webhooks WHERE id = ?', [req.params.id]);
  jsonOk(res, { ok: true });
}));

// ------------------------------------------------- usuários do painel ----

/**
 * Quem entra no painel.
 *
 * Antes disso, criar um acesso exigia SSH e `node migrate.js --admin-email=…`.
 * Na prática significava que a loja tinha um único usuário e que a senha dele
 * circulava entre as pessoas que precisavam trabalhar — o pior dos dois mundos,
 * porque ninguém pode ser removido sem trocar a senha de todos.
 *
 * Todo usuário criado aqui tem acesso total, como o dono. Foi decisão do dono
 * da loja, e vale saber o que ela implica: qualquer um deles pode ver as
 * credenciais das integrações, gerar chave de API — que hoje dá acesso a CPF de
 * cliente — e criar outros usuários. É acesso de confiança total, não de
 * funcionário. Se um dia precisar de níveis, a coluna `role` já existe.
 */
function usuarioParaApi(r: Row, euId: number): Record<string, unknown> {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    active: Boolean(r.active),
    lastLoginAt: iso(r.last_login_at),
    createdAt: iso(r.created_at),
    // Quem é você na lista. A tela usa isso para não oferecer botão que a rota
    // vai recusar (desativar a si mesmo) — o servidor recusa de todo jeito.
    isYou: Number(r.id) === euId,
  };
}

async function listaDeUsuarios(euId: number): Promise<Record<string, unknown>[]> {
  const rows = await q.all(
    `SELECT id, name, email, active, last_login_at, created_at
       FROM admin_users ORDER BY active DESC, name ASC`,
  );
  return rows.map((r) => usuarioParaApi(r, euId));
}

// GET /api/admin/users
adminRoutes.get('/users', h(async (req, res) => {
  const eu = await requireAdmin(req);
  jsonOk(res, { users: await listaDeUsuarios(eu.id) });
}));

// POST /api/admin/users — cria um acesso ao painel
adminRoutes.post('/users', h(async (req, res) => {
  const eu = await requireAdmin(req);
  const b = body(req);

  const nome = nomeValido(bodyStr(b, 'name', '', 160));
  if (nome === '') fail('Informe o nome da pessoa (pelo menos 2 letras).', 422, 'invalid_name');

  const email = normalizarEmail(bodyStr(b, 'email', '', 190));
  if (!emailValido(email)) fail('Informe um e-mail válido.', 422, 'invalid_email');

  const senha = typeof b.password === 'string' ? b.password : '';
  const problema = problemaNaSenha(senha, email);
  if (problema !== '') fail(problema, 422, 'invalid_password');

  const jaExiste = await q.one('SELECT id, active FROM admin_users WHERE email = ?', [email]);
  if (jaExiste !== null) {
    // Mensagem diferente para conta desativada: sem isso, o dono cria de novo,
    // recebe "já existe" e não descobre que a conta está ali, só desligada.
    fail(
      Boolean(jaExiste.active)
        ? 'Já existe um usuário com este e-mail.'
        : 'Já existe um usuário com este e-mail, desativado. Reative-o em vez de criar outro.',
      409,
      'email_taken',
    );
  }

  await q.run(
    'INSERT INTO admin_users (name, email, password_hash, role, active) VALUES (?,?,?,?,1)',
    [nome, email, await hashPassword(senha), 'admin'],
  );
  // O id vem de uma consulta, e não de `lastId()`: no pool cada chamada pode
  // pegar outra conexão, e `LAST_INSERT_ID()` é por conexão — devolveria o id
  // de um insert de outra requisição.
  const criado = await q.one('SELECT id FROM admin_users WHERE email = ?', [email]);

  jsonOk(res, {
    ok: true,
    id: String(criado?.id ?? ''),
    users: await listaDeUsuarios(eu.id),
  }, 201);
}));

/**
 * PATCH /api/admin/users/:id — nome, e-mail, ativar/desativar e senha.
 *
 * A senha do PRÓPRIO usuário não passa por aqui: trocar a sua exige a atual
 * (rota /me/password). Aqui é o caso "esqueci a senha do João" — quem já tem
 * acesso total ao painel define uma nova para ele.
 */
adminRoutes.patch('/users/:id', h(async (req, res) => {
  const eu = await requireAdmin(req);
  const alvoId = Number(req.params.id);
  if (!Number.isInteger(alvoId) || alvoId <= 0) fail('Usuário não encontrado.', 404, 'not_found');

  const alvo = await q.one('SELECT * FROM admin_users WHERE id = ?', [alvoId]);
  if (alvo === null) fail('Usuário não encontrado.', 404, 'not_found');

  const b = body(req);
  const campos: string[] = [];
  const valores: unknown[] = [];

  if (b.name !== undefined) {
    const nome = nomeValido(bodyStr(b, 'name', '', 160));
    if (nome === '') fail('Informe o nome da pessoa (pelo menos 2 letras).', 422, 'invalid_name');
    campos.push('name = ?');
    valores.push(nome);
  }

  if (b.email !== undefined) {
    const email = normalizarEmail(bodyStr(b, 'email', '', 190));
    if (!emailValido(email)) fail('Informe um e-mail válido.', 422, 'invalid_email');
    const outro = await q.one('SELECT id FROM admin_users WHERE email = ? AND id <> ?', [email, alvoId]);
    if (outro !== null) fail('Já existe um usuário com este e-mail.', 409, 'email_taken');
    campos.push('email = ?');
    valores.push(email);
  }

  if (b.password !== undefined) {
    if (alvoId === eu.id) {
      fail(
        'Para trocar a sua própria senha, informe a senha atual (use "Trocar minha senha").',
        422,
        'own_password',
      );
    }
    const senha = typeof b.password === 'string' ? b.password : '';
    const problema = problemaNaSenha(senha, String(alvo.email));
    if (problema !== '') fail(problema, 422, 'invalid_password');
    campos.push('password_hash = ?');
    valores.push(await hashPassword(senha));
  }

  if (b.active !== undefined) {
    const ativar = bodyBool(b, 'active', true);
    if (!ativar) {
      const n = await q.one('SELECT COUNT(*) AS n FROM admin_users WHERE active = 1');
      const motivo = motivoParaNaoDesativar({
        alvoId,
        atorId: eu.id,
        ativasAgora: Number(n?.n ?? 0),
      });
      if (motivo !== '') fail(motivo, 422, 'would_lock_out');
    }
    campos.push('active = ?');
    valores.push(ativar ? 1 : 0);
  }

  if (campos.length === 0) fail('Nada para alterar.', 422, 'nothing_to_update');

  valores.push(alvoId);
  await q.run(`UPDATE admin_users SET ${campos.join(', ')} WHERE id = ?`, valores);
  jsonOk(res, { ok: true, users: await listaDeUsuarios(eu.id) });
}));

/**
 * PUT /api/admin/me/password — trocar a própria senha.
 *
 * Exige a senha atual mesmo com a sessão aberta: sem isso, um notebook
 * desbloqueado por dois minutos vira uma conta roubada em definitivo.
 */
adminRoutes.put('/me/password', h(async (req, res) => {
  const eu = await requireAdmin(req);
  const b = body(req);

  const atual = typeof b.currentPassword === 'string' ? b.currentPassword : '';
  const nova = typeof b.newPassword === 'string' ? b.newPassword : '';

  const row = await q.one('SELECT password_hash FROM admin_users WHERE id = ?', [eu.id]);
  if (row === null) fail('Sessão inválida. Entre de novo.', 401, 'unauthenticated');

  await assertLoginAllowed(req, 'admin', eu.email);
  const confere = await verifyPassword(atual, String(row.password_hash));
  await recordLoginAttempt(req, 'admin', eu.email, confere);
  if (!confere) fail('A senha atual está incorreta.', 401, 'invalid_credentials');

  const problema = problemaNaSenha(nova, eu.email);
  if (problema !== '') fail(problema, 422, 'invalid_password');
  if (atual === nova) fail('A nova senha é igual à atual.', 422, 'same_password');

  await q.run('UPDATE admin_users SET password_hash = ? WHERE id = ?', [await hashPassword(nova), eu.id]);
  jsonOk(res, { ok: true });
}));

/** Aceita apenas http(s), caminho local e data URLs de imagem raster — espelha o safeUrl.ts do front. */
export function safeImageUrl(url: string): boolean {
  if (/^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon);base64,/i.test(url)) return true;
  if (/^\/[^/]/.test(url)) return true; // caminho local: /produtos/foo.jpg
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
