/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * A vitrine das categorias: foto, frase e quais aparecem na home.
 *
 * Esta tela nasceu de um defeito que ninguém tinha visto: a seção "Explore por
 * categoria" da home eram SEIS CARTÕES CRAVADOS no código — id, nome, frase e
 * foto fixos. Enquanto a loja tinha exatamente aquelas seis categorias,
 * funcionava. Quando ela passou a espelhar a árvore do ERP, os ids deixaram de
 * existir: os cartões continuavam bonitos e levavam a uma lista vazia.
 *
 * Nome e hierarquia continuam vindo do ERP. O que se edita aqui é só o que a
 * loja tem a dizer sobre a própria vitrine.
 */

import React, { useMemo, useState } from 'react';
import {
  Image as ImageIcon, Home, Loader2, Trash2, Upload, GripVertical, CornerDownRight, FolderPlus,
} from 'lucide-react';

import { useAdmin } from '../AdminContext';
import { uploadImagem } from '../store';
import { Btn, Card, ConfirmDialog, inputCls } from '../ui';
import { safeImageSrc } from '../../utils/safeUrl';

/** Uma categoria como a lista crua do painel a entrega. */
type CategoriaCrua = NonNullable<ReturnType<typeof useAdmin>['state']['allCategories']>[number];

/** 2 MB: o servidor aceita até 3, e a folga evita recusa por poucos bytes. */
const TAMANHO_MAXIMO = 2 * 1024 * 1024;

/** Uma subcategoria, com o que decide se ela pode ser apagada. */
interface SubcategoriaNaTela {
  id: string;
  name: string;
  /** Produtos dentro dela, contando os que estão fora da vitrine. */
  produtos: number;
  /** Códigos do ERP amarrados nela. */
  codigos: string[];
}

/**
 * As subcategorias de uma categoria, com a opção de apagar as vazias.
 *
 * Esta tela nem listava subcategoria: quando o ERP excluía uma categoria dele
 * e os produtos saíam, a subcategoria ficava no menu da loja para sempre,
 * levando a uma lista vazia, e só saía mexendo no banco.
 *
 * A lixeira só aparece na que pode mesmo ser apagada — vazia e sem código do
 * ERP amarrado. Nas outras, o texto diz o que falta; um botão que sempre
 * responde "não pode" ensina a pessoa a não clicar nele.
 */
