/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Truck, Tag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCatalog } from '../catalog/CatalogContext';
import { acaoDoLink } from '../banners';
import { safeImageSrc } from '../utils/safeUrl';
import type { SideBanner } from '../types';

interface HeroProps {
  onOpenProducts: () => void;
  onSelectCategory: (categoryId: string, subcategoryId?: string) => void;
}

/**
 * Véu sobre a foto, da esquerda (escuro, onde fica o texto) para a direita
 * (claro). Cada slide percorre um trecho diferente da escala de verdes, para
 * a família de tons ficar visível no banner e não só nas seções de baixo.
 *
 * Os slides agora vêm do painel, em qualquer quantidade: o véu é escolhido
 * pela POSIÇÃO do slide, e a lista dá a volta.
 */
const VEUS = [
  'from-brand-green-900/95 from-30% via-brand-green-700/85 via-58% to-brand-green-300/60',
  'from-brand-green-900/95 from-42% via-brand-green-600/85 via-68% to-brand-green-200/58',
  'from-brand-green-900/94 from-30% via-brand-green-500/80 via-62% to-brand-green-300/52',
];

/**
 * Imagem de banner que some se não carregar.
 *
 * O endereço pode apontar para um arquivo que não está mais no servidor. Sem
 * isto, o navegador desenharia o ícone de imagem quebrada no meio da home; com
 * isto, o banner fica só com o fundo — sóbrio, e não com cara de defeito.
 */
function ImagemDeBanner({ src, className }: { src: string; className: string }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { setFalhou(false); }, [src]);
  const seguro = safeImageSrc(src);
  if (seguro === '' || falhou) return null;
  return (
    <img
      src={seguro}
      alt=""
      aria-hidden="true"
      className={className}
      loading="eager"
      decoding="async"
      onError={() => setFalhou(true)}
    />
  );
}

