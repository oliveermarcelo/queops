/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Banners da home — o carrossel do topo, os dois cartões ao lado dele e a
 * faixa promocional.
 *
 * Tudo isso era cravado no código: trocar uma foto ou um texto pedia
 * programador e publicação. E as fotos nem estavam no servidor — o carrossel
 * rodava só com o fundo verde.
 *
 * A tela edita um RASCUNHO e só grava no "Salvar": banner é a primeira coisa
 * que o cliente vê, e gravar a cada tecla colocaria no ar um título pela
 * metade. A foto é a exceção — o arquivo sobe na hora (é só um arquivo
 * guardado), mas só passa a valer no banner quando o rascunho é salvo.
 *
 * Cada bloco diz o tamanho de imagem que espera. É a pergunta que a lojista
 * faz antes de pedir a arte, e a resposta tem que estar onde ela envia.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, ChevronDown, ChevronUp, Image as ImageIcon, Loader2, Plus, Ruler,
  Save, Trash2, Undo2, Upload,
} from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { Btn, Card, ConfirmDialog, Field, inputCls } from '../ui';
import { uploadImagem } from '../store';
import { DEFAULT_BANNERS, LISTAS_ESPECIAIS, MAX_SLIDES, MEDIDAS } from '../../banners';
import { safeImageSrc } from '../../utils/safeUrl';
import type {
  BannerLink, Banners, HeroSlide, PromoBannerConfig, SideBanner,
} from '../../types';

/** 2 MB: o servidor aceita até 3, e a folga evita recusa por poucos bytes. */
const TAMANHO_MAXIMO = 2 * 1024 * 1024;

type Medida = (typeof MEDIDAS)[keyof typeof MEDIDAS];

interface CategoriaDoSeletor {
  id: string;
  name: string;
  subcategories: { id: string; name: string }[];
}

/** O tamanho de imagem que o bloco espera, sempre à vista. */
function CaixaDeMedida({ medida }: { medida: Medida }) {
  return (
    <div className="flex items-start gap-2.5 text-xs text-gray-700 bg-primary-blue/5 border border-primary-blue/15 rounded-xl px-3 py-2.5 leading-relaxed">
      <Ruler size={15} className="text-primary-blue flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p>
          <b>Tamanho recomendado: {medida.recomendado}</b>, em JPG ou WebP, até 2 MB.
        </p>
        <p className="text-gray-500 mt-0.5">{medida.dica}</p>
        <p className="text-gray-400 mt-0.5">Na tela: {medida.naTela}.</p>
      </div>
    </div>
  );
}

/**
 * Envio de imagem com prévia no formato em que o banner aparece.
 *
 * A prévia usa a proporção do banner no computador e corta a foto do mesmo
 * jeito que a vitrine. Depois de carregar, diz o tamanho do arquivo enviado e
 * avisa se ele é pequeno — imagem esticada é o defeito que só aparece no ar.
 */
