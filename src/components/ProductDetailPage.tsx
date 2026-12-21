/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft, ShoppingCart, Check, Info, Shield, Award,
  Truck, ChevronRight, Star, Heart, Share2, Minus, Plus,
  QrCode, CreditCard, BadgeCheck, Leaf, Clock, Package, Hammer,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../types';
import { safeImageSrc } from '../utils/safeUrl';
import { brlNumber } from '../utils/currency';
import {
  diasDeFabricacao, diasUteis, disponivel, fabricacaoPara, podeEncomendar,
} from '../utils/prazo';
import { api } from '../api/client';
import { useCatalog } from '../catalog/CatalogContext';
import { INSTALLMENTS } from '../config';

interface ProductDetailPageProps {
  product: Product;
  products: Product[];
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
}

interface ShippingEstimate {
  shipping: number;
  shippingLabel: string;
  deliveryDays: number;
  /** Dias úteis de fabricação da peça. Ausente em servidor antigo = 0. */
  productionDays?: number;
  /** Transporte + fabricação: o prazo que o cliente deve ler. */
  totalDays?: number;
  /** Qual das opções cotadas está valendo neste valor. */
  shippingChoice?: string;
  uf: string;
  /**
   * Por que os Correios não cotaram este frete.
   *
   * O servidor só manda este campo para quem está logado no painel — o cliente
   * nunca o recebe. É o que permite descobrir na própria tela, sem SSH, se o
   * valor saiu da tabela fixa porque falta o CEP de origem ou porque a API dos
   * Correios recusou a cotação.
   */
  shippingNote?: string;
  /** Transportadoras cotadas. Aqui só para mostrar — a escolha é no checkout. */
  shippingOptions?: { id: string; label: string; price: number; days: number }[];
}