export default function Hero({ onOpenProducts, onSelectCategory }: HeroProps) {
  const { banners, categories, loading } = useCatalog();

  const nav = useMemo(() => ({
    abrirProdutos: onOpenProducts,
    abrirCategoria: onSelectCategory,
    categorias: new Set(categories.map((c) => c.id)),
  }), [onOpenProducts, onSelectCategory, categories]);

  /*
   * Enquanto o catálogo carrega, NADA de slide: o padrão de reserva apareceria
   * por meio segundo e seria trocado pelo banner de verdade — um pisca na
   * primeira coisa que o cliente vê. A moldura fica, vazia, para a página não
   * pular quando os banners chegam.
   */
  const slides = loading ? [] : banners.hero.filter((s) => s.active);
  const laterais = loading ? [] : banners.side
    .map((b, posicao) => ({ ...b, posicao }))
    .filter((b) => b.active);

  const [index, setIndex] = useState(0);
  const count = slides.length;

  const go = useCallback((dir: number) => {
    setIndex((prev) => (count === 0 ? 0 : (prev + dir + count) % count));
  }, [count]);

  useEffect(() => {
    // Com um slide só não há o que girar.
    if (count < 2) return undefined;
    const t = setInterval(() => setIndex((p) => (p + 1) % count), 6000);
    return () => clearInterval(t);
  }, [count]);

  // O painel pode ter tirado um slide com a vitrine aberta: o índice não pode
  // ficar apontando para depois do fim da lista.
  const slide = count === 0 ? null : slides[Math.min(index, count - 1)];
  const posicao = count === 0 ? 0 : Math.min(index, count - 1);
  const acaoDoSlide = slide === null ? null : acaoDoLink(slide.link, nav);
  const temTexto = slide !== null
    && (slide.kicker !== '' || slide.title !== '' || slide.highlight !== '' || slide.subtitle !== '');

  /*
   * Sem banner principal e sem lateral, a seção some — fica só o respiro que
   * separa o cabeçalho fixo do resto da home.
   */
  if (!loading && count === 0 && laterais.length === 0) {
    return <section id="hero-section" className="bg-brand-bg pt-40 lg:pt-44" />;
  }

  return (
    <section id="hero-section" className="bg-brand-bg pt-40 lg:pt-44 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">

          {/* Main rotating banner */}
          {(loading || slide !== null) && (
          <div
            className={`${laterais.length > 0 || loading ? 'lg:col-span-8' : 'lg:col-span-12'} relative rounded-2xl overflow-hidden h-[260px] sm:h-[360px] lg:h-[420px] shadow-sm group bg-gradient-to-br from-brand-green-900 via-brand-green-700 to-brand-green-500`}
          >
            {slide !== null && (
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0"
              >
                <ImagemDeBanner src={slide.image} className="w-full h-full object-cover" />
                {/*
                  Véu desligado = arte que já traz o texto desenhado: a imagem
                  aparece limpa, sem o verde por cima.
                */}
                {slide.veil && (slide.veilStrength ?? 100) > 0 && (
                  <div
                    className={`absolute inset-0 bg-gradient-to-r ${VEUS[posicao % VEUS.length]}`}
                    style={{ opacity: (slide.veilStrength ?? 100) / 100 }}
                  />
                )}

                {/*
                  Sem botão, o banner inteiro é o link — é o caso da arte
                  pronta, que não tem onde encaixar um botão por cima.
                */}
                {slide.cta === '' && acaoDoSlide !== null && (
                  <button
                    type="button"
                    onClick={acaoDoSlide}
                    aria-label={slide.title !== '' ? slide.title : 'Abrir banner'}
                    className="absolute inset-0 cursor-pointer"
                  />
                )}

                {(temTexto || slide.cta !== '') && (
                <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 lg:px-14 max-w-xl pointer-events-none">
                  {slide.kicker !== '' && (
                    <span className="inline-block w-fit text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-brand-gold mb-3">
                      {slide.kicker}
                    </span>
                  )}
                  {slide.title !== '' && (
                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.05] tracking-tight">
                      {slide.title}
                    </h1>
                  )}
                  {slide.highlight !== '' && (
                    <p className="text-lg sm:text-2xl font-semibold text-white/90 mt-1">
                      {slide.highlight}
                    </p>
                  )}
                  {slide.subtitle !== '' && (
                    <p className="hidden sm:block text-sm text-white/90 mt-3 max-w-md leading-relaxed">
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.cta !== '' && acaoDoSlide !== null && (
                    <button
                      onClick={acaoDoSlide}
                      className="pointer-events-auto group/btn mt-5 w-fit inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-primary-blue text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-brand-gold hover:text-white transition-all duration-300 shadow-lg cursor-pointer"
                    >
                      {slide.cta}
                      <ArrowRight className="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  )}
                </div>
                )}
              </motion.div>
            </AnimatePresence>
            )}

            {count > 1 && (
              <>
                {/* Arrows */}
                <button
                  onClick={() => go(-1)}
                  aria-label="Anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => go(1)}
                  aria-label="Próximo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>

                {/* Dots */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                  {slides.map((sl, i) => (
                    <button
                      key={sl.id}
                      onClick={() => setIndex(i)}
                      aria-label={`Ir para banner ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === posicao ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
          )}

          {/* Side mini-banners */}
          {laterais.length > 0 && (
          <div
            className={
              slide !== null
                ? `lg:col-span-4 grid ${laterais.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} lg:grid-cols-1 gap-4 lg:gap-5`
                : `lg:col-span-12 grid ${laterais.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-4 lg:gap-5`
            }
          >
            {laterais.map((b) => (
              <CartaoLateral
                key={b.posicao}
                banner={b}
                posicao={b.posicao}
                acao={acaoDoLink(b.link, nav)}
              />
            ))}
          </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Um dos dois cartões ao lado do carrossel.
 *
 * A cor e o ícone são da POSIÇÃO (o de cima é verde, com o caminhão; o de
 * baixo é cobre, com a etiqueta): são a identidade da home, e não conteúdo. O
 * que o painel troca é o texto, o destino e, se quiser, uma foto de fundo —
 * que entra sob um véu escuro, para o título continuar legível.
 */
function CartaoLateral({ banner, posicao, acao }: {
  banner: SideBanner;
  posicao: number;
  acao: (() => void) | null;
  key?: React.Key;
}) {
  const verde = posicao === 0;
  const Icone = verde ? Truck : Tag;
  const temFoto = safeImageSrc(banner.image) !== '';
  const claro = verde || temFoto; // texto claro sobre fundo escuro

  const conteudo = (
    <>
      {temFoto ? (
        <>
          <ImagemDeBanner src={banner.image} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" />
        </>
      ) : (
        <>
          <Icone
            size={120}
            className={`absolute -right-5 -bottom-6 group-hover:scale-110 transition-transform duration-500 ${
              verde ? 'text-white/10' : 'text-brand-ink/10'
            }`}
          />
          <div
            className={`absolute -top-8 -left-8 w-32 h-32 rounded-full blur-2xl pointer-events-none ${
              verde ? 'bg-brand-gold/10' : 'bg-white/25'
            }`}
          />
          <div
            className={`relative w-10 h-10 rounded-full backdrop-blur-sm flex items-center justify-center ${
              verde ? 'bg-white/15 text-brand-gold' : 'bg-white/35'
            }`}
          >
            <Icone size={20} />
          </div>
        </>
      )}
      <div className="relative mt-auto">
        <p className="text-base sm:text-lg font-extrabold leading-tight">{banner.title}</p>
        {banner.subtitle !== '' && (
          <p className={`text-xs mt-0.5 ${claro ? 'text-white/80' : 'text-brand-ink/75'}`}>
            {banner.subtitle}
          </p>
        )}
      </div>
    </>
  );

  const classes = `relative rounded-2xl overflow-hidden bg-gradient-to-br p-5 sm:p-6 text-left flex flex-col justify-between h-[120px] sm:h-[170px] lg:h-[200px] group ${
    verde
      ? 'from-brand-green-900 via-brand-green-700 to-brand-green-500'
      : 'from-brand-copper via-brand-rose-deep to-brand-rose'
  } ${claro ? 'text-white' : 'text-brand-ink'}`;

  if (acao === null) return <div className={classes}>{conteudo}</div>;
  return (
    <button onClick={acao} className={`${classes} hover:shadow-xl transition-shadow cursor-pointer`}>
      {conteudo}
    </button>
  );
}

