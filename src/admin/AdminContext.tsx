/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Estado do painel administrativo.
 *
 * As telas continuam chamando `upsertProduct(...)`, `setOrderStatus(...)` e
 * companhia como antes. O que mudou por baixo: cada ação agora fala com a API,
 * atualiza a tela na hora (resposta otimista) e, se o servidor recusar,
 * recarrega o estado e mostra o erro — em vez de gravar no localStorage e
 * fingir que deu certo.
 */

import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import { Banners, Product } from '../types';
import {
  AdminState, Order, OrderStatus, Coupon, StoreSettings, IntegrationConfig,
  IntegrationId, AbandonedStatus, RecoveryConfig, Webhook, ShippingConfig, PanelUser,
  ProdutosParados,
} from './types';
import * as store from './store';

interface AdminContextValue {
  state: AdminState;
  loading: boolean;
  /** Última falha de gravação, para a tela avisar o operador. */
  error: string | null;
  clearError: () => void;
  refresh: () => Promise<void>;

  /**
   * `editedFields`: os campos em que a pessoa mexeu na tela. Com ele o servidor
   * grava e trava só esses, e não devolve os demais ao valor antigo da lista.
   */
  upsertProduct: (p: Product, editedFields?: string[]) => Promise<void>;

  /**
   * "Voltar a seguir o ERP": solta travas de um produto (`fields` nulo = todas).
   * O valor atual fica como está até o ERP enviar de novo.
   */
  liberarTravasDoProduto: (id: string, fields: string[] | null) => Promise<string[]>;

  /**
   * O mesmo, em massa: `ids` nulo = catálogo inteiro. Devolve quantos produtos
   * tiveram trava solta de fato.
   */
  liberarTravasEmMassa: (ids: string[] | null, fields: string[] | null) => Promise<number>;
  /** Trava campos à mão nos produtos dados. Devolve quantos ganharam trava. */
  travarCamposEmMassa: (ids: string[], fields: string[]) => Promise<number>;
  deleteProduct: (id: string, definitivo?: boolean) => Promise<void>;
  setOrderStatus: (id: string, status: OrderStatus, cancelReason?: string) => Promise<void>;
  updateCategoryShowcase: (
    id: string,
    patch: {
      image?: string; blurb?: string; home?: boolean; position?: number; groupId?: string;
      name?: string;
    },
  ) => Promise<void>;
  /** Renomeia uma subcategoria. O id dela (o endereço) não muda. */
  renameSubcategory: (category: string, sub: string, name: string) => Promise<void>;
  createCategory: (name: string) => Promise<void>;
  /** Grava os banners da home e devolve o que ficou gravado. */
  saveBanners: (banners: Banners) => Promise<Banners>;
  deleteCategory: (id: string) => Promise<void>;
  /** Apaga uma subcategoria vazia; o servidor recusa se houver algo dentro. */
  deleteSubcategory: (category: string, sub: string) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  upsertCoupon: (c: Coupon) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  updateIntegration: (id: IntegrationId, patch: Partial<IntegrationConfig>) => Promise<void>;
  testIntegration: (id: IntegrationId) => Promise<{ ok: boolean; message: string }>;
  setCartStatus: (id: string, status: AbandonedStatus) => Promise<void>;
  sendCartReminder: (id: string) => Promise<{ ok: boolean; message: string }>;
  updateRecovery: (patch: Partial<RecoveryConfig>) => Promise<void>;
  createApiKey: (name: string) => Promise<string>;
  revokeApiKey: (id: string) => Promise<void>;
  deleteApiKey: (id: string) => Promise<void>;
  addWebhook: (w: Omit<Webhook, 'id'>) => Promise<void>;
  removeWebhook: (id: string) => Promise<void>;
  updateShipping: (patch: Partial<ShippingConfig>) => Promise<void>;

  /**
   * As ações de usuário NÃO usam resposta otimista, e isso é deliberado.
   *
   * No resto do painel, mostrar a mudança antes da confirmação custa pouco: se
   * o servidor recusar, o estado recarrega e o operador tenta de novo. Aqui a
   * mudança é sobre quem consegue entrar. Uma tela que mostra "usuário criado"
   * antes da confirmação convida o dono a fechar o navegador e passar uma senha
   * que não existe — e a descobrir isso pela pessoa que não conseguiu entrar.
   * Então estas quatro esperam o servidor e propagam o erro para quem chamou.
   */
  createPanelUser: (input: { name: string; email: string; password: string }) => Promise<void>;
  renamePanelUser: (id: string, patch: { name?: string; email?: string }) => Promise<void>;
  setPanelUserActive: (id: string, active: boolean) => Promise<void>;
  resetPanelUserPassword: (id: string, password: string) => Promise<void>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;

