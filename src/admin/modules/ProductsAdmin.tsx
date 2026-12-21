/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, X, ImagePlus, EyeOff, RotateCcw,
  ChevronLeft, ChevronRight, Star, FolderX, FolderInput, Lock,
} from 'lucide-react';
import { MenuCategory, Product } from '../../types';
import { useAdmin } from '../AdminContext';
import { fotosAusentes, uploadImagem } from '../store';
import { brl, Card, Btn, ConfirmDialog, Field, inputCls } from '../ui';
import { safeImageSrc } from '../../utils/safeUrl';
import {
  CadeadoDoCampo, CAMPOS_SENSIVEIS, camposEditados, PainelDeTravas, rotuloDoCampo, SeloDeTravas,
  TravasNoEditor,
} from './TravasDoErp';

const blank = (): Product => ({
  id: '',
  name: '',
  category: 'piramides',
  categoryLabel: 'Pirâmides',
  description: '',
  price: 0,
  stock: 0,
  image: '',
  weight: 0,
  weightLabel: '',
  sku: '',
});

interface ProductsAdminProps {
  /**
   * Abre a tela já mostrando só os produtos sem categoria.
   *
   * Quem liga isto é o aviso em Categorias do ERP, para o caso que nenhuma
   * amarração resolve: produto que chegou sem `categoryCode`. Mandar a pessoa
   * "procurar em Produtos" não funcionaria — a busca daqui é por nome, e os
   * nomes são justamente o que ela não sabe.
   */
  apenasSemCategoria?: boolean;
  /**
   * Abre a tela mostrando só os produtos de uma categoria (e, se vier, de uma
   * subcategoria dela) — inclusive os que estão fora da vitrine.
   *
   * Quem liga isto é a tela Vitrine das Categorias. Ela dizia "1 produto"
   * numa subcategoria que a loja mostrava vazia, e não havia como descobrir
   * QUAL: era um produto fora da vitrine, que a busca por nome não acha se a
   * pessoa não sabe o nome.
   */
  categoriaInicial?: { category: string; subcategory: string | null } | null;
}