export default function ProductDetailPage({
  product: base,
  products,
  onBack,
  onAddToCart,
  onSelectProduct,
}: ProductDetailPageProps) {
  const { settings, productById } = useCatalog();
  // Venda sob encomenda: peça fabricada vende sem saldo (ver utils/prazo.ts).
  const encomenda = settings?.madeToOrder === true;

  /*
   * ESTA PÁGINA RECEBE O GRUPO E MOSTRA A VARIAÇÃO.
   *
   * `base` é o que a vitrine entregou: um produto solto, ou o card de um grupo
   * (com nome, foto e texto do grupo, e o menor preço entre as variações).
   * `product`, logo abaixo, é a PEÇA EFETIVA: o mesmo objeto com preço,
   * estoque, peso, SKU e foto trocados pelos da variação escolhida.
   *
   * A troca acontece num lugar só, de propósito. Daqui para baixo a página
   * inteira — preço, parcelamento, Pix, frete, estoque, galeria — continua
   * lendo `product` como sempre leu, sem saber que existe variação. Espalhar
   * "se for grupo, use a variação" por trinta lugares garantiria que um deles
   * ficasse para trás, e seria justamente o que mostra o preço errado.
   *
   * O que NÃO é trocado: nome, descrição e categoria. Eles são do grupo. É o
   * ponto de agrupar — a página é uma só, com um texto só.
   */
  const grupo = base.group;
  const variacoesOrdenadas = useMemo(
    () => [...(grupo?.variants ?? [])].sort((a, b) => a.position - b.position),
    [grupo],
  );

  /** A variação que casa com uma combinação de valores, se existir. */
  const acharVariacao = useCallback((valores: Record<string, string>) => (
    variacoesOrdenadas.find(
      (v) => (grupo?.axes ?? []).every((e) => v.values[e.name] === valores[e.name]),
    )
  ), [variacoesOrdenadas, grupo]);

  /*
   * A pré-seleção é a primeira variação ATIVA E COM ESTOQUE.
   *
   * Abrir a página já esgotado, tendo tamanho disponível ao lado, faz o
   * visitante ir embora achando que a peça acabou. Quando nenhuma tem estoque,
   * cai para a primeira ativa: a página mostra a peça e diz que está
   * indisponível, que é a informação verdadeira.
   */
  const valoresIniciais = useMemo(() => {
    if (grupo === undefined) return {};
    const viva = (v: typeof variacoesOrdenadas[number]) => {
      const p = productById(v.productId);
      return p !== undefined && p.active !== false;
    };
    const escolhida = variacoesOrdenadas.find(
      (v) => viva(v) && disponivel(productById(v.productId), encomenda),
    ) ?? variacoesOrdenadas.find(viva) ?? variacoesOrdenadas[0];
    return escolhida?.values ?? {};
  }, [grupo, variacoesOrdenadas, productById, encomenda]);

  const [valores, setValores] = useState<Record<string, string>>(valoresIniciais);
  useEffect(() => { setValores(valoresIniciais); }, [valoresIniciais]);

  const variacao = grupo === undefined
    ? undefined
    : productById(acharVariacao(valores)?.productId ?? '');

  const product = useMemo<Product>(() => {
    if (variacao === undefined) return base;
    const capa = variacao.image !== '' ? variacao.image : base.image;
    return {
      ...base,
      price: variacao.price,
      oldPrice: variacao.oldPrice,
      stock: variacao.stock,
      weight: variacao.weight,
      weightLabel: variacao.weightLabel,
      // O prazo é da PEÇA: num mesmo grupo, um tamanho pode ser pronta entrega
      // e outro feito sob encomenda.
      productionDays: variacao.productionDays,
      sku: variacao.sku,
      image: capa,
      /*
       * A galeria é a da variação mais a capa do grupo.
       *
       * O contrato pede que a foto própria da variação apareça ao selecioná-la
       * — é ela que mostra a diferença entre as opções. A capa do grupo fica
       * logo atrás, e não some: é a foto de marketing da peça.
       */
      images: [
        ...(variacao.images ?? []),
        ...(base.image !== '' && base.image !== capa ? [base.image] : []),
      ],
    };
  }, [base, variacao]);

  /**
   * Um grupo com UMA variação só é um produto simples.
   *
   * Seletor com uma opção não oferece escolha nenhuma: é um clique a mais e um
   * campo a mais na tela para o visitante concluir que não tem o que decidir.
   */
  const mostrarSeletor = grupo !== undefined && variacoesOrdenadas.length > 1;
  const [quantity, setQuantity] = useState(1);
  const [successAnimation, setSuccessAnimation] = useState(false);
  const [activeTab, setActiveTab] = useState<'ficha' | 'garantias' | 'cuidados'>('ficha');
  const [isFavorite, setIsFavorite] = useState(false);

  // Simulação de frete — os valores vêm do servidor, com as regras do painel.
  const [cep, setCep] = useState('');
  const [shippingResult, setShippingResult] = useState<ShippingEstimate | null>(null);
  const [shippingError, setShippingError] = useState('');
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);

  /*
   * Mudou a quantidade, a simulação de frete envelhece: o peso é outro e, com
   * venda sob encomenda, o prazo também — duas unidades podem ser pronta
   * entrega e cinco, vinte dias. Some com o resultado antigo em vez de deixar
   * na tela um prazo que não vale mais.
   */
  useEffect(() => { setShippingResult(null); }, [quantity]);

  // Scroll to top when product changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setQuantity(1);
    setShippingResult(null);
    setShippingError('');
    setCep('');
    setActiveTab('ficha');
    setIsFavorite(false);
  }, [base]);

  /**
   * A melhor variação para uma opção, e se ela dá para comprar agora.
   *
   * A escolha olha o eixo clicado primeiro e o resto depois: quem clica em
   * "25cm" quer 25cm, e se a cor atual não existir nesse tamanho a página
   * ajusta a cor em vez de travar. Desabilitar por combinação exata parece
   * mais correto e na prática deixa o visitante preso — ele clica, nada
   * acontece, e conclui que o site está quebrado.
   */
  const opcaoDoEixo = useCallback((eixo: string, valor: string) => {
    const candidatas = variacoesOrdenadas.filter((v) => v.values[eixo] === valor);
    const vivas = candidatas.filter((v) => productById(v.productId)?.active !== false);
    const pontos = (v: typeof variacoesOrdenadas[number]) =>
      Object.entries(valores).filter(([k, val]) => k !== eixo && v.values[k] === val).length;
    const comEstoque = vivas
      .filter((v) => disponivel(productById(v.productId), encomenda))
      .sort((a, b) => pontos(b) - pontos(a));
    const quaisquer = [...vivas].sort((a, b) => pontos(b) - pontos(a));
    return {
      /** Existe no grupo e está ativa — aparece no seletor de qualquer forma. */
      existe: vivas.length > 0,
      /** Dá para comprar agora. Falso = esgotada, e o botão fica desabilitado. */
      disponivel: comEstoque.length > 0,
      alvo: comEstoque[0] ?? quaisquer[0],
    };
  }, [variacoesOrdenadas, productById, valores]);

  const handleDecrease = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrease = () => {
    setQuantity(quantity + 1);
  };

  const handleAddToCartClick = () => {
    /*
     * O carrinho recebe a VARIAÇÃO, nunca o grupo.
     *
     * É a regra dura do contrato com o ERP, e o motivo é um modo de falha
     * silencioso: se o item do pedido carregasse o código do grupo e esse
     * código por acaso existisse como produto no ERP, o pedido importaria o
     * produto errado, baixaria o estoque errado e emitiria nota fiscal errada,
     * sem alerta nenhum. `product` aqui tem o id do GRUPO — por isso a
     * variação é passada explicitamente.
     */
    onAddToCart(variacao ?? base, quantity);
    setSuccessAnimation(true);
    setTimeout(() => {
      setSuccessAnimation(false);
    }, 1500);
  };

  const subtotalSum = product.price * quantity;

  // Sale / pricing derived values
  const hasDiscount = !!product.oldPrice && (product.oldPrice as number) > product.price;
  const discountPct = hasDiscount
    ? Math.round((1 - product.price / (product.oldPrice as number)) * 100)
    : 0;
  const savings = hasDiscount ? (product.oldPrice as number) - product.price : 0;
  // Parcelamento e desconto do Pix saem das configurações da loja. O 0,95
  // cravado aqui não acompanhava o painel: mudar o percentual em
  // Configurações não alterava este preço, e o checkout cobrava outro valor.
  const parcelas = INSTALLMENTS;
  const installment = brlNumber(product.price / parcelas);
  const pixPct = settings?.pixDiscountPct ?? 0;
  const pixPrice = product.price * (1 - pixPct / 100);

  /*
   * Só anuncia o preço no Pix quando ESTE produto sozinho já garante o
   * desconto.
   *
   * Com mínimo configurado, o desconto depende do carrinho inteiro, não da
   * peça. Estampar "R$ 89,10 no Pix" numa peça de R$ 99 com mínimo de R$ 300
   * seria anunciar um preço que o checkout não vai cobrar — a mesma falha que
   * o carrinho e o checkout já tiveram com o frete. Abaixo do mínimo a página
   * diz a condição em vez do preço: é informação verdadeira e ainda funciona
   * como convite a levar mais uma peça.
   */
  const pixMin = settings?.pixMinOrder ?? 0;
  const pixValeNestaPeca = pixPct > 0 && (pixMin === 0 || product.price >= pixMin);

  /*
   * Fotos do produto: a capa e as extras, nessa ordem.
   *
   * `fotoAtivaSegura` existe porque o índice guardado pode ficar maior que a
   * lista quando o visitante troca de produto sem sair da página — o React
   * mantém o estado do componente, e o produto novo pode ter menos fotos. Sem
   * isso, a imagem principal sumiria.
   */
  const fotos = [product.image, ...(product.images ?? [])].filter((f) => f !== '');
  const [fotoAtiva, setFotoAtiva] = useState(0);
  const fotoAtivaSegura = fotoAtiva < fotos.length ? fotoAtiva : 0;
  const fotoAberta = fotos[fotoAtivaSegura] ?? product.image;

  /*
   * Rótulo de medida da peça: o texto cadastrado ou, na falta dele, o peso.
   *
   * Vem vazio na maior parte do catálogo, e antes disso a página desenhava a
   * pastilha e o "/" do preço com nada dentro — uma bolinha branca flutuando
   * sobre a foto de todo produto. Vazio agora significa não desenhar.
   */
  const medida = (product.weightLabel ?? '').trim() !== ''
    ? String(product.weightLabel).trim()
    : product.weight > 0
      ? `${brlNumber(product.weight)} kg`
      : '';

  /*
   * Fabricação própria: a peça é produzida depois da venda.
   *
   * Muda duas coisas nesta página. O selo de estoque deixa de dizer "pronta
   * entrega", que seria promessa falsa; e a simulação de frete passa a somar
   * estes dias ao prazo da transportadora, mostrando a conta.
   */
  // Stock signal
  const stock = product.stock ?? 0;
  const lowStock = stock > 0 && stock <= 6;
  /*
   * Sob encomenda: peça que a loja fabrica, com a venda sob encomenda ligada.
   * Ela nunca fica "indisponível", e o prazo de fabricação só vale quando a
   * quantidade escolhida passa do saldo — aí vale para o pedido inteiro.
   */
  const sobEncomenda = podeEncomendar(product, encomenda);
  const fabricacao = fabricacaoPara(product, quantity, encomenda);
  const fabricacaoDaPeca = diasDeFabricacao(product);
  const inStock = stock > 0 || product.stock === undefined || sobEncomenda;

  // Recommended products (filter out current product, prefer same category)
  const relatedProducts = useMemo(() => {
    const list = products.filter((p) => p.id !== product.id);
    const sameCategory = list.filter((p) => p.category === product.category);
    if (sameCategory.length > 0) {
      return sameCategory.slice(0, 4);
    }
    return list.slice(0, 4);
  }, [products, product]);

  /**
   * Consulta o frete real no servidor.
   *
   * A versão anterior "calculava" pelo primeiro dígito do CEP, com valores
   * fixos no código — não tinha relação com as regras de frete do painel e
   * ainda falava em "preservar o frescor dos produtos", texto herdado de uma
   * loja de alimentos.
   */
  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cep.replace(/\D/g, '').length !== 8) {
      setShippingError('Informe um CEP com 8 dígitos.');
      setShippingResult(null);
      return;
    }

    setIsCalculatingShipping(true);
    setShippingError('');
    try {
      const quote = await api.post<ShippingEstimate>('/checkout/quote', {
        // Frete da PEÇA escolhida: é o peso dela que vai na caixa.
        items: [{ productId: (variacao ?? base).id, quantity }],
        cep,
        payment: 'card',
      });
      setShippingResult(quote);
    } catch (err) {
      setShippingResult(null);
      setShippingError(err instanceof Error ? err.message : 'Não foi possível calcular o frete.');
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  /*
   * Os números do prazo, como o servidor os calculou.
   *
   * `fabricacaoCotada` vem da cotação, e não do produto em tela, porque é o
   * que vale para aquele cálculo — e cai no produto se o servidor for de antes
   * do campo existir. O total também tem reserva: sem `totalDays`, é a
   * estimativa por região mais a fabricação.
   */
  const fabricacaoCotada = shippingResult?.productionDays ?? fabricacao;
  const prazoTotal = shippingResult?.totalDays
    ?? ((shippingResult?.deliveryDays ?? 0) + fabricacaoCotada);

  const formatCepChange = (v: string) => {
    const raw = v.replace(/\D/g, '').substring(0, 8);
    if (raw.length > 5) {
      setCep(`${raw.substring(0, 5)}-${raw.substring(5)}`);
    } else {
      setCep(raw);
    }
  };

  const handleShare = async () => {
    const shareData = { title: product.name, text: product.description, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await navigator.clipboard.writeText(window.location.href);
    } catch {
      /* user dismissed share sheet — no-op */
    }
  };

  // Deterministic-but-pleasant rating from the SKU so it stays stable per product.
  const rating = useMemo(() => {
    const seed = [...(product.sku || product.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
    return { stars: 4.5 + (seed % 5) / 10, count: 40 + (seed % 160) };
  }, [product]);

  return (
    <div id="single-product-page-detail" className="pt-40 lg:pt-44 pb-20 bg-brand-cream text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb Navigation Line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-gray-400 mb-6">
          <button
            onClick={onBack}
            className="hover:text-primary-blue flex items-center gap-1 cursor-pointer font-semibold transition"
          >
            Catálogo
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="text-gray-400">{product.categoryLabel}</span>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="text-gray-700 font-semibold line-clamp-1">{product.name}</span>
        </div>

        {/* Back navigation button */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-primary-blue mb-8 transition-colors group cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" />
          <span>Voltar ao Catálogo</span>
        </button>

        {/* Core Product Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

          {/* ─────────── Left Column: Premium Visual Showcase ─────────── */}
          <div className="lg:col-span-6 lg:sticky lg:top-44 space-y-5">
            <div className="group relative bg-gradient-to-br from-white via-white to-gray-50/80 rounded-3xl border border-gray-150 p-8 sm:p-14 flex items-center justify-center shadow-[0_8px_40px_rgba(43,49,37,0.07)] overflow-hidden min-h-[380px] sm:min-h-[520px]">

              {/* Soft brand glow */}
              <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-primary-blue/[0.05] blur-3xl" />
              <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-brand-gold/[0.06] blur-3xl" />

              {/* Badges */}
              <div className="absolute top-6 left-6 flex flex-col gap-2 z-10">
                {hasDiscount && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-extrabold bg-brand-red text-white shadow-lg shadow-brand-red/20">
                    -{discountPct}% OFF
                  </span>
                )}
                {product.tag && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-primary-blue text-white shadow-lg shadow-primary-blue/20">
                    {product.tag}
                  </span>
                )}
              </div>

              {/* Wishlist + Share */}
              <div className="absolute top-6 right-6 flex flex-col gap-2 z-10">
                <button
                  onClick={() => setIsFavorite((f) => !f)}
                  title="Favoritar"
                  className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all active:scale-90 ${
                    isFavorite
                      ? 'bg-brand-red text-white border-brand-red'
                      : 'bg-white/80 text-gray-400 border-gray-150 hover:text-brand-red'
                  }`}
                >
                  <Heart className="w-4.5 h-4.5" fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  onClick={handleShare}
                  title="Compartilhar"
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-white/80 backdrop-blur-sm border border-gray-150 text-gray-400 hover:text-primary-blue transition-all active:scale-90"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Central high resolution image */}
              <img
                src={safeImageSrc(fotoAberta)}
                alt={product.name}
                className="relative max-h-[300px] sm:max-h-[420px] object-contain drop-shadow-[0_24px_40px_rgba(43,49,37,0.14)] transform group-hover:scale-105 transition-transform duration-700 ease-out"
                referrerPolicy="no-referrer"
              />

              {/* Medida da peça — só aparece quando existe algo para mostrar. */}
              {medida !== '' && (
                <div className="absolute bottom-6 right-6 bg-white/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs text-gray-600 border border-gray-150 font-bold shadow-sm">
                  {medida}
                </div>
              )}
            </div>

            {/*
              Miniaturas — só quando há mais de uma foto.
              Com uma foto só, uma fileira de uma miniatura embaixo da imagem
              não informa nada e ainda sugere que falta conteúdo.
            */}
            {fotos.length > 1 && (
              <div className="flex gap-2 flex-wrap justify-center">
                {fotos.map((foto, i) => (
                  <button
                    key={`${foto}-${i}`}
                    onClick={() => setFotoAtiva(i)}
                    aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                    aria-current={i === fotoAtivaSegura}
                    className={`w-16 h-16 rounded-xl border-2 bg-white overflow-hidden transition-all ${
                      i === fotoAtivaSegura
                        ? 'border-brand-copper shadow-sm'
                        : 'border-gray-150 hover:border-gray-300 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={safeImageSrc(foto)}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Quality Seals Row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Shield, color: 'text-primary-blue', bg: 'bg-primary-blue/5', t: 'Feito à Mão', s: 'Peça artesanal' },
                { icon: Award, color: 'text-brand-gold', bg: 'bg-amber-50', t: 'Proporção Fiel', s: 'Geometria de Quéops' },
                { icon: Leaf, color: 'text-emerald-500', bg: 'bg-emerald-50', t: 'Origem Selecionada', s: 'Materiais nobres' },
              ].map((seal) => (
                <div key={seal.t} className="bg-white p-4 rounded-2xl border border-gray-150/70 flex flex-col items-center text-center hover:shadow-md transition-shadow">
                  <div className={`w-9 h-9 rounded-full ${seal.bg} flex items-center justify-center mb-2`}>
                    <seal.icon className={`w-4.5 h-4.5 ${seal.color}`} />
                  </div>
                  <span className="text-[11px] font-bold text-gray-700 leading-tight">{seal.t}</span>
                  <span className="text-[10px] text-gray-400 mt-0.5">{seal.s}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ─────────── Right Column: Info, Price, Buy ─────────── */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white rounded-3xl border border-gray-150 p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_rgba(43,49,37,0.06)]">

              {/* Product Metadata */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-extrabold text-primary-blue uppercase tracking-widest">
                    {product.categoryLabel}
                  </span>
                  <span className="text-[11px] text-gray-400 font-mono">SKU {product.sku}</span>
                </div>

                <h1 className="text-2xl sm:text-[2rem] font-extrabold text-gray-900 leading-[1.15] tracking-tight">
                  {product.name}
                </h1>

                {/* Rating row */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 text-brand-gold"
                        fill={i <= Math.round(rating.stars) ? 'currentColor' : 'none'}
                        strokeWidth={i <= Math.round(rating.stars) ? 0 : 1.5}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-gray-700">{rating.stars.toFixed(1)}</span>
                  <span className="text-xs text-gray-400">({rating.count} avaliações)</span>
                </div>

                <p className="text-[15px] text-gray-500 leading-relaxed pt-1">
                  {product.description}
                </p>
              </div>

              {/* Price block */}
              <div className="bg-gradient-to-br from-gray-50 to-white p-5 rounded-2xl border border-gray-150/70 space-y-3">
                {hasDiscount && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400 line-through font-medium">
                      R$ {brlNumber(product.oldPrice as number)}
                    </span>
                    <span className="text-[11px] font-extrabold text-brand-red bg-brand-red/10 px-2 py-0.5 rounded-full">
                      Economize R$ {brlNumber(savings)}
                    </span>
                  </div>
                )}

                <div className="flex items-end justify-between gap-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-4xl font-black tracking-tight ${hasDiscount ? 'text-brand-copper' : 'text-brand-ink'}`}>
                      R$ {brlNumber(product.price)}
                    </span>
                    {medida !== '' && (
                      <span className="text-sm text-gray-400 font-semibold">/ {medida}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                  {pixValeNestaPeca ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-600">
                      <QrCode className="w-4 h-4" />
                      R$ {brlNumber(pixPrice)} no Pix
                      {` (${brlNumber(pixPct).replace(',00', '')}% off)`}
                    </span>
                  ) : pixPct > 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-600">
                      <QrCode className="w-4 h-4" />
                      {brlNumber(pixPct).replace(',00', '')}% no Pix a partir de R$ {brlNumber(pixMin)} em produtos
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-gray-500">
                    <CreditCard className="w-4 h-4 text-gray-400" />
                    {parcelas}x de R$ {installment} sem juros
                  </span>
                </div>
              </div>

              {/* Seletores de variação — um por eixo, na ordem do painel. */}
              {mostrarSeletor && (
                <div className="space-y-4">
                  {[...(grupo?.axes ?? [])].sort((a, b) => a.position - b.position).map((eixo) => (
                    <div key={eixo.name}>
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-sm font-bold text-gray-800">{eixo.name}</span>
                        <span className="text-sm text-gray-500">{valores[eixo.name] ?? ''}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[...eixo.options].sort((a, b) => a.position - b.position).map((o) => {
                          const { existe, disponivel, alvo } = opcaoDoEixo(eixo.name, o.value);
                          const escolhida = valores[eixo.name] === o.value;
                          /*
                            A opção esgotada NÃO SOME do seletor.
                            O comprador precisa ver que o tamanho existe e que
                            está esgotado — sumir faz parecer que a loja nunca
                            teve aquele tamanho, e ele procura em outro lugar.
                          */
                          return (
                            <button
                              key={o.value}
                              type="button"
                              disabled={!disponivel}
                              title={
                                !existe
                                  ? 'Esta combinação não existe'
                                  : !disponivel ? 'Esgotado no momento' : ''
                              }
                              onClick={() => { if (alvo) setValores(alvo.values); }}
                              className={`px-4 py-2 rounded-xl border text-sm font-semibold transition-colors ${
                                escolhida
                                  ? 'border-primary-blue bg-primary-blue text-white'
                                  : disponivel
                                    ? 'border-gray-200 text-gray-700 hover:border-primary-blue'
                                    : 'border-gray-100 text-gray-300 line-through cursor-not-allowed'
                              }`}
                            >
                              {o.value}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {/*
                    O SKU da variação escolhida já aparece no alto da página, e
                    muda junto com o seletor. Repeti-lo aqui era a mesma
                    informação duas vezes na mesma dobra.
                  */}
                </div>
              )}

              {/* Stock signal */}
              <div className="flex items-center gap-2 text-sm">
                {inStock ? (
                  /*
                    Estoque baixo aqui não é "vai acabar": a loja fabrica as
                    peças. São N prontas, e depois vêm outras. Por isso o tom
                    é neutro, verde e sem animação de urgência.

                    Com prazo de fabricação o aviso é o de baixo, e não este:
                    hoje o prazo entra na entrega mesmo havendo saldo, então
                    dizer "pronta entrega" ao lado de "leva até 20 dias para
                    ficar pronta" seria prometer duas coisas opostas.
                  */
                  sobEncomenda ? (
                    /*
                      Peça fabricada, com venda sob encomenda. O número é dito
                      sempre, e não só quando é baixo: é ele que separa
                      "chega em uma semana" de "chega em um mês".
                    */
                    stock > 0 ? (
                      <span id="detail-stock-ready" className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                        <BadgeCheck className="w-4 h-4 flex-shrink-0" />
                        {stock === 1 ? '1 unidade em estoque' : `${stock} unidades em estoque`} · pronta entrega
                      </span>
                    ) : (
                      <span id="detail-made-to-order" className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                        <Hammer className="w-4 h-4 flex-shrink-0" /> Feita sob encomenda
                      </span>
                    )
                  ) : fabricacao > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                      <BadgeCheck className="w-4 h-4" /> Disponível · fabricação própria
                    </span>
                  ) : lowStock ? (
                    <span id="detail-stock-ready" className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                      <BadgeCheck className="w-4 h-4" />
                      {stock === 1 ? '1 peça em pronta entrega' : `${stock} peças em pronta entrega`}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                      <BadgeCheck className="w-4 h-4" /> Em estoque · pronta entrega
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-400">
                    <Clock className="w-4 h-4" /> Indisponível no momento
                  </span>
                )}
              </div>

              {/*
                Prazo de fabricação, dito ANTES do botão de comprar.

                Quem descobre só no checkout que a peça leva dias para ficar
                pronta sente que foi enganado, mesmo que o prazo esteja lá. Aqui
                ele entra na decisão de compra, junto com preço e estoque.
              */}
              {inStock && fabricacao > 0 && (
                <div
                  id="detail-production-notice"
                  className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3"
                >
                  <Hammer className="w-4.5 h-4.5 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[13px] leading-snug text-amber-900 m-0">
                    {sobEncomenda && stock > 0 ? (
                      <>
                        <strong>Você escolheu mais do que temos pronto.</strong> O pedido passa a
                        ser sob encomenda: leva até <strong>{diasUteis(fabricacao)}</strong> para
                        ficar pronto e segue inteiro, de uma vez. Esse prazo é somado ao do frete.
                        Até {stock} {stock === 1 ? 'unidade' : 'unidades'}, sai como pronta entrega.
                      </>
                    ) : (
                      <>
                        <strong>Peça de fabricação própria.</strong> Leva até{' '}
                        <strong>{diasUteis(fabricacao)}</strong> para ficar pronta, e só então é
                        enviada. Esse prazo é somado ao do frete.
                      </>
                    )}
                  </p>
                </div>
              )}
              {/* Com saldo: avisa, sem alarde, o que acontece acima dele. */}
              {sobEncomenda && stock > 0 && fabricacao === 0 && (
                <p id="detail-made-to-order-hint" className="text-xs text-gray-500 leading-relaxed m-0">
                  Acima de {stock} {stock === 1 ? 'unidade' : 'unidades'}, o pedido é feito sob
                  encomenda: até {diasUteis(fabricacaoDaPeca)} para ficar pronto.
                </p>
              )}

              {/* Purchase Action Panel */}
              <div className="space-y-3 pt-5 border-t border-gray-100">
                <div className="flex items-stretch gap-3">
                  {/* Item counter */}
                  <div className="flex items-center border border-gray-200 rounded-2xl bg-white h-14 flex-shrink-0">
                    <button
                      onClick={handleDecrease}
                      disabled={quantity <= 1}
                      className="w-12 h-full flex items-center justify-center text-gray-500 hover:text-primary-blue disabled:opacity-30 disabled:hover:text-gray-500 transition-colors cursor-pointer"
                      title="Diminuir"
                    >
                      <Minus className="w-4 h-4" strokeWidth={3} />
                    </button>
                    <span id="detail-qty-indicator" className="w-12 text-center text-lg font-extrabold text-gray-800 tabular-nums">
                      {quantity}
                    </span>
                    <button
                      onClick={handleIncrease}
                      className="w-12 h-full flex items-center justify-center text-gray-500 hover:text-primary-blue transition-colors cursor-pointer"
                      title="Aumentar"
                    >
                      <Plus className="w-4 h-4" strokeWidth={3} />
                    </button>
                  </div>

                  {/* Primary Add to Cart Button */}
                  <button
                    id="detail-add-to-cart-btn"
                    onClick={handleAddToCartClick}
                    disabled={!inStock}
                    className={`flex-1 h-14 rounded-2xl text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-all text-white shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
                      successAnimation
                        ? 'bg-emerald-500 shadow-emerald-500/30'
                        : 'bg-primary-blue hover:bg-primary-container shadow-primary-blue/25'
                    }`}
                  >
                    {successAnimation ? (
                      <>
                        <Check className="w-5 h-5 animate-bounce" strokeWidth={3} />
                        <span>Adicionado!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-5 h-5" />
                        <span>Adicionar • R$ {brlNumber(subtotalSum)}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-center text-[11px] text-gray-400 flex items-center justify-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Compra 100% segura · seus dados protegidos
                </p>
              </div>
            </div>

            {/* Interactive Shipping ZIP Code Simulator */}
            <div className="bg-white rounded-3xl border border-gray-150 p-6 sm:p-7 space-y-4 shadow-[0_8px_30px_rgba(43,49,37,0.06)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-blue/10 flex items-center justify-center">
                  <Truck className="w-4.5 h-4.5 text-primary-blue" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-800">Calcular frete e prazo</h3>
                  <p className="text-[11px] text-gray-400">Informe o seu CEP para a entrega na sua casa.</p>
                </div>
              </div>

              <form onSubmit={handleCalculateShipping} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="01001-000"
                  value={cep}
                  onChange={(e) => formatCepChange(e.target.value)}
                  className="flex-1 min-w-0 text-sm border border-gray-200 rounded-xl px-4 py-3 bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-primary-blue/20 focus:border-primary-blue transition font-semibold tracking-wide"
                />
                <button
                  type="submit"
                  disabled={isCalculatingShipping}
                  className="px-6 bg-primary-blue hover:bg-primary-container text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isCalculatingShipping ? '...' : 'Simular'}
                </button>
              </form>

              {shippingError && (
                <p role="alert" className="text-xs text-brand-red font-medium">{shippingError}</p>
              )}

              {/* Resultado da simulação */}
              <AnimatePresence>
                {shippingResult && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl space-y-2.5">
                      <div className="flex justify-between text-[13px]">
                        <span className="text-gray-500 font-medium">Destino</span>
                        <span className="text-gray-800 font-semibold text-right">
                          {shippingResult.uf || 'Brasil'}
                        </span>
                      </div>
                      <div className="flex justify-between text-[13px]">
                        <span className="text-gray-500 font-medium">Modalidade</span>
                        <span className="text-gray-800 font-semibold">
                          {shippingResult.shippingLabel || 'Entrega padrão'}
                        </span>
                      </div>
                      <div className="flex justify-between text-[13px]">
                        <span className="text-gray-500 font-medium">
                          Frete para {quantity} {quantity === 1 ? 'unidade' : 'unidades'}
                        </span>
                        <span className="text-emerald-700 font-bold">
                          {shippingResult.shipping === 0 ? 'Grátis' : `R$ ${brlNumber(shippingResult.shipping)}`}
                        </span>
                      </div>
                      {/*
                        A CONTA DO PRAZO, à mostra.

                        Com fabricação, o total sozinho ("12 dias úteis") parece
                        frete lento. Mostrar as duas parcelas explica de onde o
                        número vem — e deixa claro que a transportadora não é o
                        gargalo.
                      */}
                      {fabricacaoCotada > 0 && (
                        <div className="border-t border-emerald-100 pt-2.5 space-y-2.5">
                          <div className="flex justify-between gap-3 text-[13px]">
                            <span className="text-gray-500 font-medium">Fabricação da peça</span>
                            <span className="text-gray-800 font-semibold text-right">
                              até {diasUteis(fabricacaoCotada)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-3 text-[13px]">
                            <span className="text-gray-500 font-medium">Transporte</span>
                            <span className="text-gray-800 font-semibold text-right">
                              até {diasUteis(Math.max(0, prazoTotal - fabricacaoCotada))}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between gap-3 text-[13px] border-t border-emerald-100 pt-2.5">
                        <span className="text-gray-500 font-medium">
                          {fabricacaoCotada > 0 ? 'Prazo total estimado' : 'Prazo estimado'}
                        </span>
                        <span className="text-primary-blue font-extrabold text-right">
                          {fabricacaoCotada > 0 ? 'até ' : ''}{diasUteis(prazoTotal)}
                        </span>
                      </div>
                      {/*
                        As transportadoras cotadas, quando há mais de uma. Aqui é
                        só informação — a escolha acontece no checkout, onde ela
                        vale para o pedido. Mostrar antes ajuda a decidir a compra
                        ("chega em 1 dia por R$ 39?"), que é o que esta página faz.
                      */}
                      {(shippingResult.shippingOptions?.length ?? 0) > 1 && (
                        <ul className="list-none p-0 m-0 pt-1 space-y-1">
                          {shippingResult.shippingOptions!.map((o) => (
                            <li key={o.id} className="flex justify-between text-[12px] text-gray-500">
                              <span className="truncate pr-2">{o.label}</span>
                              <span className="flex-shrink-0">
                                {o.price === 0 ? 'Grátis' : `R$ ${brlNumber(o.price)}`}
                                {/* Com fabricação, o número de cada opção já vem somado. */}
                                {o.days > 0
                                  ? ` · ${o.days + fabricacaoCotada} ${o.days + fabricacaoCotada === 1 ? 'dia' : 'dias'}`
                                  : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {fabricacaoCotada > 0 && (shippingResult.shippingOptions?.length ?? 0) > 1 && (
                        <p className="text-[11px] text-gray-500 leading-normal m-0">
                          Os prazos das opções acima já incluem a fabricação.
                        </p>
                      )}

                      {/*
                        Só chega para administradores; o cliente nunca vê.

                        O texto muda conforme ALGUMA transportadora ter cotado ou
                        não: dizer "este valor veio da tabela de frete" quando os
                        Correios cotaram e só o Melhor Envio falhou é afirmar o
                        contrário do que aconteceu — e manda investigar a coisa
                        errada.
                      */}
                      {shippingResult.shippingNote && (
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 leading-normal mt-1 mb-0">
                          <strong>Só você vê isto (painel):</strong>{' '}
                          {(shippingResult.shippingOptions?.length ?? 0) > 0
                            ? 'estas opções não incluem todos os provedores —'
                            : 'este valor veio da tabela de frete, não das transportadoras —'}{' '}
                          {shippingResult.shippingNote}
                        </p>
                      )}
                      <p className="text-[11px] text-gray-500 leading-normal pt-1">
                        Cada peça segue com embalagem reforçada para pirâmides e cristais. O valor
                        final é confirmado no checkout.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Detailed technical Tab selector for specs */}
        <div className="mt-14 bg-white rounded-3xl border border-gray-150 overflow-hidden shadow-[0_8px_30px_rgba(43,49,37,0.06)]">

          {/* Tab Button list headers */}
          <div className="flex border-b border-gray-150 bg-gray-50/50 overflow-x-auto">
            {([
              { id: 'ficha', label: 'Ficha Técnica', icon: Package },
              { id: 'garantias', label: 'Selos & Garantias', icon: Leaf },
              { id: 'cuidados', label: 'Cuidados', icon: Info },
            ] as const).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex-1 min-w-max py-4 px-5 text-center text-xs font-bold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
                  activeTab === t.id
                    ? 'border-b-2 border-primary-blue text-primary-blue bg-white'
                    : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content Display Area */}
          <div className="p-6 sm:p-8 min-h-[160px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'ficha' && (
                  <div className="space-y-4 max-w-3xl">
                    <h3 className="text-base font-bold text-gray-900">Sobre o produto</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {product.longDescription || product.description}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-150/40">
                        <span className="text-[11px] text-gray-400 block font-medium uppercase tracking-wider">Código (SKU)</span>
                        <span className="text-sm text-gray-800 font-bold">{product.sku}</span>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-150/40">
                        <span className="text-[11px] text-gray-400 block font-medium uppercase tracking-wider">Produção</span>
                        <span className="text-sm text-gray-800 font-bold">Artesanal · feito à mão</span>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-150/40">
                        <span className="text-[11px] text-gray-400 block font-medium uppercase tracking-wider">Marca</span>
                        <span className="text-sm text-gray-800 font-bold">Quéops Pirâmides</span>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-150/40">
                        <span className="text-[11px] text-gray-400 block font-medium uppercase tracking-wider">Categoria</span>
                        <span className="text-sm text-gray-800 font-bold">{product.categoryLabel}</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'garantias' && (
                  <div className="space-y-4 max-w-3xl">
                    <h3 className="text-base font-bold text-gray-900">Nossas garantias</h3>
                    <ul className="text-sm text-gray-600 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-150/40 space-y-2 list-disc list-inside">
                      <li>Fabricação e lapidação própria, com técnica exclusiva.</li>
                      <li>Todas as nossas pirâmides seguem as medidas proporcionais da Grande Pirâmide de Quéops.</li>
                      <li>Cristais com garantia de qualidade.</li>
                      <li>Embalagens especiais para envios nacionais e internacionais.</li>
                    </ul>
                    <div className="flex items-start gap-2.5 text-[13px] text-amber-700 bg-amber-50 rounded-xl p-4 border border-amber-100">
                      <Info className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
                      <span>Por serem feitas à mão, pequenas variações de cor, tom e acabamento tornam cada peça única.</span>
                    </div>
                  </div>
                )}

                {activeTab === 'cuidados' && (
                  <div className="space-y-4 max-w-3xl">
                    <h3 className="text-base font-bold text-gray-900">Cuidados e conservação</h3>
                    <ul className="text-sm text-gray-600 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-150/40 space-y-2 list-disc list-inside">
                      {/*
                        Instruções de limpeza dadas pela fabricante.
                        Cobre fechado e cobre vazado pedem tratamentos
                        OPOSTOS — cera num, palha de aço no outro —, por isso
                        cada um tem a sua linha, com a palavra que os distingue
                        em destaque. Juntar os dois numa frase só é o tipo de
                        economia que arruína a peça de quem leu rápido.
                      */}
                      <li>Limpeza dos cristais: somente com água corrente, por um minuto.</li>
                      <li>
                        Pirâmides de cobre <strong>fechadas</strong>: uma vez por ano, passar cera
                        “GrandPrix Amarela” com algodão seco.
                      </li>
                      <li>
                        Pirâmides de cobre <strong>vazadas</strong>: passar palha de aço seca, com
                        muita delicadeza.
                      </li>
                      <li>
                        Mantenha as pirâmides de cobre longe da umidade e não use outros produtos
                        de limpeza.
                      </li>
                    </ul>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Similar recommendations section */}
        <div id="product-detail-recommendations" className="mt-16 space-y-7">
          <div className="flex items-baseline justify-between border-b border-gray-150 pb-4">
            <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Você também vai gostar
            </h3>
            <span className="hidden sm:block text-xs text-gray-400 font-medium">Selecionados da mesma categoria</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((p) => {
              const pDiscount = !!p.oldPrice && (p.oldPrice as number) > p.price;
              return (
                <motion.div
                  id={`recommended-card-${p.id}`}
                  key={p.id}
                  whileHover={{ y: -4 }}
                  onClick={() => onSelectProduct(p)}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-150/70 hover:shadow-[0_16px_40px_rgba(43,49,37,0.12)] transition-shadow duration-300 flex flex-col h-full cursor-pointer group"
                >
                  {/* Image */}
                  <div className="aspect-square w-full bg-gradient-to-b from-gray-50/80 to-white p-4 flex items-center justify-center overflow-hidden relative">
                    {pDiscount && (
                      <span className="absolute top-3 left-3 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-red text-white shadow z-10">
                        -{Math.round((1 - p.price / (p.oldPrice as number)) * 100)}%
                      </span>
                    )}
                    <img
                      src={safeImageSrc(p.image)}
                      alt={p.name}
                      className="max-h-[130px] max-w-full object-contain transform group-hover:scale-110 transition-transform duration-500 drop-shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="px-4 pb-4 pt-1 flex flex-col flex-1 text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">{p.categoryLabel}</span>
                    <h4 className="text-sm font-bold text-gray-800 line-clamp-2 leading-snug group-hover:text-primary-blue transition-colors min-h-[2.5rem]">
                      {p.name}
                    </h4>
                    <div className="mt-auto pt-2.5">
                      {pDiscount && (
                        <span className="text-[11px] text-gray-400 line-through block">R$ {brlNumber(p.oldPrice as number)}</span>
                      )}
                      <div className="flex items-center justify-between">
                        <span className={`text-lg font-extrabold ${pDiscount ? 'text-brand-red' : 'text-gray-900'}`}>
                          R$ {brlNumber(p.price)}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart(p, 1);
                          }}
                          title="Adicionar à sacola"
                          className="w-9 h-9 rounded-full bg-primary-blue/5 text-primary-blue hover:bg-primary-blue hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                        >
                          <Plus className="w-4 h-4" strokeWidth={3} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