  /**
   * Amarra um código de categoria do ERP à árvore da loja. `null` desamarra.
   * Devolve quantos produtos represados entraram na vitrine com a amarração.
   */
  linkErpCategory: (
    code: string, category: string | null, subcategory: string | null,
  ) => Promise<number>;

  /**
   * Cria na loja a categoria que falta para um código do ERP e amarra.
   * Devolve onde ela nasceu e quantos produtos entraram na vitrine.
   */
  criarDestinoDoCodigo: (code: string) => Promise<{
    dentroDe: string; released: number; subcategory: string | null;
  }>;
  /** Desfaz a criação acima. Devolve o nome do que foi apagado, ou ''. */
  desfazerDestinoDoCodigo: (code: string) => Promise<string>;

  /**
   * Grava o grupo de variações inteiro. Devolve o id (o slug, que é a URL).
   */
  saveProductGroup: (id: string, grupo: Record<string, unknown>) => Promise<string>;
  /** Desfaz o agrupamento. Devolve quantos produtos voltaram a ser cards soltos. */
  deleteProductGroup: (id: string) => Promise<number>;
  /** Tira produtos da fila de conferência. Devolve quantos foram publicados. */
  publishProducts: (ids: string[]) => Promise<number>;

  /**
   * Move vários produtos para uma categoria de uma vez. Devolve quantos foram
   * alterados. Não trava a categoria contra o ERP — ver o comentário na rota.
   */
  moverProdutosParaCategoria: (
    ids: string[], category: string, subcategory: string | null,
  ) => Promise<number>;

  /**
   * Quais produtos estão fora da vitrine, agrupados pelo motivo. Sob demanda:
   * a contagem cabe no estado do painel, a lista não.
   */
  fetchProdutosParados: () => Promise<ProdutosParados>;

  /**
   * Aplica agora a categoria de um código que já está amarrado, para os
   * produtos que ficaram para trás. Devolve quantos entraram na vitrine.
   */
  reaplicarCodigoDoErp: (code: string) => Promise<number>;

  /**
   * Registra um código que veio em produto e nunca veio como categoria, para
   * ele poder ser amarrado. Devolve quantos produtos passam a depender só da
   * amarração.
   */
  registrarCodigoDoErp: (code: string, name: string) => Promise<number>;

  /**
   * Substitui a árvore da loja por uma cópia da do ERP. Destrutivo — a tela
   * confirma antes. Recarrega o estado inteiro: o menu inteiro mudou.
   */
  espelharCategoriasDoErp: () => Promise<{
    categorias: number; subcategorias: number; amarrados: number;
    orfaos: number; apagadas: number; warnings: string[];
  }>;
}

const Ctx = createContext<AdminContextValue | null>(null);

