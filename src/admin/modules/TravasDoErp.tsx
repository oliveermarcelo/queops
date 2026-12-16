/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Travas do ERP — ver o que está travado e "voltar a seguir o ERP".
 *
 * Quando alguém altera um campo de um produto aqui no painel, o campo passa a
 * ignorar o que o ERP envia (ver server/src/erp-produtos.ts). É o que impede a
 * correção feita à mão de voltar sozinha no ciclo seguinte.
 *
 * O defeito era a volta não existir na tela. Dava para travar — bastava salvar
 * — e não para destravar, nem para saber o que estava travado. O time do ERP
 * reenviava um nome corrigido, a loja respondia "locked_in_panel", e a lojista
 * não tinha onde resolver. O manual da integração prometia o botão; este
 * arquivo é ele, em três tamanhos:
 *
 *   - `SeloDeTravas`: na linha do produto, quantos campos estão travados;
 *   - `TravasNoEditor`: dentro do produto, quais são, com a volta por campo;
 *   - `PainelDeTravas`: o catálogo inteiro, por campo, com a volta em massa.
 *
 * Uma coisa as três telas repetem, porque é o engano natural: soltar a trava
 * NÃO traz o valor do ERP de volta na hora. O produto fica como está até o ERP
 * enviar de novo.
 */

import React, { useMemo, useState } from 'react';
import { Lock, LockOpen, X, Eye } from 'lucide-react';
import { Product } from '../../types';
import { Btn, ConfirmDialog } from '../ui';

/**
 * Os campos que o ERP grava — e que, portanto, podem ser travados. Os nomes
 * são os da API (`lockedFields`); os rótulos, os do formulário de produto.
 * A ordem é a da tela de edição.
 */
export const CAMPOS_DO_ERP: { campo: keyof Product & string; rotulo: string }[] = [
  { campo: 'name', rotulo: 'Nome' },
  { campo: 'category', rotulo: 'Categoria' },
  { campo: 'categoryLabel', rotulo: 'Nome da categoria' },
  { campo: 'subcategory', rotulo: 'Subcategoria' },
  { campo: 'sku', rotulo: 'SKU' },
  { campo: 'tag', rotulo: 'Tag' },
  { campo: 'price', rotulo: 'Preço' },
  { campo: 'oldPrice', rotulo: 'Preço antigo' },
  { campo: 'stock', rotulo: 'Estoque' },
  { campo: 'weight', rotulo: 'Peso' },
  { campo: 'weightLabel', rotulo: 'Medida/formato' },
  { campo: 'productionDays', rotulo: 'Prazo de fabricação' },
  { campo: 'description', rotulo: 'Descrição curta' },
  { campo: 'longDescription', rotulo: 'Descrição completa' },
  { campo: 'ingredients', rotulo: 'Composição' },
  { campo: 'image', rotulo: 'Foto de capa' },
  { campo: 'highlight', rotulo: 'Destaque' },
  { campo: 'active', rotulo: 'Na vitrine (ativo)' },
];

const ROTULO = new Map<string, string>(CAMPOS_DO_ERP.map((c) => [c.campo, c.rotulo]));

export const rotuloDoCampo = (campo: string): string => ROTULO.get(campo) ?? campo;

const NUMERICOS = new Set([
  'price', 'oldPrice', 'stock', 'weight', 'productionDays', 'highlight', 'active',
]);

/**
 * Em quais campos a pessoa mexeu, comparando o produto como abriu com o
 * produto como vai ser salvo.
 *
 * É a mesma régua do servidor (`mesmoValor`): vazio, nulo e zero são o mesmo
 * número; texto compara sem espaço nas pontas e com a quebra de linha
 * normalizada. `active` ausente vale ligado, que é como a loja o lê.
 *
 * O servidor confere de novo contra o banco. Esta lista existe para ele saber
 * o que NÃO foi editado — e não gravar por cima do que o ERP atualizou enquanto
 * a tela estava aberta.
 */
export function camposEditados(antes: Product, depois: Product): string[] {
  const valor = (p: Product, campo: string): unknown => {
    const v = (p as unknown as Record<string, unknown>)[campo];
    return campo === 'active' && v === undefined ? true : v;
  };
  const igual = (campo: string, a: unknown, b: unknown): boolean => {
    if (NUMERICOS.has(campo)) {
      const n = (v: unknown): number => {
        if (v === true) return 1;
        const x = Number(v ?? 0);
        return Number.isFinite(x) ? Math.round(x * 1000) / 1000 : 0;
      };
      return n(a) === n(b);
    }
    const t = (v: unknown): string => String(v ?? '').replace(/\r\n?/g, '\n').trim();
    return t(a) === t(b);
  };
  return CAMPOS_DO_ERP
    .map((c) => c.campo)
    .filter((campo) => !igual(campo, valor(antes, campo), valor(depois, campo)));
}