function SubcategoriasDaCategoria({ subs, onApagar }: {
  subs: SubcategoriaNaTela[];
  onApagar: (s: SubcategoriaNaTela) => void;
}) {
  if (subs.length === 0) return null;
  return (
    <div className="pt-1">
      <p className="text-[11px] font-semibold text-gray-500 mb-1.5">
        Subcategorias ({subs.length})
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {subs.map((s) => {
          const vazia = s.produtos === 0;
          const podeApagar = vazia && s.codigos.length === 0;
          return (
            <li
              key={s.id}
              data-sub={s.id}
              className={`inline-flex items-center gap-1.5 text-xs rounded-full py-1 border ${
                podeApagar ? 'pl-2.5 pr-1' : 'px-2.5'
              } ${
                vazia
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-gray-50 border-gray-200 text-gray-700'
              }`}
            >
              <span className="font-semibold">{s.name}</span>
              <span className={vazia ? 'text-amber-700' : 'text-gray-400'}>
                {vazia ? 'vazia' : `${s.produtos}`}
                {vazia && s.codigos.length > 0 && ` · ERP ${s.codigos.join(', ')}`}
              </span>
              {podeApagar && (
                <button
                  type="button"
                  onClick={() => onApagar(s)}
                  title={`Apagar a subcategoria vazia "${s.name}"`}
                  aria-label={`Apagar a subcategoria vazia ${s.name}`}
                  className="p-1 rounded-full text-amber-700 hover:text-brand-red hover:bg-amber-100"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {subs.some((s) => s.produtos === 0 && s.codigos.length > 0) && (
        <p className="text-[11px] text-gray-400 mt-1.5">
          Subcategoria vazia com código do ERP amarrado: desamarre o código em{' '}
          <b>Categorias do ERP</b> para poder apagá-la.
        </p>
      )}
    </div>
  );
}

function LinhaDaCategoria({ categoria, grupos, membros, subs, onApagar, onApagarSub }: {
  categoria: CategoriaCrua;
  /** Categorias que podem receber outras dentro. */
  grupos: CategoriaCrua[];
  /** Quantas categorias estão dentro desta. */
  membros: number;
  subs: SubcategoriaNaTela[];
  onApagar: (c: CategoriaCrua) => void;
  onApagarSub: (c: CategoriaCrua, s: SubcategoriaNaTela) => void;
  key?: React.Key;
}) {
  const { updateCategoryShowcase } = useAdmin();
  const [frase, setFrase] = useState(categoria.blurb ?? '');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const gravar = (patch: Parameters<typeof updateCategoryShowcase>[1]) => {
    setErro('');
    void updateCategoryShowcase(categoria.id, patch).catch((e: unknown) => {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.');
    });
  };

  const escolherFoto = async (arquivo: File | undefined) => {
    if (arquivo === undefined) return;
    if (arquivo.size > TAMANHO_MAXIMO) {
      setErro(`A imagem tem ${Math.round(arquivo.size / 1024)} KB; o máximo é 2 MB.`);
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      /*
       * A foto sobe primeiro e vira URL; só a URL entra na categoria.
       *
       * É o mesmo caminho do produto, e pelo mesmo motivo: a imagem embutida
       * no corpo era cortada pelo tamanho da coluna e salvava quebrada, com
       * 200 na resposta e sem erro em lugar nenhum.
       */
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(String(leitor.result));
        leitor.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
        leitor.readAsDataURL(arquivo);
      });
      const { url } = await uploadImagem(dataUrl);
      await updateCategoryShowcase(categoria.id, { image: url });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao enviar a imagem.');
    } finally {
      setEnviando(false);
    }
  };

  const temFoto = (categoria.image ?? '') !== '';

  return (
    /*
      No celular o cartão EMPILHA: foto em cima, campos embaixo, na largura
      toda. Lado a lado, em 390 px, sobrava tão pouco para os campos que o
      nome da categoria aparecia cortado em uma letra e o seletor saía do
      cartão.
    */
    <div className="flex flex-wrap sm:flex-nowrap gap-3 sm:gap-4 p-4 bg-white rounded-2xl border border-gray-100 items-start">
      <GripVertical size={16} className="hidden sm:block text-gray-300 mt-8 flex-shrink-0" aria-hidden="true" />

      {/* Foto */}
      <div className="flex-shrink-0">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-gray-50 border border-gray-150 overflow-hidden flex items-center justify-center relative">
          {enviando ? (
            <Loader2 size={20} className="animate-spin text-gray-400" />
          ) : temFoto ? (
            <>
              {/*
                O ícone fica ATRÁS da foto. Se o arquivo não carregar — apagado
                do disco depois de cadastrado —, a miniatura some e sobra o
                ícone, em vez do retângulo quebrado que faria parecer defeito
                da tela.
              */}
              <ImageIcon size={22} className="text-gray-300 absolute" />
              <img
                src={safeImageSrc(categoria.image ?? '')}
                alt={categoria.name}
                className="w-full h-full object-cover relative"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </>
          ) : (
            <ImageIcon size={22} className="text-gray-300" />
          )}
        </div>
        <div className="flex gap-1.5 mt-2">
          <label className="flex-1 cursor-pointer text-[11px] font-semibold text-center py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
            <Upload size={11} className="inline mr-1" />
            {temFoto ? 'Trocar' : 'Enviar'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={(e) => void escolherFoto(e.target.files?.[0])}
            />
          </label>
          {temFoto && (
            <button
              onClick={() => gravar({ image: '' })}
              title="Tirar a foto"
              className="px-2 py-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-brand-red hover:bg-gray-50"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Nome, frase e destaque */}
      <div className="w-full sm:w-auto sm:flex-1 min-w-0 space-y-2.5">
        <div className="flex items-center justify-between gap-x-3 gap-y-1.5 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <p className="font-bold text-gray-800 truncate">{categoria.name}</p>
            {categoria.manual && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary-blue bg-primary-blue/10 px-1.5 py-0.5 rounded flex-shrink-0">
                criada aqui
              </span>
            )}
            {/*
              Apagar só aparece para as criadas aqui. Categoria do ERP voltaria
              na próxima sincronização, e o botão teria prometido o que não se
              cumpre.
            */}
            {categoria.manual && (
              <button
                onClick={() => onApagar(categoria)}
                title="Apagar esta categoria geral"
                className="p-1 rounded text-gray-300 hover:text-brand-red flex-shrink-0"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
          {/*
            "Mostrar na home" é por categoria, e não uma lista fixa de seis:
            com dezenas de categorias vindas do ERP, quem escolhe quais merecem
            a home é quem conhece a loja.
          */}
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 flex-shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={categoria.home ?? false}
              onChange={(e) => gravar({ home: e.target.checked })}
              className="accent-primary-blue w-4 h-4"
            />
            <Home size={13} className={categoria.home ? 'text-primary-blue' : 'text-gray-300'} />
            Mostrar na home
          </label>
        </div>

        <input
          value={frase}
          onChange={(e) => setFrase(e.target.value)}
          onBlur={() => { if (frase !== (categoria.blurb ?? '')) gravar({ blurb: frase }); }}
          maxLength={160}
          placeholder="Frase curta — ex.: Cobre, cristal e veludo azul"
          className={inputCls}
        />

        {/*
          O seletor de categoria geral é o coração desta tela.

          O ERP manda "Pirâmides de Cristal", "de Madeira" e "de Impressão 3D"
          soltas, no mesmo nível. Aqui a loja as pendura numa "Pirâmides" —
          e nenhum produto se move: cada um continua na categoria do ERP, e é
          a navegação que passa a somar os filhos.
        */}
        {membros === 0 && (
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <CornerDownRight size={13} className="text-gray-400 flex-shrink-0" />
            Dentro de
            <select
              value={categoria.groupId ?? ''}
              onChange={(e) => gravar({ groupId: e.target.value })}
              className="text-xs border border-gray-200 rounded-lg py-1.5 px-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/20 max-w-[220px] min-w-0 flex-1"
            >
              <option value="">— nenhuma (fica no topo) —</option>
              {grupos
                .filter((g) => g.id !== categoria.id)
                .map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
        )}

        <p className="text-[11px] text-gray-400">
          {membros > 0
            ? `Categoria geral · ${membros} categoria(s) dentro`
            : categoria.groupId
              ? `Dentro de “${grupos.find((g) => g.id === categoria.groupId)?.name ?? '?'}”`
              : 'No primeiro nível'}
          {' · '}
          {temFoto ? 'com foto' : 'sem foto — a home mostra um fundo liso'}
        </p>

        <SubcategoriasDaCategoria subs={subs} onApagar={(s) => onApagarSub(categoria, s)} />

        {erro !== '' && <p className="text-xs text-brand-red">{erro}</p>}
      </div>
    </div>
  );
}

export default function VitrineCategoriasAdmin() {
  const { state, createCategory, deleteCategory, deleteSubcategory } = useAdmin();
  const [busca, setBusca] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [criando, setCriando] = useState(false);
  const [apagando, setApagando] = useState<CategoriaCrua | null>(null);
  const [apagandoSub, setApagandoSub] = useState<
    { categoria: CategoriaCrua; sub: SubcategoriaNaTela } | null
  >(null);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState('');
  const [erroSub, setErroSub] = useState('');

  /*
   * O que cada subcategoria tem dentro. Conta TODO produto, inclusive o que
   * está fora da vitrine — é a mesma conta que o servidor faz para recusar.
   * A tela só decide se mostra a lixeira; quem garante é o servidor.
   */
  const subsPorCategoria = useMemo(() => {
    const produtos = new Map<string, number>();
    for (const p of state.products) {
      if (!p.subcategory) continue;
      const chave = `${p.category}/${p.subcategory}`;
      produtos.set(chave, (produtos.get(chave) ?? 0) + 1);
    }
    const codigos = new Map<string, string[]>();
    for (const c of state.erpCategories ?? []) {
      if (c.category === null || c.subcategory === null) continue;
      const chave = `${c.category}/${c.subcategory}`;
      codigos.set(chave, [...(codigos.get(chave) ?? []), c.code]);
    }
    const m = new Map<string, SubcategoriaNaTela[]>();
    for (const c of state.allCategories ?? []) {
      m.set(c.id, (c.subcategories ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        produtos: produtos.get(`${c.id}/${s.id}`) ?? 0,
        codigos: codigos.get(`${c.id}/${s.id}`) ?? [],
      })));
    }
    return m;
  }, [state.products, state.erpCategories, state.allCategories]);

  /*
   * A lista CRUA, e não o `menu`.
   *
   * O menu já vem agrupado: as categorias penduradas dentro de outra não
   * aparecem no topo. Esta tela precisa de todas, senão a única forma de
   * desagrupar alguma seria mexendo no banco.
   */
  const todas = useMemo(
    () => (state.allCategories ?? []).filter((c) => !c.featured),
    [state.allCategories],
  );

  /** Quantas categorias estão dentro de cada uma. */
  const contagem = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of todas) {
      if (c.groupId) m.set(c.groupId, (m.get(c.groupId) ?? 0) + 1);
    }
    return m;
  }, [todas]);

  /*
   * Quem pode receber outras dentro: só quem está no primeiro nível.
   *
   * Um grupo dentro de um grupo seria um nível a mais que a vitrine não
   * desenha, e os filhos sumiriam do menu sem aviso.
   */
  const grupos = useMemo(() => todas.filter((c) => c.groupId === null), [todas]);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    // A busca olha também as subcategorias: quem procura "Porta Retratos"
    // para apagar não sabe (nem deveria precisar saber) em qual categoria está.
    if (termo !== '') {
      return todas.filter((c) => c.name.toLowerCase().includes(termo)
        || (c.subcategories ?? []).some((s) => s.name.toLowerCase().includes(termo)));
    }
    /*
     * Sem busca, a lista sai na ORDEM DA ÁRVORE: cada categoria geral seguida
     * das que estão dentro dela. Uma lista alfabética separaria "Pirâmides" das
     * suas oito filhas, e conferir o agrupamento viraria caça ao tesouro.
     */
    const ordenada: CategoriaCrua[] = [];
    for (const c of todas.filter((x) => x.groupId === null)) {
      ordenada.push(c);
      ordenada.push(...todas.filter((x) => x.groupId === c.id));
    }
    // Órfãs (grupo apagado) entram no fim, para nada sumir da tela.
    for (const c of todas) if (!ordenada.includes(c)) ordenada.push(c);
    return ordenada;
  }, [todas, busca]);

  const naHome = todas.filter((c) => c.home).length;
  const semFoto = todas.filter((c) => c.home && c.image === '').length;

  const criar = async () => {
    const nome = novoNome.trim();
    if (nome === '') return;
    setCriando(true);
    setErro('');
    try {
      await createCategory(nome);
      setNovoNome('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível criar.');
    } finally {
      setCriando(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-bold text-gray-800">Vitrine das categorias</h2>
            <p className="text-sm text-gray-500 mt-1 max-w-2xl leading-relaxed">
              A foto e a frase que aparecem na seção <strong>“Explore por categoria”</strong> da
              página inicial, e como as categorias se organizam no menu.
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-2xl font-extrabold text-primary-blue">{naHome}</p>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider">na home</p>
          </div>
        </div>

        {/*
          Criar categoria geral.

          O ERP manda "Pirâmides de Cristal", "de Madeira" e "de Impressão 3D"
          soltas, todas no mesmo nível — não existe uma "Pirâmides" para o
          cliente clicar. Esta é a forma de a loja criar a sua, sem depender de
          o ERP passar a mandar a hierarquia.
        */}
        <div className="mt-5 p-4 bg-gray-50 rounded-xl border border-gray-150">
          <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">
            Criar categoria geral
          </p>
          <p className="text-[11px] text-gray-500 mt-1 leading-relaxed max-w-2xl">
            Para juntar várias categorias do ERP sob um nome só — por exemplo, uma
            <strong> Pirâmides</strong> reunindo “Pirâmides de Cristal”, “de Madeira” e “de
            Impressão 3D”. Depois de criar, escolha em cada uma delas o campo
            <strong> Dentro de</strong>. Nenhum produto muda de lugar.
          </p>
          <div className="flex gap-2 mt-3 max-w-md">
            <input
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void criar(); }}
              placeholder="Nome da categoria geral — ex.: Pirâmides"
              maxLength={120}
              className={inputCls}
            />
            <Btn onClick={() => void criar()} disabled={criando || novoNome.trim() === ''}>
              <FolderPlus size={14} className="mr-1.5" />
              Criar
            </Btn>
          </div>
          {erro !== '' && <p className="text-xs text-brand-red mt-2">{erro}</p>}
        </div>

        {semFoto > 0 && (
          <p className="mt-4 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
            {semFoto === 1
              ? '1 categoria está marcada para a home e ainda não tem foto.'
              : `${semFoto} categorias estão marcadas para a home e ainda não têm foto.`}
            {' '}Sem foto, o cartão aparece com um fundo liso.
          </p>
        )}

        {naHome === 0 && (
          <p className="mt-4 text-xs text-gray-500 bg-gray-50 border border-gray-150 rounded-lg px-3 py-2">
            Nenhuma categoria marcada: a seção “Explore por categoria” não aparece na home.
          </p>
        )}

        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar categoria ou subcategoria"
          className={`${inputCls} mt-4 max-w-sm`}
        />
      </Card>

      {/*
        O resultado de apagar subcategoria fica aqui, colado na lista, e não no
        topo da página: a categoria pode estar três telas abaixo no celular, e
        um aviso lá em cima passaria sem ser visto.
      */}
      {feito !== '' && (
        <p id="subcategory-deleted" className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 sticky top-2 z-10">
          {feito}
        </p>
      )}
      {erroSub !== '' && (
        <p id="subcategory-error" className="text-xs font-medium text-red-900 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 sticky top-2 z-10">
          {erroSub}
        </p>
      )}

      <div className="space-y-3">
        {visiveis.map((c) => (
          <div key={c.id} className={c.groupId ? 'ml-6 sm:ml-10' : ''}>
            <LinhaDaCategoria
              categoria={c}
              grupos={grupos}
              membros={contagem.get(c.id) ?? 0}
              subs={subsPorCategoria.get(c.id) ?? []}
              onApagar={setApagando}
              onApagarSub={(categoria, s) => setApagandoSub({ categoria, sub: s })}
            />
          </div>
        ))}
        {visiveis.length === 0 && (
          <Card className="p-10 text-center text-sm text-gray-400">
            Nenhuma categoria encontrada.
          </Card>
        )}
      </div>

      {apagandoSub && (
        <ConfirmDialog
          title="Apagar subcategoria"
          message={
            `“${apagandoSub.sub.name}”, de “${apagandoSub.categoria.name}”, será apagada.\n\n`
            + 'Ela está vazia: nenhum produto muda de lugar. Ela some do menu da loja, e o '
            + 'endereço dela deixa de existir.'
          }
          confirmLabel="Apagar"
          onCancel={() => setApagandoSub(null)}
          onConfirm={() => {
            const { categoria, sub: s } = apagandoSub;
            setErroSub('');
            setFeito('');
            void deleteSubcategory(categoria.id, s.id)
              .then(() => setFeito(`Subcategoria “${s.name}” apagada de “${categoria.name}”.`))
              .catch((e: unknown) => {
                setErroSub(e instanceof Error ? e.message : 'Não foi possível apagar a subcategoria.');
              });
            setApagandoSub(null);
          }}
        />
      )}

      {apagando && (
        <ConfirmDialog
          title="Apagar categoria geral"
          message={
            `“${apagando.name}” será apagada.\n\n`
            + 'As categorias que estavam dentro dela voltam para o primeiro nível, e nenhum '
            + 'produto muda de lugar — agrupar nunca moveu produto, e desagrupar também não.'
          }
          confirmLabel="Apagar"
          onCancel={() => setApagando(null)}
          onConfirm={() => {
            void deleteCategory(apagando.id).catch((e: unknown) => {
              setErro(e instanceof Error ? e.message : 'Não foi possível apagar.');
            });
            setApagando(null);
          }}
        />
      )}
    </div>
  );
}