/** Estado vazio, exibido enquanto a primeira carga não chega. */
const EMPTY: AdminState = {
  menu: [],
  products: [], orders: [], customers: [], coupons: [],
  settings: {
    name: '', email: '', phone: '', whatsapp: '',
    pixDiscountPct: 0,
    pixMinOrder: 0,
    payments: { card: true, pix: true, boleto: true },
  },
  integrations: {} as AdminState['integrations'],
  abandonedCarts: [], recovery: { enabled: false, delayMinutes: 60, message: '', couponCode: '' },
  apiKeys: [], webhooks: [], users: [],
  erpCategories: [], productsWithoutCategory: 0, productsWithActiveOrders: [],
  productGroups: [], productsPendingGroup: 0,
  shipping: {
    defaultPrice: 0, perState: {}, cepRanges: [],
    freeShipping: { enabled: false, minOrder: 0, states: [] },
  },
};

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const fresh = await store.loadState();
      if (alive.current) setState(fresh);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : 'Falha ao carregar os dados.');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /**
   * Aplica a mudança na tela imediatamente e envia ao servidor. Se o servidor
   * recusar, desfaz recarregando o estado real — nunca deixa a tela mostrar
   * algo que não foi gravado.
   */
  const mutate = useCallback(
    async (optimistic: (s: AdminState) => AdminState, call: () => Promise<unknown>) => {
      setError(null);
      setState(optimistic);
      try {
        await call();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
      } finally {
        await refresh();
      }
    },
    [refresh],
  );

  /** Grava a lista de usuários que a rota devolveu, sem tocar no resto. */
  const aplicarUsuarios = useCallback((users: PanelUser[]) => {
    if (alive.current) setState((s) => ({ ...s, users }));
  }, []);

  const value = useMemo<AdminContextValue>(
    () => ({
      state,
      loading,
      error,
      clearError: () => setError(null),
      refresh,

      upsertProduct: (p, editedFields) =>
        mutate(
          (s) => ({
            ...s,
            products: s.products.some((x) => x.id === p.id)
              ? s.products.map((x) => (x.id === p.id ? p : x))
              : [p, ...s.products],
          }),
          () => store.upsertProduct(p, editedFields),
        ),

      liberarTravasDoProduto: async (id, fields) => {
        const r = await store.liberarTravasDoProduto(id, fields);
        if (alive.current) {
          setState((s) => ({
            ...s,
            products: s.products.map((x) => (
              x.id === id ? { ...x, lockedFields: r.lockedFields } : x
            )),
          }));
        }
        return r.lockedFields;
      },

      liberarTravasEmMassa: async (ids, fields) => {
        const r = await store.liberarTravasEmMassa(ids, fields);
        if (alive.current) setState((s) => ({ ...s, products: r.products }));
        return r.released;
      },

      travarCamposEmMassa: async (ids, fields) => {
        const r = await store.travarCamposEmMassa(ids, fields);
        if (alive.current) setState((s) => ({ ...s, products: r.products }));
        return r.locked;
      },

      /*
       * A resposta otimista precisa mostrar o que REALMENTE vai acontecer.
       *
       * Antes ela tirava a linha da lista em qualquer caso. Como a exclusão
       * padrão é suave e o painel lista também os inativos, o `refresh()`
       * seguinte trazia o produto de volta: a linha piscava e voltava, e a
       * leitura óbvia de quem clicou era "o botão não funciona". Ele
       * funcionava; a tela é que contava outra história.
       */
      deleteProduct: (id, definitivo = false) =>
        mutate(
          (s) => ({
            ...s,
            products: definitivo
              ? s.products.filter((x) => x.id !== id)
              : s.products.map((x) => (x.id === id ? { ...x, active: false } : x)),
          }),
          () => store.deleteProduct(id, definitivo),
        ),

      /*
       * A vitrine da categoria muda na tela ANTES da ida ao servidor.
       *
       * A pessoa está trocando fotos e marcando caixinhas em sequência; esperar
       * a resposta a cada clique faria a tela parecer travada. O servidor
       * devolve a lista inteira, e o `refresh()` seguinte reconcilia.
       */
      updateCategoryShowcase: (id, patch) =>
        mutate(
          (s) => ({
            ...s,
            allCategories: (s.allCategories ?? []).map((c) => (c.id === id
              ? { ...c, ...patch, groupId: patch.groupId === undefined
                  ? c.groupId
                  : (patch.groupId === '' ? null : patch.groupId) }
              : c)),
            menu: s.menu.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          }),
          () => store.updateCategoryShowcase(id, patch).then(() => undefined),
        ),

      /*
       * Criar e apagar categoria geral NÃO mexem na tela por conta própria.
       *
       * As duas mudam a árvore inteira — quem estava dentro volta ao topo, o
       * slug é decidido pelo servidor —, e adivinhar o resultado aqui daria uma
       * tela momentaneamente diferente do banco. O `refresh()` do `mutate`
       * resolve com a verdade.
       */
      createCategory: (name) => mutate((s) => s, () => store.createCategory(name).then(() => undefined)),
      saveBanners: async (banners) => {
        const r = await store.saveBanners(banners);
        if (alive.current) setState((s) => ({ ...s, banners: r.banners }));
        return r.banners;
      },
      deleteCategory: (id) => mutate((s) => s, () => store.deleteCategory(id)),
      deleteSubcategory: (category, sub) =>
        mutate((s) => s, () => store.deleteSubcategory(category, sub)),
      renameSubcategory: (category, sub, name) =>
        mutate((s) => s, () => store.renameSubcategory(category, sub, name)),

      setOrderStatus: (id, status, cancelReason = '') =>
        mutate(
          (s) => ({
            ...s,
            orders: s.orders.map((o: Order) => (o.id === id
              ? { ...o, status, cancelReason: cancelReason || o.cancelReason }
              : o)),
          }),
          () => store.setOrderStatus(id, status, cancelReason),
        ),

      /*
       * Apagar pedido tira a linha da lista E libera o produto.
       *
       * O segundo efeito é o que faz a tela não mentir: apagar o último pedido
       * que segurava um produto tem de destravar o botão de excluir dele na
       * mesma hora. Sem isso a pessoa apagaria o pedido, voltaria em Produtos e
       * encontraria a mesma recusa de antes, sem entender que já podia.
       */
      deleteOrder: (id) =>
        mutate(
          (s) => {
            const restantes = s.orders.filter((o: Order) => o.id !== id);
            const aindaPresos = new Set<string>();
            for (const o of restantes) {
              if (o.status === 'canceled') continue;
              for (const item of o.items) aindaPresos.add(item.productId);
            }
            return {
              ...s,
              orders: restantes,
              productsWithActiveOrders: s.productsWithActiveOrders
                .filter((pid) => aindaPresos.has(pid)),
            };
          },
          () => store.deleteOrder(id),
        ),

      upsertCoupon: (c) =>
        mutate(
          (s) => ({
            ...s,
            coupons: s.coupons.some((x) => x.id === c.id)
              ? s.coupons.map((x) => (x.id === c.id ? c : x))
              : [c, ...s.coupons],
          }),
          () => store.upsertCoupon(c),
        ),

      deleteCoupon: (id) =>
        mutate(
          (s) => ({ ...s, coupons: s.coupons.filter((x) => x.id !== id) }),
          () => store.deleteCoupon(id),
        ),

      updateSettings: (patch) =>
        mutate(
          (s) => ({ ...s, settings: { ...s.settings, ...patch } }),
          () => store.updateSettings(patch),
        ),

      updateShipping: (patch) =>
        mutate(
          (s) => ({ ...s, shipping: { ...s.shipping, ...patch } }),
          () => store.updateShipping(patch),
        ),

      updateRecovery: (patch) =>
        mutate(
          (s) => ({ ...s, recovery: { ...s.recovery, ...patch } }),
          () => store.updateRecovery(patch),
        ),

      updateIntegration: (id, patch) =>
        mutate(
          (s) => ({
            ...s,
            integrations: { ...s.integrations, [id]: { ...s.integrations[id], ...patch } },
          }),
          () => store.updateIntegration(id, patch),
        ),

      testIntegration: async (id) => {
        const result = await store.testIntegration(id);
        await refresh();
        return result;
      },

      setCartStatus: (id, status) =>
        mutate(
          (s) => ({
            ...s,
            abandonedCarts: s.abandonedCarts.map((c) => (c.id === id ? { ...c, status } : c)),
          }),
          () => store.setCartStatus(id, status),
        ),

      sendCartReminder: async (id) => {
        const result = await store.sendCartReminder(id);
        await refresh();
        return result;
      },

      createApiKey: async (name) => {
        const created = await store.createApiKey(name);
        await refresh();
        return created.token;
      },

      revokeApiKey: (id) =>
        mutate(
          (s) => ({
            ...s,
            apiKeys: s.apiKeys.map((k) => (k.id === id ? { ...k, revoked: true } : k)),
          }),
          () => store.revokeApiKey(id),
        ),

      deleteApiKey: (id) =>
        mutate(
          (s) => ({ ...s, apiKeys: s.apiKeys.filter((k) => k.id !== id) }),
          () => store.deleteApiKey(id),
        ),

      addWebhook: (w) => mutate((s) => s, () => store.addWebhook(w)),

      removeWebhook: (id) =>
        mutate(
          (s) => ({ ...s, webhooks: s.webhooks.filter((w) => w.id !== id) }),
          () => store.removeWebhook(id),
        ),

      // As rotas devolvem a lista já atualizada, então a tela não precisa
      // adivinhar o resultado nem esperar um /state inteiro para acertar.
      createPanelUser: async (input) => {
        const { users } = await store.createPanelUser(input);
        aplicarUsuarios(users);
      },

      renamePanelUser: async (id, patch) => {
        const { users } = await store.updatePanelUser(id, patch);
        aplicarUsuarios(users);
      },

      setPanelUserActive: async (id, active) => {
        const { users } = await store.updatePanelUser(id, { active });
        aplicarUsuarios(users);
      },

      resetPanelUserPassword: async (id, password) => {
        const { users } = await store.updatePanelUser(id, { password });
        aplicarUsuarios(users);
      },

      changeOwnPassword: (atual, nova) => store.changeOwnPassword(atual, nova),

      linkErpCategory: async (code, category, subcategory) => {
        const r = await store.linkErpCategory(code, category, subcategory);
        if (alive.current) {
          setState((s) => ({
            ...s,
            erpCategories: r.erpCategories,
            productsWithoutCategory: r.productsWithoutCategory,
          }));
        }
        // Quantos produtos entraram na vitrine com este clique — a tela avisa.
        return r.released;
      },

      criarDestinoDoCodigo: async (code) => {
        const r = await store.criarDestinoDoCodigo(code);
        if (alive.current) {
          setState((s) => ({
            ...s,
            // O menu entra junto: sem ele o seletor continuaria sem a
            // categoria recém-criada, e a tela pareceria não ter feito nada.
            menu: r.menu,
            erpCategories: r.erpCategories,
            productsWithoutCategory: r.productsWithoutCategory,
          }));
        }
        return { dentroDe: r.dentroDe, released: r.released, subcategory: r.subcategory };
      },

      desfazerDestinoDoCodigo: async (code) => {
        const r = await store.desfazerDestinoDoCodigo(code);
        if (alive.current) {
          setState((s) => ({
            ...s,
            menu: r.menu,
            erpCategories: r.erpCategories,
            productsWithoutCategory: r.productsWithoutCategory,
          }));
        }
        return r.apagou;
      },

      saveProductGroup: async (id, grupo) => {
        const r = await store.saveProductGroup(id, grupo);
        if (alive.current) {
          setState((s) => ({
            ...s,
            productGroups: r.productGroups,
            products: r.products,
            productsPendingGroup: r.productsPendingGroup,
          }));
        }
        return r.id;
      },

      deleteProductGroup: async (id) => {
        const r = await store.deleteProductGroup(id);
        if (alive.current) {
          setState((s) => ({
            ...s,
            productGroups: r.productGroups,
            products: r.products,
            productsPendingGroup: r.productsPendingGroup,
          }));
        }
        return r.released;
      },

      publishProducts: async (ids) => {
        const r = await store.publishProducts(ids);
        if (alive.current) {
          setState((s) => ({
            ...s,
            productGroups: r.productGroups,
            products: r.products,
            productsPendingGroup: r.productsPendingGroup,
          }));
        }
        return r.released;
      },

      moverProdutosParaCategoria: async (ids, category, subcategory) => {
        const r = await store.moverProdutosParaCategoria(ids, category, subcategory);
        if (alive.current) setState((s) => ({ ...s, products: r.products }));
        return r.updated;
      },

      fetchProdutosParados: () => store.fetchProdutosParados(),

      reaplicarCodigoDoErp: async (code) => {
        const r = await store.reaplicarCodigoDoErp(code);
        if (alive.current) {
          setState((s) => ({
            ...s,
            erpCategories: r.erpCategories,
            productsWithoutCategory: r.productsWithoutCategory,
          }));
        }
        /*
         * O produto mudou de categoria no banco, e `state.products` ficou
         * velho. Recarregar o estado inteiro aqui atrapalharia a leitura da
         * própria lista que a pessoa está olhando; a tela de Produtos busca o
         * estado ao ser aberta, então a divergência não sobrevive a um clique.
         */
        return r.released;
      },

      registrarCodigoDoErp: async (code, name) => {
        const r = await store.registrarCodigoDoErp(code, name);
        if (alive.current) {
          setState((s) => ({
            ...s,
            erpCategories: r.erpCategories,
            productsWithoutCategory: r.productsWithoutCategory,
          }));
        }
        return r.waiting;
      },

      espelharCategoriasDoErp: async () => {
        const r = await store.espelharCategoriasDoErp();
        // O menu, os produtos e as amarrações mudaram todos de uma vez: aqui
        // uma atualização parcial mentiria mais do que ajudaria.
        await refresh();
        return r;
      },
    }),
    [state, loading, error, mutate, refresh, aplicarUsuarios],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin(): AdminContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin precisa estar dentro de <AdminProvider>');
  return v;
}