/** Selo na linha da lista: quantos campos do produto ignoram o ERP. */
export function SeloDeTravas({ campos }: { campos: string[] | undefined }) {
  const lista = campos ?? [];
  if (lista.length === 0) return null;
  return (
    <span
      title={`Não segue o ERP em: ${lista.map(rotuloDoCampo).join(', ')}`}
      className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 mt-0.5"
    >
      <Lock size={10} aria-hidden="true" />
      {lista.length}
      <span className="sr-only"> campo(s) travado(s) contra o ERP</span>
    </span>
  );
}

/**
 * Dentro do editor de produto: os campos travados, cada um com a sua volta.
 *
 * A liberação é imediata, sem esperar o "Salvar": são coisas diferentes. Salvar
 * grava o que a pessoa editou (e trava de novo o que ela mudar); liberar só
 * devolve o campo ao ERP. Misturar as duas num botão só faria "liberar o nome"
 * depender de não ter esbarrado em mais nada no formulário.
 */
export function TravasNoEditor({ campos, onLiberar }: {
  campos: string[];
  /** `null` = todas. Devolve as travas que restaram. */
  onLiberar: (campos: string[] | null) => Promise<void>;
}) {
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState('');
  const [liberou, setLiberou] = useState(false);

  const liberar = async (quais: string[] | null) => {
    setErro('');
    setRodando(true);
    try {
      await onLiberar(quais);
      setLiberou(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível liberar. Tente de novo.');
    } finally {
      setRodando(false);
    }
  };

  if (campos.length === 0) {
    if (!liberou) return null;
    return (
      <p
        id="product-locks-released"
        className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 leading-relaxed"
      >
        <b>Este produto voltou a seguir o ERP.</b> Os valores continuam como estão até o ERP
        enviar o produto de novo.
      </p>
    );
  }

  return (
    <div
      id="product-locks"
      className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-3 space-y-2.5"
    >
      <p className="flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
        <Lock size={14} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <b>{campos.length === 1 ? 'Um campo não segue' : `${campos.length} campos não seguem`} o ERP.</b>{' '}
          Foram alterados aqui no painel, e o que o ERP enviar para eles é ignorado.
        </span>
      </p>

      <ul className="flex flex-wrap gap-1.5">
        {campos.map((c) => (
          <li
            key={c}
            className="inline-flex items-center gap-1 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-full pl-2.5 pr-1 py-1"
          >
            {rotuloDoCampo(c)}
            <button
              type="button"
              disabled={rodando}
              onClick={() => void liberar([c])}
              title={`Voltar a seguir o ERP em "${rotuloDoCampo(c)}"`}
              aria-label={`Voltar a seguir o ERP em ${rotuloDoCampo(c)}`}
              className="p-1 rounded-full hover:bg-amber-100 disabled:opacity-50"
            >
              <X size={12} />
            </button>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2 flex-wrap">
        <Btn variant="ghost" disabled={rodando} onClick={() => void liberar(null)}>
          <LockOpen size={15} />
          {campos.length === 1 ? 'Voltar a seguir o ERP' : 'Voltar a seguir o ERP em todos'}
        </Btn>
        <span className="text-[11px] text-amber-800/90 leading-snug flex-1 min-w-[180px]">
          O valor atual fica até o ERP enviar o produto de novo. Toque no × para liberar um campo só.
        </span>
      </div>

      {erro !== '' && <p className="text-xs text-brand-red font-medium">{erro}</p>}
    </div>
  );
}

/**
 * O catálogo inteiro, por campo, com a volta em massa.
 *
 * Com seleção na lista, age só nos marcados; sem seleção, no catálogo todo. O
 * alcance fica escrito no topo e em cada confirmação — "liberar o nome" de 5
 * produtos e de 1.400 é o mesmo clique, e a diferença precisa estar à vista.
 */
export function PainelDeTravas({ products, marcados, onLiberar, onVer, onFechar }: {
  products: Product[];
  /** Ids marcados na lista. Vazio = age no catálogo inteiro. */
  marcados: string[];
  /** `ids` nulo = catálogo inteiro; `campos` nulo = todas as travas. */
  onLiberar: (ids: string[] | null, campos: string[] | null) => Promise<number>;
  /** Filtra a lista pelos produtos com aquele campo travado ('*' = qualquer). */
  onVer: (campo: string) => void;
  onFechar: () => void;
}) {
  const [confirmando, setConfirmando] = useState<{ campo: string | null; n: number } | null>(null);
  const [rodando, setRodando] = useState(false);
  const [resultado, setResultado] = useState('');
  const [erro, setErro] = useState('');

  const soMarcados = marcados.length > 0;
  const alvo = useMemo(
    () => (soMarcados ? products.filter((p) => marcados.includes(p.id)) : products),
    [products, marcados, soMarcados],
  );

  const comTrava = useMemo(
    () => alvo.filter((p) => (p.lockedFields ?? []).length > 0),
    [alvo],
  );
  const porCampo = useMemo(() => {
    const conta = new Map<string, number>();
    for (const p of comTrava) {
      for (const c of p.lockedFields ?? []) conta.set(c, (conta.get(c) ?? 0) + 1);
    }
    // Na ordem do formulário; campo que a tela não conhece vai para o fim.
    const conhecidos = CAMPOS_DO_ERP.map((c) => c.campo).filter((c) => conta.has(c));
    const outros = [...conta.keys()].filter((c) => !ROTULO.has(c)).sort();
    return [...conhecidos, ...outros].map((campo) => ({ campo, n: conta.get(campo) ?? 0 }));
  }, [comTrava]);

  const escopo = soMarcados
    ? `nos ${marcados.length} produto(s) marcado(s)`
    : 'no catálogo inteiro';

  const liberar = async (campo: string | null) => {
    setConfirmando(null);
    setErro('');
    setResultado('');
    setRodando(true);
    try {
      const n = await onLiberar(soMarcados ? marcados : null, campo === null ? null : [campo]);
      setResultado(
        `${n} produto(s) voltaram a seguir o ERP${campo === null ? '' : ` em "${rotuloDoCampo(campo)}"`}. `
        + 'Os valores só mudam quando o ERP enviar de novo.',
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível liberar. Tente de novo.');
    } finally {
      setRodando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onFechar} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="locks-title"
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h3 id="locks-title" className="font-bold text-gray-800 flex items-center gap-2">
            <Lock size={16} aria-hidden="true" /> Travas do ERP
          </h3>
          <button
            onClick={onFechar}
            aria-label="Fechar"
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs text-gray-600 leading-relaxed">
            Campo alterado aqui no painel fica <b>travado</b>: o que o ERP enviar para ele é
            ignorado. <b>Voltar a seguir o ERP</b> solta a trava — o valor atual continua até o
            ERP enviar o produto de novo.
          </p>

          <p
            id="locks-scope"
            className={`text-xs rounded-xl px-3 py-2.5 leading-relaxed border ${
              soMarcados
                ? 'bg-primary-blue/5 border-primary-blue/20 text-gray-800'
                : 'bg-gray-50 border-gray-200 text-gray-700'
            }`}
          >
            {soMarcados ? (
              <>
                Agindo <b>só nos {marcados.length} produto(s) marcado(s)</b> na lista —{' '}
                {comTrava.length} com alguma trava.
              </>
            ) : (
              <>
                Agindo <b>no catálogo inteiro</b>: {comTrava.length} de {products.length} produtos
                têm alguma trava. Para agir em parte deles, marque os produtos na lista antes de
                abrir esta tela.
              </>
            )}
          </p>

          {resultado !== '' && (
            <p id="locks-result" className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
              {resultado}
            </p>
          )}
          {erro !== '' && (
            <p className="text-xs font-medium text-red-900 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
              {erro}
            </p>
          )}

          {porCampo.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              Nenhum campo travado {soMarcados ? 'nos produtos marcados' : 'no catálogo'} — tudo
              segue o ERP.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
              {porCampo.map(({ campo, n }) => (
                <li key={campo} className="flex items-center gap-2 px-3 py-2.5 flex-wrap">
                  <div className="flex-1 min-w-[120px]">
                    <p className="text-sm font-semibold text-gray-800">{rotuloDoCampo(campo)}</p>
                    <p className="text-[11px] text-gray-500">
                      {n} produto{n === 1 ? '' : 's'}
                      {campo === 'image' && ' · fotos enviadas pelo painel'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVer(campo)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary-blue px-2.5 py-2 rounded-lg hover:bg-gray-100"
                  >
                    <Eye size={14} /> Ver
                  </button>
                  <Btn
                    variant="ghost"
                    disabled={rodando}
                    onClick={() => setConfirmando({ campo, n })}
                  >
                    <LockOpen size={15} /> Voltar a seguir o ERP
                  </Btn>
                </li>
              ))}
            </ul>
          )}

          {porCampo.length > 1 && (
            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => onVer('*')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary-blue px-2.5 py-2 rounded-lg hover:bg-gray-100"
              >
                <Eye size={14} /> Ver todos os {comTrava.length} com trava
              </button>
              <Btn
                variant="ghost"
                disabled={rodando}
                onClick={() => setConfirmando({ campo: null, n: comTrava.length })}
              >
                <LockOpen size={15} /> Soltar todas as travas
              </Btn>
            </div>
          )}
        </div>
      </div>

      {confirmando && (
        <ConfirmDialog
          title="Voltar a seguir o ERP"
          message={
            (confirmando.campo === null
              ? `Soltar TODAS as travas de ${confirmando.n} produto(s), ${escopo}?`
              : `Soltar a trava de "${rotuloDoCampo(confirmando.campo)}" em ${confirmando.n} produto(s), ${escopo}?`)
            + '\n\nNada muda agora: os valores atuais continuam. A partir do próximo envio do ERP, '
            + 'o que ele mandar para esses campos passa a valer — inclusive por cima de ajustes '
            + 'feitos aqui no painel.'
            + (confirmando.campo === null || confirmando.campo === 'image'
              ? '\n\nAtenção às fotos: com a trava da foto de capa solta, uma imagem enviada pelo '
                + 'ERP substitui a capa que foi subida pelo painel.'
              : '')
          }
          confirmLabel="Voltar a seguir o ERP"
          danger={false}
          onCancel={() => setConfirmando(null)}
          onConfirm={() => void liberar(confirmando.campo)}
        />
      )}
    </div>
  );
}