export default function ProductsAdmin({
  apenasSemCategoria = false, categoriaInicial = null,
}: ProductsAdminProps) {
  const {
    state, upsertProduct, deleteProduct, moverProdutosParaCategoria,
    liberarTravasDoProduto, liberarTravasEmMassa, travarCamposEmMassa,
  } = useAdmin();
  const [confirming, setConfirming] = useState<Product | null>(null);
  const [apagando, setApagando] = useState<Product | null>(null);
  /*
   * Quem está em pedido que ainda vale não pode ser apagado — a tela precisa
   * saber antes de oferecer o botão, para não prometer o que a rota vai
   * recusar. Pedido cancelado não conta, então cancelar libera.
   */
  const presos = useMemo(
    () => new Set(state.productsWithActiveOrders),
    [state.productsWithActiveOrders],
  );
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [soSemCategoria, setSoSemCategoria] = useState(apenasSemCategoria);
  const [marcados, setMarcados] = useState<string[]>([]);
  /*
   * Travas do ERP: a tela que solta em massa, e o filtro da lista por campo
   * travado ('*' = qualquer campo; '' = sem filtro). O filtro existe para a
   * pessoa conferir QUAIS produtos vai liberar antes de liberar — "147 nomes
   * travados" não diz se foram renomeados de propósito.
   */
  const [vendoTravas, setVendoTravas] = useState(false);
  const [filtroTrava, setFiltroTrava] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState(categoriaInicial);
  /*
   * O resultado do lote vive AQUI, e não dentro da barra.
   *
   * A barra some quando a seleção é limpa — que é exatamente o que acontece
   * depois de aplicar. Com a mensagem dentro dela, mover nove produtos
   * esvaziava a tela sem dizer nada, e o que a pessoa via era uma lista vazia
   * logo depois de clicar: a leitura natural é que algo quebrou.
   */
  const [aviso, setAviso] = useState('');

  /*
   * Fotos que o catálogo usa e o servidor não tem mais.
   *
   * A falha era invisível: o banco guarda `/midia/abc.png`, o arquivo some do
   * disco, e a tela mostra um quadrado cinza. Pior, o pedido do arquivo voltava
   * HTTP 200 com a página da loja, então nem na aba de rede dava para ver.
   * Quem cadastrou conclui que o upload não funciona e sobe tudo de novo — o
   * que não resolve, se a pasta continuar sendo apagada a cada publicação.
   */
  const [semArquivo, setSemArquivo] = useState<{
    ausentes: number; referenciadas: number; pasta: string; duravel: boolean;
  } | null>(null);

  useEffect(() => {
    let vivo = true;
    fotosAusentes()
      .then((r) => { if (vivo) setSemArquivo(r); })
      // Silencioso de propósito: é um aviso, e falhar ao buscá-lo não pode
      // encher a tela de produtos de erro.
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  /*
   * Produto sem categoria é invisível na loja, e era invisível TAMBÉM aqui:
   * a única ferramenta desta tela era a busca por nome, e quem precisa achar
   * esses produtos não conhece o nome de nenhum deles — foi o ERP que os
   * mandou. O filtro é o que torna a lista alcançável.
   */
  const semCategoria = useMemo(
    () => state.products.filter((p) => String(p.category ?? '') === ''),
    [state.products],
  );

  const comTrava = useMemo(
    () => state.products.filter((p) => (p.lockedFields ?? []).length > 0),
    [state.products],
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const base = soSemCategoria ? semCategoria : state.products;
    return base.filter((p) => {
      if (filtroCategoria !== null) {
        if (p.category !== filtroCategoria.category) return false;
        if (filtroCategoria.subcategory !== null
          && (p.subcategory ?? '') !== filtroCategoria.subcategory) return false;
      }
      if (filtroTrava !== '') {
        const travas = p.lockedFields ?? [];
        if (filtroTrava === '*' ? travas.length === 0 : !travas.includes(filtroTrava)) return false;
      }
      return p.name.toLowerCase().includes(q) || p.categoryLabel.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [state.products, semCategoria, soSemCategoria, query, filtroTrava, filtroCategoria]);

  /*
   * A seleção guarda IDS, e não produtos.
   *
   * Depois de mover um lote, a lista inteira é substituída pela resposta do
   * servidor: objetos novos, com as categorias já certas. Guardar os objetos
   * deixaria a barra mostrando o estado velho — e, pior, reaplicaria a ação
   * sobre cópias que já não existem.
   */
  const marcadosVisiveis = useMemo(
    () => filtered.filter((p) => marcados.includes(p.id)),
    [filtered, marcados],
  );
  const todosMarcados = filtered.length > 0 && marcadosVisiveis.length === filtered.length;

  const alternar = (id: string) => {
    setAviso('');
    setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  };
  const alternarTodos = () => {
    setAviso('');
    const ids = filtered.map((p) => p.id);
    setMarcados((m) => (todosMarcados ? m.filter((x) => !ids.includes(x)) : [...new Set([...m, ...ids])]));
  };

  const save = (p: Product) => {
    const toSave: Product = {
      ...p,
      id: p.id || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `prod-${Date.now()}`,
    };
    /*
     * Produto que já existe vai com a lista do que foi editado na tela; o
     * servidor grava e trava só esses campos. `editing` é o produto como estava
     * quando o editor abriu — a régua da comparação. Produto novo vai inteiro.
     */
    const original = editing !== null && editing.id !== '' ? editing : null;
    void upsertProduct(toSave, original === null ? undefined : camposEditados(original, toSave));
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, categoria ou SKU"
            className={`${inputCls} pl-9`}
          />
        </div>
        {/*
          O botão só aparece quando existe o que mostrar. Um filtro permanente
          marcando "0 sem categoria" é ruído; quando ele aparece, é porque há
          produto fora da vitrine, e aí o número já é a informação.
        */}
        {(semCategoria.length > 0 || soSemCategoria) && (
          <Btn
            variant={soSemCategoria ? 'primary' : 'ghost'}
            onClick={() => setSoSemCategoria((v) => !v)}
          >
            <FolderX size={16} />
            {soSemCategoria
              ? `Mostrando ${semCategoria.length} sem categoria`
              : `${semCategoria.length} sem categoria`}
          </Btn>
        )}
        {/*
          Como o de "sem categoria": só aparece quando há o que mostrar. O
          número é a informação — e é a porta para ver e soltar as travas.
        */}
        {comTrava.length > 0 && (
          <Btn variant="ghost" onClick={() => setVendoTravas(true)} title="Ver e soltar os campos que não seguem o ERP">
            <Lock size={16} />
            Travas do ERP ({comTrava.length})
          </Btn>
        )}
        <Btn onClick={() => setEditing(blank())}><Plus size={16} /> Novo produto</Btn>
      </div>

      {filtroCategoria !== null && (() => {
        const cat = state.menu.find((c) => c.id === filtroCategoria.category)
          ?? (state.allCategories ?? []).find((c) => c.id === filtroCategoria.category);
        const sub = filtroCategoria.subcategory === null
          ? null
          : (state.allCategories ?? [])
            .find((c) => c.id === filtroCategoria.category)?.subcategories
            ?.find((s) => s.id === filtroCategoria.subcategory);
        const fora = filtered.filter((p) => p.active === false).length;
        return (
          <div
            id="category-filter-banner"
            className="flex items-center justify-between gap-3 flex-wrap text-xs text-gray-800 bg-primary-blue/5 border border-primary-blue/20 rounded-xl px-4 py-3 leading-relaxed"
          >
            <span>
              Mostrando <b>{filtered.length}</b> produto(s) de{' '}
              <b>{cat?.name ?? filtroCategoria.category}</b>
              {filtroCategoria.subcategory !== null && (
                <> › <b>{sub?.name ?? filtroCategoria.subcategory}</b></>
              )}
              {fora > 0 && <>, sendo <b>{fora} fora da vitrine</b> (a loja não mostra)</>}.
              {filtered.length > 0 && ' Para tirá-los daqui, marque-os e mova para outra categoria.'}
            </span>
            <Btn variant="ghost" onClick={() => setFiltroCategoria(null)}>Ver todos os produtos</Btn>
          </div>
        );
      })()}

      {filtroTrava !== '' && (
        <div
          id="locks-filter-banner"
          className="flex items-center justify-between gap-3 flex-wrap text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed"
        >
          <span>
            Mostrando <b>{filtered.length}</b> produto(s) com{' '}
            {filtroTrava === '*'
              ? <b>algum campo travado</b>
              : <>o campo <b>{rotuloDoCampo(filtroTrava)}</b> travado</>}
            {' '}contra o ERP. Para liberar só alguns, marque-os e abra <b>Travas do ERP</b>.
          </span>
          <Btn variant="ghost" onClick={() => setFiltroTrava('')}>Ver todos os produtos</Btn>
        </div>
      )}

      {soSemCategoria && semCategoria.length > 0 && (
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
          <b>Estes produtos não aparecem na vitrine.</b> Marque os que vão para a mesma categoria e
          use a barra que aparece — ou, se eles vieram do ERP com um código de categoria, resolva de
          uma vez em <b>Categorias do ERP</b>, que amarra o código e libera todos juntos.
        </div>
      )}

      {/*
        Dois avisos, e não um.
        Dizer a mesma coisa nos dois casos foi um erro caro de leitura: com a
        pasta já segura, o aviso mandava arrumar algo que estava arrumado, e a
        conclusão foi "não resolveu". A ação é oposta em cada caso.
      */}
      {semArquivo !== null && semArquivo.ausentes > 0 && (
        semArquivo.duravel ? (
          <div className="text-xs leading-relaxed text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <b>
              {semArquivo.ausentes} de {semArquivo.referenciadas} foto(s) precisam ser enviadas
              de novo.
            </b>{' '}
            O produto guarda o endereço da imagem, mas o arquivo não está na pasta
            <code className="mx-1 font-mono">{semArquivo.pasta}</code> — por isso a miniatura
            aparece em branco aqui e na loja. Essa pasta fica <b>fora</b> da aplicação e as
            publicações não a alcançam: o que você subir a partir de agora fica. Estas aqui se
            perderam antes disso, e só voltam sendo enviadas outra vez.
          </div>
        ) : (
          <div className="text-xs leading-relaxed text-red-900 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <b>
              {semArquivo.ausentes} de {semArquivo.referenciadas} foto(s) não estão no servidor —
              e as próximas também vão sumir.
            </b>{' '}
            A pasta <code className="mx-1 font-mono">{semArquivo.pasta}</code> está dentro do
            diretório que a hospedagem substitui a cada publicação. Enquanto ela não mudar, toda
            foto enviada some na próxima vez que o site for publicado. Aponte
            <code className="mx-1 font-mono">MIDIA_DIR</code> para um caminho absoluto fora da
            aplicação <b>antes</b> de reenviar qualquer coisa.
          </div>
        )
      )}

      {aviso !== '' && (
        <div className="flex items-center justify-between gap-3 flex-wrap text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <span>{aviso}</span>
          {/*
            O caminho de volta.
            Depois de arrumar os últimos, o filtro continua ligado e a lista
            fica vazia — sem este botão a tela vira um beco: uma tabela sem
            nada e nenhum jeito óbvio de sair dela.
          */}
          {soSemCategoria && semCategoria.length === 0 && (
            <Btn variant="ghost" onClick={() => { setSoSemCategoria(false); setAviso(''); }}>
              Ver todos os produtos
            </Btn>
          )}
        </div>
      )}

      {marcados.length > 0 && (
        <BarraDeCategoria
          quantos={marcados.length}
          menu={state.menu}
          onLimpar={() => setMarcados([])}
          onMover={async (categoria, sub) => {
            const n = await moverProdutosParaCategoria(marcados, categoria, sub);
            const nome = state.menu.find((c) => c.id === categoria)?.name ?? categoria;
            setAviso(`${n} produto(s) movidos para "${nome}". Já aparecem na vitrine.`);
            setMarcados([]);
            return n;
          }}
        />
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 uppercase tracking-wider border-b border-gray-100 bg-gray-50/50">
                <th className="py-3 pl-4 pr-0 w-10">
                  {/*
                    Marca tudo o que o FILTRO está mostrando, e não o catálogo
                    inteiro. É a diferença entre "os 51 sem categoria" e "os
                    1.400 produtos" — e a segunda leitura, num clique de
                    cabeçalho, seria um estrago difícil de desfazer.
                  */}
                  <input
                    type="checkbox"
                    checked={todosMarcados}
                    onChange={alternarTodos}
                    disabled={filtered.length === 0}
                    title={todosMarcados ? 'Desmarcar os desta lista' : 'Marcar os desta lista'}
                    className="w-4 h-4 rounded border-gray-300 text-primary-blue focus:ring-primary-blue/30 cursor-pointer"
                  />
                </th>
                {/*
                  Produto leva a sobra da linha: o nome completo é o que a
                  pessoa usa para saber em qual produto está mexendo, e as
                  outras colunas cabem no conteúdo delas.
                */}
                <th className="py-3 px-4 font-semibold w-full">Produto</th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">Categoria</th>
                <th className="py-3 px-4 font-semibold text-center">Estoque</th>
                <th className="py-3 px-4 font-semibold text-right">Preço</th>
                <th className="py-3 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  className={`border-b border-gray-50 hover:bg-gray-50/50 ${
                    p.active === false ? 'bg-gray-50/60' : ''
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-0">
                    <input
                      type="checkbox"
                      checked={marcados.includes(p.id)}
                      onChange={() => alternar(p.id)}
                      className="w-4 h-4 rounded border-gray-300 text-primary-blue focus:ring-primary-blue/30 cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {p.image
                          // lazy: a listagem tem dezenas de miniaturas remotas; carregar
                          // apenas as visíveis faz a tabela aparecer preenchida de imediato.
                          ? <img src={safeImageSrc(p.image)} alt="" loading="lazy" decoding="async" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                          : <span className="text-[9px] text-gray-300">s/ img</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          {/*
                            O nome quebra em linha em vez de ser cortado: antes
                            havia `truncate max-w-[260px]`, e a pessoa tinha de
                            abrir o produto só para ler o nome inteiro na hora
                            de subir as fotos.
                          */}
                          <p
                            title={p.name}
                            className={`font-semibold break-words ${
                              p.active === false ? 'text-gray-400' : 'text-gray-800'
                            }`}
                          >
                            {p.name}
                          </p>
                          {/*
                            Sem este selo, "excluir" parecia não fazer nada: o
                            produto saía da vitrine e continuava na lista, igual
                            aos outros.
                          */}
                          {p.active === false && (
                            <span className="text-[10px] font-bold bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 mt-0.5">
                              fora da vitrine
                            </span>
                          )}
                          <SeloDeTravas campos={p.lockedFields} />
                        </div>
                        <p className="text-[11px] text-gray-400 font-mono">{p.sku || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-gray-600">{p.categoryLabel}</td>
                  <td className="py-2.5 px-4 text-center">
                    {(() => {
                      const s = p.stock ?? 0;
                      const cls = s === 0 ? 'bg-red-100 text-red-600' : s <= 5 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700';
                      return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${cls}`}>{s} un.</span>;
                    })()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold">{brl(p.price)}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditing(p)} className="p-2 text-gray-400 hover:text-primary-blue rounded-lg hover:bg-gray-100" title="Editar">
                        <Pencil size={15} />
                      </button>
                      {p.active === false ? (
                        <button
                          onClick={() => void upsertProduct({ ...p, active: true }, ['active'])}
                          className="p-2 text-gray-400 hover:text-emerald-600 rounded-lg hover:bg-gray-100"
                          title="Colocar de volta na vitrine"
                        >
                          <RotateCcw size={15} />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirming(p)}
                          className="p-2 text-gray-400 hover:text-brand-red rounded-lg hover:bg-gray-100"
                          title="Tirar da vitrine"
                        >
                          <EyeOff size={15} />
                        </button>
                      )}
                      {/*
                        Apagar de vez só aparece para quem já está fora da
                        vitrine: é o segundo passo de uma decisão, não uma
                        alternativa ao primeiro clique.
                      */}
                      {p.active === false && (
                        <button
                          onClick={() => setApagando(p)}
                          className="p-2 text-gray-400 hover:text-brand-red rounded-lg hover:bg-gray-100"
                          title={presos.has(p.id)
                            ? 'Não dá para apagar: o produto está em pedidos que ainda valem'
                            : 'Apagar em definitivo'}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-gray-400 text-sm">
                  {soSemCategoria && semCategoria.length === 0
                    ? 'Nenhum produto sem categoria — está tudo na vitrine.'
                    : 'Nenhum produto encontrado.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <ProductEditor
          initial={editing}
          menu={state.menu}
          onCancel={() => setEditing(null)}
          onSave={save}
          onLiberarTravas={(campos) => liberarTravasDoProduto(editing.id, campos)}
          onTravarCampo={async (campo) => { await travarCamposEmMassa([editing.id], [campo]); }}
        />
      )}

      {vendoTravas && (
        <PainelDeTravas
          products={state.products}
          marcados={marcados}
          onLiberar={liberarTravasEmMassa}
          onTravar={travarCamposEmMassa}
          onVer={(campo) => { setFiltroTrava(campo); setAviso(''); setVendoTravas(false); }}
          onFechar={() => setVendoTravas(false)}
        />
      )}

      {confirming && (
        <ConfirmDialog
          title="Tirar da vitrine"
          message={
            `“${confirming.name}” deixa de aparecer na loja, mas continua nesta lista, marcado `
            + 'como "fora da vitrine" — dá para colocar de volta a qualquer momento.\n\n'
            + 'Os pedidos já feitos continuam mostrando o item normalmente.'
          }
          confirmLabel="Tirar da vitrine"
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            void deleteProduct(confirming.id);
            setConfirming(null);
          }}
        />
      )}

      {apagando && (
        <ConfirmDialog
          title={presos.has(apagando.id) ? 'Ainda não dá para apagar' : 'Apagar em definitivo'}
          /*
           * A recusa diz o que fazer para sair dela.
           *
           * O texto anterior era um beco sem saída: afirmava que o produto "só
           * pode ficar fora da vitrine", sem dizer que cancelar os pedidos
           * resolve — e a razão que dava era falsa, porque o pedido guarda
           * cópia própria do item e não fica sem nada.
           */
          message={
            presos.has(apagando.id)
              ? `“${apagando.name}” está em pedidos que ainda valem, e sair dos relatórios no meio `
                + 'de uma venda em andamento atrapalha.\n\n'
                + 'Cancele esses pedidos em Pedidos (ou apague os de teste) e volte aqui — aí o '
                + 'botão libera. Os pedidos continuam mostrando o item de qualquer forma: eles '
                + 'guardam o nome e o preço do dia da compra.'
              : `“${apagando.name}” será apagado do banco e não volta. Nenhum pedido que ainda vale `
                + 'depende dele.'
          }
          confirmLabel={presos.has(apagando.id) ? 'Entendi' : 'Apagar'}
          danger={!presos.has(apagando.id)}
          onCancel={() => setApagando(null)}
          onConfirm={() => {
            if (!presos.has(apagando.id)) void deleteProduct(apagando.id, true);
            setApagando(null);
          }}
        />
      )}
    </div>
  );
}

/**
 * A barra que move os produtos marcados para uma categoria.
 *
 * Nasceu de um caso concreto: 51 produtos chegaram do ERP sem destino, e a
 * única saída era abrir um por um — abrir, escolher, salvar, fechar,
 * cinquenta e uma vezes. É o tipo de trabalho que ninguém termina, e por isso
 * a loja fica com produto invisível por semanas.
 *
 * A barra aparece só com algo marcado, e some ao terminar. Um painel com uma
 * faixa de ação permanente ensina a ignorá-la.
 */
function BarraDeCategoria({ quantos, menu, onLimpar, onMover }: {
  quantos: number;
  menu: MenuCategory[];
  onLimpar: () => void;
  onMover: (categoria: string, subcategoria: string | null) => Promise<number>;
}) {
  const [categoria, setCategoria] = useState('');
  const [sub, setSub] = useState('');
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState('');

  const subcategorias = useMemo(
    () => menu.find((c) => c.id === categoria)?.subcategories ?? [],
    [menu, categoria],
  );

  /*
   * O `inputCls` do painel é `w-full`, o que aqui jogaria os botões para a
   * linha de baixo e faria a barra parecer um formulário. Numa barra de ação,
   * escolher e aplicar precisam ficar lado a lado.
   */
  const seletorCls =
    'border border-gray-200 rounded-lg py-2.5 px-3 text-sm bg-white focus:outline-none '
    + 'focus:ring-2 focus:ring-primary-blue/20 focus:border-primary-blue';

  const mover = async () => {
    setErro('');
    setRodando(true);
    try {
      await onMover(categoria, sub === '' ? null : sub);
      setCategoria('');
      setSub('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível mover os produtos.');
    } finally {
      setRodando(false);
    }
  };

  return (
    <div className="rounded-xl border border-primary-blue/20 bg-primary-blue/5 px-4 py-3">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-primary-blue">
          <FolderInput size={16} /> {quantos} selecionado(s)
        </span>

        <select
          value={categoria}
          onChange={(e) => { setCategoria(e.target.value); setSub(''); }}
          className={`${seletorCls} min-w-[190px]`}
        >
          <option value="">Mover para…</option>
          {/* `featured` fica de fora: Promoções e Novidades são vitrines, não
              categorias de catálogo — produto não "mora" nelas. */}
          {menu.filter((c) => !c.featured).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {subcategorias.length > 0 && (
          <select
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            className={`${seletorCls} min-w-[170px]`}
          >
            <option value="">— sem subcategoria —</option>
            {subcategorias.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        )}

        <Btn disabled={categoria === '' || rodando} onClick={() => void mover()}>
          {rodando ? 'Movendo…' : 'Aplicar'}
        </Btn>
        <Btn variant="ghost" onClick={onLimpar}>Limpar seleção</Btn>
      </div>

      {/*
        O aviso é curto e fica sempre, não só na primeira vez.
        Quem arruma categoria à mão precisa saber que o ERP continua mandando
        nesse campo — senão, no dia em que o produto voltar para outro lugar, a
        conclusão é "o painel não salvou".
      */}
      <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
        Isto resolve agora, mas <b>não trava contra o ERP</b>: se ele mandar depois um
        <code className="mx-1">categoryCode</code> para estes produtos, a categoria dele vale.
        Para fixar um produto de vez, edite-o e salve — aí o campo passa a resistir.
      </p>

      {erro !== '' && (
        <p className="mt-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}
    </div>
  );
}

function ProductEditor({ initial, menu, onCancel, onSave, onLiberarTravas, onTravarCampo }: {
  initial: Product; menu: MenuCategory[]; onCancel: () => void; onSave: (p: Product) => void;
  /** Solta travas do produto (`null` = todas) e devolve as que restaram. */
  onLiberarTravas: (campos: string[] | null) => Promise<string[]>;
  /** Trava um campo à mão, sem editar o valor. */
  onTravarCampo: (campo: string) => Promise<void>;
}) {
  const [p, setP] = useState<Product>(initial);
  const set = (patch: Partial<Product>) => setP((cur) => ({ ...cur, ...patch }));

  /*
   * As travas vivem fora de `p`: soltar uma é uma ação imediata no servidor, e
   * não uma edição do formulário — não pode depender de "Salvar", nem ser
   * desfeita por "Cancelar" só na aparência.
   */
  const [travas, setTravas] = useState<string[]>(initial.lockedFields ?? []);
  const [erroDeTrava, setErroDeTrava] = useState('');

  const travarCampo = async (campo: string) => {
    await onTravarCampo(campo);
    setTravas((t) => (t.includes(campo) ? t : [...t, campo]));
  };

  /** O cadeado ao lado do campo. Produto novo ainda não tem o que travar. */
  const cadeado = (campo: string): React.ReactNode => (
    initial.id === '' ? undefined : (
      <CadeadoDoCampo
        campo={campo}
        travas={travas}
        onMudar={async (c, travar) => {
          setErroDeTrava('');
          try {
            if (travar) await travarCampo(c);
            else setTravas(await onLiberarTravas([c]));
          } catch (e) {
            setErroDeTrava(e instanceof Error ? e.message : 'Não foi possível mudar a trava. Tente de novo.');
          }
        }}
      />
    )
  );

  /*
   * Estoque, preço, peso e "na vitrine" costumam vir do ERP. Salvar uma
   * alteração neles trava o campo — e estoque travado sem querer é loja
   * vendendo sem saldo. Antes de gravar, o painel diz o que vai travar e
   * pergunta. Campo que já estava travado não pergunta de novo.
   */
  const [vaiTravar, setVaiTravar] = useState<string[] | null>(null);
  const sensiveisEditados = (): string[] => (
    initial.id === ''
      ? []
      : camposEditados(initial, p).filter((c) => CAMPOS_SENSIVEIS.includes(c) && !travas.includes(c))
  );

  /*
   * Quantas fotos ainda estão subindo.
   *
   * O formulário precisa saber disso. Antes não sabia: dava para clicar em
   * Salvar com o envio em curso, o produto gravava sem a foto, e a URL chegava
   * depois — para um formulário já fechado. Quem fazia isso via a foto sumir, e
   * ao repetir dava certo, porque na segunda vez o arquivo já estava no
   * servidor e a resposta vinha em milissegundos: o nome do arquivo é o hash do
   * conteúdo, então mandar a mesma foto de novo não grava nada.
   */
  const [enviandoFotos, setEnviandoFotos] = useState(0);

  const subcategorias = useMemo(
    () => menu.find((c) => c.id === p.category)?.subcategories ?? [],
    [menu, p.category],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h3 className="font-bold text-gray-800">{initial.id ? 'Editar produto' : 'Novo produto'}</h3>
          <button onClick={onCancel} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"><X size={18} /></button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // Cinto e suspensório: o botão já está desabilitado, mas Enter num
            // campo de texto também envia o formulário.
            if (enviandoFotos > 0) return;
            const novos = sensiveisEditados();
            if (novos.length > 0) { setVaiTravar(novos); return; }
            onSave(p);
          }}
          className="p-6 space-y-4"
        >
          {initial.id !== '' && (
            <TravasNoEditor
              campos={travas}
              onLiberar={async (campos) => { setTravas(await onLiberarTravas(campos)); }}
              onTravar={travarCampo}
            />
          )}
          {erroDeTrava !== '' && <p className="text-xs text-brand-red font-medium">{erroDeTrava}</p>}

          <Field label="Nome" extra={cadeado('name')}>
            <input required value={p.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} />
          </Field>

          {/*
            Todas as categorias aparecem.
            O filtro anterior mostrava só as que TÊM subcategoria — era um jeito
            de esconder "Destaques" e "Novidades", que são vitrines e não
            categorias de catálogo. O efeito colateral apareceu quando a árvore
            passou a vir do ERP: a maioria das categorias de lá não tem filhas,
            e sumiram todas do seletor. Agora o filtro é pelo que essas duas
            realmente são — entradas de vitrine, marcadas com `featured`.
          */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Categoria" extra={cadeado('category')}>
              <select
                value={p.category}
                onChange={(e) => {
                  const cat = menu.find((c) => c.id === e.target.value);
                  set({
                    category: e.target.value,
                    categoryLabel: cat?.name ?? e.target.value,
                    // Trocar de categoria invalida a subcategoria: a antiga não
                    // pertence à nova, e deixá-la gravada colocaria o produto
                    // numa seção que não existe.
                    subcategory: undefined,
                  });
                }}
                className={inputCls}
              >
                <option value="">— sem categoria (fica fora da vitrine) —</option>
                {menu.filter((c) => !c.featured).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Subcategoria" extra={cadeado('subcategory')}>
              <select
                value={p.subcategory ?? ''}
                onChange={(e) => set({ subcategory: e.target.value || undefined })}
                className={inputCls}
                disabled={subcategorias.length === 0}
              >
                <option value="">
                  {subcategorias.length === 0 ? '— esta categoria não tem —' : '— nenhuma —'}
                </option>
                {subcategorias.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.name}</option>
                ))}
              </select>
            </Field>
          </div>

          {/*
            Produto sem categoria não aparece na vitrine. Sem este aviso, salvar
            um cadastro novo sem escolher categoria produz um produto invisível
            e silencioso — o mesmo tipo de falha que o ERP já provocava.
          */}
          {(p.category ?? '') === '' && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 -mt-2">
              Sem categoria, este produto <b>não aparece na vitrine</b> — nem no menu, nem na
              listagem. Escolha uma acima para ele entrar na loja.
            </p>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Field label="SKU" extra={cadeado('sku')}>
              <input value={p.sku} onChange={(e) => set({ sku: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Tag (aparece como selo na vitrine)" extra={cadeado('tag')}>
              <input value={p.tag ?? ''} placeholder="DESTAQUE, NOVIDADE, OFERTA"
                onChange={(e) => set({ tag: e.target.value || undefined })} className={inputCls} />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Field label="Preço (R$)" extra={cadeado('price')}>
              <input type="number" step="0.01" min="0" required value={p.price}
                onChange={(e) => set({ price: parseFloat(e.target.value) || 0 })} className={inputCls} />
            </Field>
            <Field label="Preço antigo" extra={cadeado('oldPrice')}>
              <input type="number" step="0.01" min="0" value={p.oldPrice ?? ''}
                onChange={(e) => set({ oldPrice: e.target.value ? parseFloat(e.target.value) : undefined })} className={inputCls} />
            </Field>
            {/*
              Estoque aceita fração porque o ERP manda o saldo assim. Arredondar
              aqui faria a loja e o ERP discordarem em silêncio.
            */}
            <Field label="Estoque" extra={cadeado('stock')}>
              <input type="number" step="0.001" min="0" value={p.stock ?? 0}
                onChange={(e) => set({ stock: parseFloat(e.target.value) || 0 })} className={inputCls} />
            </Field>
          </div>

          <EditorDeFotos
            cover={p.image}
            images={p.images ?? []}
            onChange={(cover, images) => set({ image: cover, images })}
            onEnviando={setEnviandoFotos}
          />

          <div className="grid grid-cols-2 gap-4">
            {/*
              Peso e medida eram um campo só, de texto — e o frete tentava
              achar o peso no meio da frase. Peso vazio não dá erro: a cotação
              cai num padrão de 500 g por item, o que é silencioso e caro. Por
              isso o aviso abaixo do campo, e não só no manual.
            */}
            <Field label="Peso da peça (kg) — usado no frete" extra={cadeado('weight')}>
              <input type="number" step="0.001" min="0" value={p.weight ?? 0}
                onChange={(e) => set({ weight: parseFloat(e.target.value) || 0 })} className={inputCls} />
            </Field>
            <Field label="Medida/formato (aparece na vitrine)" extra={cadeado('weightLabel')}>
              <input value={p.weightLabel ?? ''} placeholder="Base 15cm · cobre"
                onChange={(e) => set({ weightLabel: e.target.value })} className={inputCls} />
            </Field>
          </div>

          {(p.weight ?? 0) <= 0 && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 -mt-2">
              Sem peso, o frete deste produto é cotado com <b>500 g</b> por unidade — o valor sai
              errado sem dar nenhum erro, e a diferença sai do seu bolso.
            </p>
          )}

          {/*
            Caixa de envio. Três campos numa linha, também no celular: são
            números curtos, e lado a lado a pessoa lê "A × L × C" de uma vez.
          */}
          <fieldset id="product-box" className="space-y-2">
            <legend className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Caixa de envio (cm)
            </legend>
            <div className="grid grid-cols-3 gap-3">
              {([['height', 'Altura'], ['width', 'Largura'], ['length', 'Compr.']] as const).map(([campo, rotulo]) => (
                <Field key={campo} label={rotulo} extra={cadeado(campo)}>
                  <input
                    id={`product-${campo}`}
                    type="number" step="0.01" min="0" max="1000" inputMode="decimal"
                    value={p[campo] ?? 0}
                    onChange={(e) => set({ [campo]: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className={inputCls}
                  />
                </Field>
              ))}
            </div>
            <p className="text-[11px] text-gray-500">
              Medidas da <b>embalagem</b>, não da peça: é a caixa que a transportadora mede.
              Deixe em zero se não souber — a cotação usa as medidas mínimas de postagem.
              {Math.max(p.height ?? 0, p.width ?? 0, p.length ?? 0) > 100 && (
                <span className="block mt-1 text-amber-700 font-semibold">
                  Um lado passa de 100 cm: os Correios não aceitam, e a caixa só vai por transportadora.
                </span>
              )}
            </p>
          </fieldset>

          {/*
            Prazo de fabricação.

            A transportadora conta o prazo a partir da postagem; ela não sabe
            que a peça ainda vai ser produzida. Este número é somado ao prazo
            do frete em tudo que o cliente lê. O texto de ajuda diz o efeito
            na vitrine porque "dias extras" sozinho não deixa claro que o
            cliente VÊ o número — e é isso que faz a pessoa preencher certo.
          */}
          <Field label="Prazo de fabricação (dias úteis) — somado ao prazo do frete" extra={cadeado('productionDays')}>
            <input
              id="product-production-days"
              type="number" step="1" min="0" max="365" inputMode="numeric"
              value={p.productionDays ?? 0}
              onChange={(e) => set({
                productionDays: Math.min(365, Math.max(0, Math.ceil(parseFloat(e.target.value) || 0))),
              })}
              className={inputCls}
            />
          </Field>
          <p className="text-[11px] text-gray-500 -mt-2">
            {(p.productionDays ?? 0) > 0 ? (
              <>
                A vitrine avisa que a peça é de fabricação própria e soma{' '}
                <b>{p.productionDays} {p.productionDays === 1 ? 'dia útil' : 'dias úteis'}</b> ao
                prazo de entrega, na página do produto, na sacola e no checkout.
              </>
            ) : (
              <>Deixe <b>0</b> para pronta entrega. Use para peças produzidas depois da venda.</>
            )}
          </p>

          <Field label="Descrição curta (aparece na listagem)" extra={cadeado('description')}>
            <textarea value={p.description} onChange={(e) => set({ description: e.target.value })} rows={2} className={inputCls} />
          </Field>

          {/*
            A página do produto já mostrava este texto quando ele existia — só
            que não havia como escrevê-lo pelo painel, então ele só entrava pelo
            ERP.
          */}
          <Field label="Descrição completa (aparece na página do produto)" extra={cadeado('longDescription')}>
            <textarea value={p.longDescription ?? ''} rows={5} className={inputCls}
              placeholder="Materiais, medidas, modo de uso, história da peça…"
              onChange={(e) => set({ longDescription: e.target.value || undefined })} />
          </Field>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={p.highlight === true}
              onChange={(e) => set({ highlight: e.target.checked || undefined })}
              className="w-4 h-4 accent-primary-blue"
            />
            <span className="text-sm text-gray-700">
              Destacar na home
              <span className="text-gray-400"> — entra nos trilhos de destaque da vitrine</span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 flex-wrap">
            {enviandoFotos > 0 && (
              <span className="text-[11px] text-primary-blue font-medium mr-auto">
                Espere o envio da(s) foto(s) terminar — salvar agora gravaria o produto sem ela(s).
              </span>
            )}
            <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
            <Btn type="submit" disabled={enviandoFotos > 0}>Salvar</Btn>
          </div>
        </form>
      </div>

      {vaiTravar !== null && (
        <ConfirmDialog
          title="Este campo vai parar de seguir o ERP"
          message={
            `Você alterou ${vaiTravar.map((c) => `"${rotuloDoCampo(c)}"`).join(', ')}. `
            + (vaiTravar.length === 1 ? 'Esse campo costuma vir do ERP.' : 'Esses campos costumam vir do ERP.')
            + '\n\nAo salvar, o valor daqui passa a valer e o que o ERP enviar para '
            + (vaiTravar.length === 1 ? 'ele' : 'eles') + ' neste produto é ignorado'
            + (vaiTravar.includes('stock') ? ' — inclusive o saldo de estoque, que deixa de acompanhar as vendas e entradas do ERP' : '')
            + '.\n\nDá para desfazer depois, no cadeado ao lado do campo.'
          }
          confirmLabel="Salvar e travar"
          danger={false}
          onCancel={() => setVaiTravar(null)}
          onConfirm={() => { setVaiTravar(null); onSave(p); }}
        />
      )}
    </div>
  );
}

/**
 * Fotos do produto: capa e galeria, numa lista só.
 *
 * A primeira foto É a capa. Modelar como "capa + galeria" em dois controles
 * separados obrigaria quem cadastra a entender a diferença e a mover arquivo
 * de um lado para o outro; uma lista ordenada onde a primeira posição tem um
 * nome resolve igual e explica sozinha.
 */
function EditorDeFotos({ cover, images, onChange, onEnviando }: {
  cover: string;
  images: string[];
  onChange: (cover: string, images: string[]) => void;
  /** Avisa o formulário que há envio em curso, para ele travar o Salvar. */
  onEnviando?: (quantas: number) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(0);
  const [url, setUrl] = useState('');

  // A capa é a posição 0. Vazia não entra: uma lista com buraco no meio
  // desalinharia as ações de mover.
  const fotos = [cover, ...images].filter((f) => f !== '');
  const aplicar = (lista: string[]) => onChange(lista[0] ?? '', lista.slice(1));

  /*
   * A lista ATUAL, e não a que existia quando o envio começou.
   *
   * `fotos` é calculada na renderização. Entre escolher o arquivo e a resposta
   * do servidor chegam segundos, e nesse intervalo a lista pode ter mudado —
   * outra foto que terminou antes, uma URL colada, uma remoção. Montar o
   * resultado em cima da cópia velha desfazia essas mudanças sem avisar.
   */
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;

  const marcarEnvio = (delta: number) => {
    setEnviando((n) => {
      const novo = Math.max(0, n + delta);
      onEnviando?.(novo);
      return novo;
    });
  };

  // Formulário fechado no meio do envio não pode deixar o Salvar travado.
  useEffect(() => () => onEnviando?.(0), []);

  const MAX = 12;

  const enviarArquivos = async (arquivos: FileList | File[] | null | undefined) => {
    if (!arquivos) return;
    const lista = Array.from(arquivos);
    if (lista.length === 0) return;

    setErro('');
    const aceitas: string[] = [];

    for (const file of lista) {
      if (fotosRef.current.length >= MAX) {
        setErro(`Máximo de ${MAX} fotos por produto.`);
        break;
      }
      if (!file.type.startsWith('image/')) { setErro('Selecione arquivos de imagem.'); continue; }
      if (file.size > 2 * 1024 * 1024) {
        setErro(`"${file.name}" tem mais de 2 MB. Reduza a imagem antes de enviar.`);
        continue;
      }

      marcarEnvio(1);
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
          reader.readAsDataURL(file);
        });
        /*
         * O servidor devolve uma URL curta. É ela que vai para o produto — a
         * data URL fica só neste envio e nunca chega ao banco.
         */
        const { url: salva } = await uploadImagem(dataUrl);
        aceitas.push(salva);
        /*
         * Entra na lista assim que chega, e não no fim do lote.
         *
         * Com cinco fotos, esperar a última para mostrar qualquer uma deixa a
         * tela parada por vários segundos — e se uma falhar no meio, as que já
         * tinham subido se perdiam junto.
         */
        aplicar([...fotosRef.current, salva]);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Falha ao enviar a imagem.');
      } finally {
        marcarEnvio(-1);
      }
    }
  };

  const adicionarUrl = () => {
    const v = url.trim();
    if (v === '') return;
    if (!safeImageSrc(v)) { setErro('URL de imagem inválida (use http ou https).'); return; }
    if (fotos.length >= MAX) { setErro(`Máximo de ${MAX} fotos por produto.`); return; }
    setErro('');
    aplicar([...fotos, v]);
    setUrl('');
  };

  const mover = (de: number, para: number) => {
    if (para < 0 || para >= fotos.length) return;
    const lista = [...fotos];
    const [f] = lista.splice(de, 1);
    lista.splice(para, 0, f);
    aplicar(lista);
  };

  return (
    <Field label="Fotos do produto">
      <div className="space-y-3">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void enviarArquivos(e.dataTransfer.files); }}
          className="grid grid-cols-4 sm:grid-cols-6 gap-2"
        >
          {fotos.map((foto, i) => (
            <div
              key={`${foto}-${i}`}
              className={`relative group aspect-square rounded-xl border overflow-hidden bg-gray-50 ${
                i === 0 ? 'border-primary-blue ring-2 ring-primary-blue/20' : 'border-gray-200'
              }`}
            >
              <img
                src={safeImageSrc(foto)}
                alt=""
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
              {i === 0 && (
                <span className="absolute top-1 left-1 text-[9px] font-bold bg-primary-blue text-white px-1.5 py-0.5 rounded">
                  CAPA
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-center gap-0.5 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity py-1">
                <button type="button" title="Mover para a esquerda" onClick={() => mover(i, i - 1)}
                  className="text-white/80 hover:text-white px-1 disabled:opacity-30" disabled={i === 0}>
                  <ChevronLeft size={13} />
                </button>
                <button type="button" title="Usar como capa" onClick={() => mover(i, 0)}
                  className="text-white/80 hover:text-white px-1 disabled:opacity-30" disabled={i === 0}>
                  <Star size={13} />
                </button>
                <button type="button" title="Remover"
                  onClick={() => aplicar(fotos.filter((_, j) => j !== i))}
                  className="text-white/80 hover:text-brand-red px-1">
                  <Trash2 size={13} />
                </button>
                <button type="button" title="Mover para a direita" onClick={() => mover(i, i + 1)}
                  className="text-white/80 hover:text-white px-1 disabled:opacity-30"
                  disabled={i === fotos.length - 1}>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-gray-200 hover:border-primary-blue bg-gray-50 flex flex-col items-center justify-center gap-1 text-gray-300 hover:text-primary-blue transition-colors"
            title="Clique, ou arraste arquivos aqui"
          >
            <ImagePlus size={20} />
            <span className="text-[9px] font-bold">ADICIONAR</span>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { void enviarArquivos(e.target.files); e.target.value = ''; }}
        />

        <div className="flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarUrl(); } }}
            placeholder="ou cole uma URL: https://..."
            className={`${inputCls} text-xs`}
          />
          <Btn variant="ghost" onClick={adicionarUrl}>Adicionar</Btn>
        </div>

        {enviando > 0 && (
          <p className="text-[11px] text-primary-blue font-medium">
            Enviando {enviando} imagem(ns)…
          </p>
        )}
        {erro !== '' && <p className="text-[11px] text-brand-red font-medium">{erro}</p>}
        <p className="text-[11px] text-gray-400">
          A primeira foto é a capa — é ela que aparece na listagem e no carrinho. PNG, JPG ou WEBP,
          até 2 MB cada, no máximo {MAX}.
        </p>
      </div>
    </Field>
  );
}