function CampoDeImagem({ valor, medida, onMudar, opcional = false, children }: {
  valor: string;
  medida: Medida;
  onMudar: (url: string) => void;
  opcional?: boolean;
  /** O que vai por cima da foto na prévia (véu, texto). */
  children?: React.ReactNode;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [tamanho, setTamanho] = useState<{ w: number; h: number } | null>(null);
  const [quebrada, setQuebrada] = useState(false);

  const src = safeImageSrc(valor);
  useEffect(() => { setTamanho(null); setQuebrada(false); }, [src]);

  const larguraMinima = Number(medida.recomendado.split('×')[0].trim()) * 0.6;

  const enviar = async (arquivo: File | undefined) => {
    if (arquivo === undefined) return;
    setErro('');
    if (arquivo.size > TAMANHO_MAXIMO) {
      setErro(
        `A imagem tem ${(arquivo.size / 1024 / 1024).toFixed(1)} MB; o máximo é 2 MB. `
        + 'Exporte em JPG ou WebP com qualidade 80.',
      );
      return;
    }
    setEnviando(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(String(leitor.result));
        leitor.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
        leitor.readAsDataURL(arquivo);
      });
      const { url } = await uploadImagem(dataUrl);
      onMudar(url);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao enviar a imagem.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-2">
      <div
        className="relative w-full rounded-xl overflow-hidden bg-gradient-to-br from-brand-green-900 via-brand-green-700 to-brand-green-500 border border-gray-200"
        style={{ aspectRatio: String(medida.proporcao) }}
      >
        {src !== '' && !quebrada && (
          <img
            src={src}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            onLoad={(e) => setTamanho({
              w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight,
            })}
            onError={() => setQuebrada(true)}
          />
        )}
        {children}
        {enviando && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <Loader2 size={22} className="animate-spin text-white" />
          </div>
        )}
        {(src === '' || quebrada) && !enviando && (
          <div className="absolute right-2 top-2 inline-flex items-center gap-1 text-[10px] font-bold text-white bg-black/45 rounded-full px-2 py-1">
            <ImageIcon size={11} /> {quebrada ? 'imagem não encontrada' : 'sem imagem'}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">
          <Upload size={13} />
          {src !== '' && !quebrada ? 'Trocar imagem' : 'Enviar imagem'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>
        {valor !== '' && (
          <button
            type="button"
            onClick={() => onMudar('')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:text-brand-red hover:bg-gray-50"
          >
            <Trash2 size={13} /> Tirar
          </button>
        )}
        {tamanho !== null && (
          <span className={`text-[11px] ${tamanho.w < larguraMinima ? 'text-amber-700 font-semibold' : 'text-gray-400'}`}>
            {tamanho.w} × {tamanho.h} px
            {tamanho.w < larguraMinima && ' — pequena para este banner; pode ficar borrada'}
          </span>
        )}
      </div>

      {quebrada && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
          O endereço gravado não tem imagem no servidor, e a loja mostra só o fundo. Envie a
          imagem de novo.
        </p>
      )}
      {src === '' && !opcional && (
        <p className="text-[11px] text-gray-400">Sem imagem, a loja mostra só o fundo verde.</p>
      )}
      {erro !== '' && <p className="text-xs text-brand-red font-medium">{erro}</p>}
    </div>
  );
}

/**
 * Para onde o banner leva.
 *
 * A categoria é escolhida numa lista — nunca digitada. Era um id digitado no
 * código que fazia "Ver incensos" abrir uma lista vazia depois que a categoria
 * mudou de nome. Se o destino gravado não existe mais, a tela avisa e diz o
 * que a loja faz no lugar.
 */
function EditorDeLink({ link, categorias, onMudar, permiteSemLink = true }: {
  link: BannerLink;
  categorias: CategoriaDoSeletor[];
  onMudar: (l: BannerLink) => void;
  permiteSemLink?: boolean;
}) {
  const vazio: BannerLink = { type: 'products', category: '', subcategory: '', url: '' };
  const especial = LISTAS_ESPECIAIS.some((l) => l.id === link.category);
  const categoria = categorias.find((c) => c.id === link.category);
  const sumiu = link.type === 'category' && link.category !== '' && !especial && categoria === undefined;
  const subs = categoria?.subcategories ?? [];
  const subSumiu = link.type === 'category' && link.subcategory !== ''
    && categoria !== undefined && !subs.some((s) => s.id === link.subcategory);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          value={link.type}
          onChange={(e) => {
            const type = e.target.value as BannerLink['type'];
            onMudar({ ...vazio, type, category: type === 'category' ? link.category : '' });
          }}
          className={inputCls}
          aria-label="Tipo de destino"
        >
          <option value="products">Todos os produtos</option>
          <option value="category">Uma categoria</option>
          <option value="url">Um endereço (link)</option>
          {permiteSemLink && <option value="none">Sem link</option>}
        </select>

        {link.type === 'category' && (
          <select
            value={link.category}
            onChange={(e) => onMudar({ ...vazio, type: 'category', category: e.target.value })}
            className={inputCls}
            aria-label="Categoria"
          >
            <option value="">— escolha a categoria —</option>
            {sumiu && <option value={link.category}>{link.category} (não existe mais)</option>}
            <optgroup label="Listas da loja">
              {LISTAS_ESPECIAIS.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </optgroup>
            <optgroup label="Categorias">
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          </select>
        )}

        {link.type === 'url' && (
          <input
            value={link.url}
            onChange={(e) => onMudar({ ...vazio, type: 'url', url: e.target.value })}
            placeholder="https://… ou /politica-de-troca"
            inputMode="url"
            className={inputCls}
            aria-label="Endereço"
          />
        )}
      </div>

      {link.type === 'category' && subs.length > 0 && (
        <select
          value={link.subcategory}
          onChange={(e) => onMudar({ ...link, subcategory: e.target.value })}
          className={inputCls}
          aria-label="Subcategoria"
        >
          <option value="">Categoria toda</option>
          {subSumiu && <option value={link.subcategory}>{link.subcategory} (não existe mais)</option>}
          {subs.map((s) => <option key={s.id} value={s.id}>↳ {s.name}</option>)}
        </select>
      )}

      {(sumiu || subSumiu) && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
          {sumiu
            ? <>A categoria <b>{link.category}</b> não existe mais. Enquanto isso, a loja abre <b>todos os produtos</b>. Escolha outro destino.</>
            : <>A subcategoria <b>{link.subcategory}</b> não existe mais. Escolha outra, ou "Categoria toda".</>}
        </p>
      )}
      {link.type === 'url' && link.url !== '' && !/^(https?:\/\/|\/)/i.test(link.url.trim()) && (
        <p className="text-[11px] text-amber-800">
          O endereço precisa começar com <b>https://</b> (outro site) ou <b>/</b> (página da loja).
        </p>
      )}
    </div>
  );
}

function Ligado({ valor, onMudar, rotulo }: {
  valor: boolean; onMudar: (v: boolean) => void; rotulo: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
      <input
        type="checkbox"
        checked={valor}
        onChange={(e) => onMudar(e.target.checked)}
        className="accent-primary-blue w-4 h-4"
      />
      {rotulo}
    </label>
  );
}

/** Um slide do carrossel: cabeçalho sempre à vista, campos ao abrir. */
function EditorDeSlide({
  slide, posicao, total, aberto, categorias, onAbrir, onMudar, onMover, onApagar,
}: {
  slide: HeroSlide;
  posicao: number;
  total: number;
  aberto: boolean;
  categorias: CategoriaDoSeletor[];
  onAbrir: () => void;
  onMudar: (patch: Partial<HeroSlide>) => void;
  onMover: (dir: -1 | 1) => void;
  onApagar: () => void;
  key?: React.Key;
}) {
  const nome = slide.title !== '' ? slide.title : slide.kicker !== '' ? slide.kicker : 'Banner sem texto';
  const miniatura = safeImageSrc(slide.image);

  return (
    <div
      data-slide={slide.id}
      className={`rounded-xl border ${slide.active ? 'border-gray-200 bg-white' : 'border-gray-200 bg-gray-50'}`}
    >
      <div className="flex items-center gap-2 p-3">
        <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-xs font-bold flex items-center justify-center flex-shrink-0">
          {posicao + 1}
        </span>
        <div className="w-14 h-8 rounded-md overflow-hidden bg-gradient-to-br from-brand-green-900 to-brand-green-500 flex-shrink-0">
          {miniatura !== '' && (
            <img
              src={miniatura}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          )}
        </div>
        <button type="button" onClick={onAbrir} className="flex-1 min-w-0 text-left">
          <p className="text-sm font-bold text-gray-800 truncate">{nome}</p>
          {!slide.active && (
            <p className="text-[11px] font-semibold text-gray-500">desligado — não aparece na loja</p>
          )}
        </button>
        <div className="flex items-center flex-shrink-0">
          <button
            type="button" onClick={() => onMover(-1)} disabled={posicao === 0}
            title="Mover para antes" aria-label="Mover para antes"
            className="p-2 text-gray-400 hover:text-primary-blue disabled:opacity-25"
          >
            <ArrowUp size={15} />
          </button>
          <button
            type="button" onClick={() => onMover(1)} disabled={posicao === total - 1}
            title="Mover para depois" aria-label="Mover para depois"
            className="p-2 text-gray-400 hover:text-primary-blue disabled:opacity-25"
          >
            <ArrowDown size={15} />
          </button>
          <button
            type="button" onClick={onAbrir}
            title={aberto ? 'Fechar' : 'Editar'} aria-label={aberto ? 'Fechar' : 'Editar'}
            className="p-2 text-gray-500 hover:text-primary-blue"
          >
            {aberto ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {aberto && (
        <div className="px-3 pb-4 pt-1 space-y-4 border-t border-gray-100">
          <div className="flex items-center justify-between gap-3 flex-wrap pt-3">
            <Ligado valor={slide.active} onMudar={(v) => onMudar({ active: v })} rotulo="Mostrar na loja" />
            <button
              type="button"
              onClick={onApagar}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-red"
            >
              <Trash2 size={13} /> Apagar este banner
            </button>
          </div>

          <CampoDeImagem valor={slide.image} medida={MEDIDAS.hero} onMudar={(image) => onMudar({ image })}>
            {slide.veil && (
              <div
                className="absolute inset-0 bg-gradient-to-r from-brand-green-900/95 from-30% via-brand-green-700/85 via-58% to-brand-green-300/60"
                style={{ opacity: (slide.veilStrength ?? 100) / 100 }}
              />
            )}
            <div className="absolute inset-0 flex flex-col justify-center px-[6%] max-w-[62%] pointer-events-none">
              {slide.kicker !== '' && (
                <span className="text-[7px] sm:text-[9px] font-bold uppercase tracking-[0.18em] text-brand-gold mb-1 truncate">
                  {slide.kicker}
                </span>
              )}
              {slide.title !== '' && (
                <span className="text-sm sm:text-2xl font-extrabold text-white leading-tight">
                  {slide.title}
                </span>
              )}
              {slide.highlight !== '' && (
                <span className="text-[9px] sm:text-sm font-semibold text-white/90">{slide.highlight}</span>
              )}
              {slide.cta !== '' && (
                <span className="mt-2 w-fit text-[7px] sm:text-[10px] font-bold uppercase tracking-wider bg-white text-primary-blue rounded-full px-2.5 py-1">
                  {slide.cta}
                </span>
              )}
            </div>
          </CampoDeImagem>

          <div className="space-y-1.5">
            <Ligado
              valor={slide.veil}
              onMudar={(v) => onMudar({ veil: v })}
              rotulo="Véu verde sobre a foto"
            />
            <p className="text-[11px] text-gray-500 leading-relaxed">
              {slide.veil
                ? 'Ligado: a foto fica esverdeada e o texto branco tem leitura. Use com foto sem texto.'
                : 'Desligado: a imagem aparece limpa. Use com arte que já traz o texto — e deixe os campos abaixo vazios.'}
            </p>
            {slide.veil && (
              <div className="pt-1">
                <label
                  htmlFor={`veu-${slide.id}`}
                  className="flex items-center justify-between text-xs font-semibold text-gray-700"
                >
                  <span>Intensidade do véu</span>
                  <span className="tabular-nums text-gray-500">{slide.veilStrength ?? 100}%</span>
                </label>
                {/* Alvo alto de propósito: no celular o dedo precisa pegar o controle. */}
                <input
                  id={`veu-${slide.id}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={slide.veilStrength ?? 100}
                  onChange={(e) => onMudar({ veilStrength: Number(e.target.value) })}
                  className="w-full h-8 accent-brand-green-700 cursor-pointer"
                />
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  A prévia acima mostra o resultado. Abaixo de uns 50%, confira se o texto branco
                  continua legível sobre a sua foto.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Chamada (linha pequena, acima)">
              <input
                value={slide.kicker} maxLength={60}
                onChange={(e) => onMudar({ kicker: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Título">
              <input
                value={slide.title} maxLength={60}
                onChange={(e) => onMudar({ title: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Segunda linha do título">
              <input
                value={slide.highlight} maxLength={80}
                onChange={(e) => onMudar({ highlight: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Texto do botão">
              <input
                value={slide.cta} maxLength={30}
                onChange={(e) => onMudar({ cta: e.target.value })}
                placeholder="vazio = o banner inteiro é o link"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Texto de apoio (não aparece no celular)">
            <textarea
              value={slide.subtitle} maxLength={200} rows={2}
              onChange={(e) => onMudar({ subtitle: e.target.value })}
              className={inputCls}
            />
          </Field>

          <div>
            <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Para onde leva
            </span>
            <EditorDeLink link={slide.link} categorias={categorias} onMudar={(link) => onMudar({ link })} />
          </div>
        </div>
      )}
    </div>
  );
}

function EditorDeLateral({ banner, posicao, categorias, onMudar }: {
  banner: SideBanner;
  posicao: 0 | 1;
  categorias: CategoriaDoSeletor[];
  onMudar: (patch: Partial<SideBanner>) => void;
  key?: React.Key;
}) {
  return (
    <div data-side={posicao} className="rounded-xl border border-gray-200 p-3 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm font-bold text-gray-800">
          {posicao === 0 ? 'Cartão de cima (verde)' : 'Cartão de baixo (cobre)'}
        </p>
        <Ligado valor={banner.active} onMudar={(v) => onMudar({ active: v })} rotulo="Mostrar na loja" />
      </div>
      <Field label="Título">
        <input
          value={banner.title} maxLength={50}
          onChange={(e) => onMudar({ title: e.target.value })}
          className={inputCls}
        />
      </Field>
      <Field label="Texto">
        <input
          value={banner.subtitle} maxLength={90}
          onChange={(e) => onMudar({ subtitle: e.target.value })}
          className={inputCls}
        />
      </Field>
      <div>
        <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          Para onde leva
        </span>
        <EditorDeLink link={banner.link} categorias={categorias} onMudar={(link) => onMudar({ link })} />
      </div>
      <div>
        <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          Imagem de fundo (opcional)
        </span>
        <CampoDeImagem
          valor={banner.image} medida={MEDIDAS.side} opcional
          onMudar={(image) => onMudar({ image })}
        >
          {banner.image !== '' && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" />
          )}
          <div className="absolute inset-x-0 bottom-0 p-[6%] pointer-events-none">
            <p className="text-xs sm:text-sm font-extrabold text-white leading-tight">{banner.title}</p>
          </div>
        </CampoDeImagem>
        <p className="text-[11px] text-gray-400 mt-1">
          Sem imagem, o cartão usa a cor e o ícone de sempre.
        </p>
      </div>
    </div>
  );
}

export default function BannersAdmin() {
  const { state, saveBanners } = useAdmin();
  const gravado = state.banners ?? DEFAULT_BANNERS;

  const [rascunho, setRascunho] = useState<Banners>(gravado);
  const [aberto, setAberto] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [apagando, setApagando] = useState<HeroSlide | null>(null);

  const mudou = useMemo(
    () => JSON.stringify(rascunho) !== JSON.stringify(gravado),
    [rascunho, gravado],
  );

  /*
   * Se o que está gravado mudar por fora (outra aba, outra pessoa) e não
   * houver edição em andamento, o rascunho acompanha. Com edição em andamento
   * fica como está — trocar o formulário debaixo de quem digita apagaria o
   * trabalho dela.
   */
  const assinatura = JSON.stringify(gravado);
  const anterior = useRef(assinatura);
  useEffect(() => {
    if (anterior.current === assinatura) return;
    const semEdicao = JSON.stringify(rascunho) === anterior.current;
    anterior.current = assinatura;
    if (semEdicao) setRascunho(gravado);
    // Só reage ao que está GRAVADO mudar; o rascunho é lido, não observado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura]);

  const categorias = useMemo<CategoriaDoSeletor[]>(
    () => (state.allCategories ?? [])
      .filter((c) => !c.featured)
      .map((c) => ({ id: c.id, name: c.name, subcategories: c.subcategories ?? [] })),
    [state.allCategories],
  );

  const editar = (patch: Partial<Banners>) => {
    setAviso('');
    setRascunho((r) => ({ ...r, ...patch }));
  };
  const editarSlide = (id: string, patch: Partial<HeroSlide>) =>
    editar({ hero: rascunho.hero.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const editarLateral = (i: 0 | 1, patch: Partial<SideBanner>) => {
    const side: [SideBanner, SideBanner] = [rascunho.side[0], rascunho.side[1]];
    side[i] = { ...side[i], ...patch };
    editar({ side });
  };
  const editarPromo = (patch: Partial<PromoBannerConfig>) =>
    editar({ promo: { ...rascunho.promo, ...patch } });

  const mover = (posicao: number, dir: -1 | 1) => {
    const destino = posicao + dir;
    if (destino < 0 || destino >= rascunho.hero.length) return;
    const hero = [...rascunho.hero];
    [hero[posicao], hero[destino]] = [hero[destino], hero[posicao]];
    editar({ hero });
  };

  const adicionar = () => {
    if (rascunho.hero.length >= MAX_SLIDES) return;
    const id = `banner-${Date.now().toString(36)}`;
    editar({
      hero: [...rascunho.hero, {
        id, image: '', kicker: '', title: '', highlight: '', subtitle: '', cta: '',
        link: { type: 'products', category: '', subcategory: '', url: '' },
        veil: true, veilStrength: 100, active: true,
      }],
    });
    setAberto(id);
  };

  const salvar = async () => {
    setErro('');
    setAviso('');
    setSalvando(true);
    try {
      const salvo = await saveBanners(rascunho);
      // O servidor devolve o que ficou gravado (texto cortado, link ajustado):
      // o formulário passa a mostrar isso, e não o que foi digitado.
      setRascunho(salvo);
      setAviso('Banners salvos. A loja já mostra a versão nova.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar os banners.');
    } finally {
      setSalvando(false);
    }
  };

  const ativos = rascunho.hero.filter((s) => s.active).length;

  return (
    <div className="space-y-5 pb-24">
      <Card className="p-5 sm:p-6">
        <h2 className="font-bold text-gray-800 text-lg">Banners da página inicial</h2>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">
          O carrossel do topo, os dois cartões ao lado dele e a faixa promocional do meio da
          página. As alterações só vão para a loja quando você tocar em <b>Salvar</b>.
        </p>
      </Card>

      {/* ---------------------------------------------------------- carrossel */}
      <Card className="p-4 sm:p-6 space-y-4">
        <div>
          <h3 className="font-bold text-gray-800">Banner principal (carrossel)</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {ativos} de {rascunho.hero.length} aparecendo na loja · troca a cada 6 segundos · até {MAX_SLIDES} banners
          </p>
        </div>
        <CaixaDeMedida medida={MEDIDAS.hero} />

        <div className="space-y-2.5">
          {rascunho.hero.map((s, i) => (
            <EditorDeSlide
              key={s.id}
              slide={s}
              posicao={i}
              total={rascunho.hero.length}
              aberto={aberto === s.id}
              categorias={categorias}
              onAbrir={() => setAberto(aberto === s.id ? null : s.id)}
              onMudar={(patch) => editarSlide(s.id, patch)}
              onMover={(dir) => mover(i, dir)}
              onApagar={() => setApagando(s)}
            />
          ))}
          {rascunho.hero.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-6 border border-dashed border-gray-200 rounded-xl">
              Nenhum banner. Sem carrossel, a loja mostra só os cartões laterais, na largura toda.
            </p>
          )}
        </div>

        <Btn variant="ghost" onClick={adicionar} disabled={rascunho.hero.length >= MAX_SLIDES}>
          <Plus size={15} /> Adicionar banner
        </Btn>
      </Card>

      {/* ----------------------------------------------------------- laterais */}
      <Card className="p-4 sm:p-6 space-y-4">
        <div>
          <h3 className="font-bold text-gray-800">Cartões ao lado do carrossel</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            No computador ficam à direita do carrossel; no celular, lado a lado embaixo dele.
          </p>
        </div>
        <CaixaDeMedida medida={MEDIDAS.side} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {([0, 1] as const).map((i) => (
            <EditorDeLateral
              key={i}
              banner={rascunho.side[i]}
              posicao={i}
              categorias={categorias}
              onMudar={(patch) => editarLateral(i, patch)}
            />
          ))}
        </div>
      </Card>

      {/* -------------------------------------------------------------- faixa */}
      <Card className="p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold text-gray-800">Faixa promocional</h3>
            <p className="text-xs text-gray-500 mt-0.5">A faixa escura no meio da página inicial.</p>
          </div>
          <Ligado
            valor={rascunho.promo.active}
            onMudar={(v) => editarPromo({ active: v })}
            rotulo="Mostrar na loja"
          />
        </div>
        <CaixaDeMedida medida={MEDIDAS.promo} />
        <div data-promo className="space-y-3">
          <CampoDeImagem
            valor={rascunho.promo.image} medida={MEDIDAS.promo}
            onMudar={(image) => editarPromo({ image })}
          >
            <div className="absolute inset-0 bg-primary-blue/75" />
            <div className="absolute inset-0 flex flex-col justify-center px-[6%] max-w-[70%] pointer-events-none">
              <span className="text-[7px] sm:text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-gold truncate">
                {rascunho.promo.kicker}
              </span>
              <span className="text-sm sm:text-xl font-bold text-white leading-tight">
                {rascunho.promo.title}{' '}
                <span className="italic text-brand-gold">{rascunho.promo.highlight}</span>
              </span>
            </div>
          </CampoDeImagem>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Chamada (linha pequena, acima)">
              <input
                value={rascunho.promo.kicker} maxLength={60}
                onChange={(e) => editarPromo({ kicker: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Título">
              <input
                value={rascunho.promo.title} maxLength={60}
                onChange={(e) => editarPromo({ title: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Segunda linha (em dourado)">
              <input
                value={rascunho.promo.highlight} maxLength={60}
                onChange={(e) => editarPromo({ highlight: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Texto do botão">
              <input
                value={rascunho.promo.cta} maxLength={30}
                onChange={(e) => editarPromo({ cta: e.target.value })}
                placeholder="vazio = sem botão"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Texto">
            <textarea
              value={rascunho.promo.text} maxLength={240} rows={3}
              onChange={(e) => editarPromo({ text: e.target.value })}
              className={inputCls}
            />
          </Field>
          <div>
            <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Para onde o botão leva
            </span>
            <EditorDeLink
              link={rascunho.promo.link}
              categorias={categorias}
              permiteSemLink={false}
              onMudar={(link) => editarPromo({ link })}
            />
          </div>
        </div>
      </Card>

      {/*
        Barra de salvar presa embaixo.

        A tela é longa, e no celular o botão no fim dela ficaria a seis telas de
        distância de onde a pessoa editou. Presa, ela também é o lembrete de que
        há alteração sem salvar — o que evita o "mudei e não apareceu na loja".
      */}
      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-2 flex-wrap">
          <p
            id="banners-status"
            className={`w-full sm:w-auto sm:flex-1 text-xs font-medium ${
              erro !== '' ? 'text-brand-red' : mudou ? 'text-amber-700' : 'text-gray-500'
            }`}
          >
            {erro !== ''
              ? erro
              : mudou
                ? 'Há alterações que ainda não foram para a loja.'
                : aviso !== '' ? aviso : 'Tudo salvo.'}
          </p>
          <Btn
            variant="ghost"
            className="flex-1 sm:flex-none justify-center"
            disabled={!mudou || salvando}
            onClick={() => { setRascunho(gravado); setErro(''); setAviso(''); }}
          >
            <Undo2 size={15} /> Descartar
          </Btn>
          <Btn
            className="flex-1 sm:flex-none justify-center"
            disabled={!mudou || salvando}
            onClick={() => void salvar()}
          >
            {salvando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            Salvar
          </Btn>
        </div>
      </div>

      {apagando && (
        <ConfirmDialog
          title="Apagar banner"
          message={
            `“${apagando.title !== '' ? apagando.title : 'Banner sem texto'}” sai do carrossel.\n\n`
            + 'Ele só some da loja quando você salvar. Para tirar do ar sem perder o texto e a '
            + 'imagem, desmarque "Mostrar na loja" em vez de apagar.'
          }
          confirmLabel="Apagar"
          onCancel={() => setApagando(null)}
          onConfirm={() => {
            editar({ hero: rascunho.hero.filter((s) => s.id !== apagando.id) });
            setApagando(null);
          }}
        />
      )}
    </div>
  );
}
