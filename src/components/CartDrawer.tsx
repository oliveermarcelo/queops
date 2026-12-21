/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, ShoppingBag, Trash2, ArrowRight, Minus, Plus, Truck, ShieldCheck, Lock, QrCode, Hammer } from 'lucide-react';
import { motion } from 'motion/react';
import { CartItem } from '../types';
import { safeImageSrc } from '../utils/safeUrl';
import { brl } from '../utils/currency';
import { diasUteis, fabricacaoPara } from '../utils/prazo';
import { useCatalog } from '../catalog/CatalogContext';
import ModalShell from './ModalShell';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export default function CartDrawer({
  isOpen, onClose, cartItems, onUpdateQty, onRemoveItem, onProceedToCheckout,
}: CartDrawerProps) {
  const { settings } = useCatalog();
  // Venda sob encomenda: o prazo só vale quando a quantidade passa do saldo.
  const encomenda = settings?.madeToOrder === true;

  if (!isOpen) return null;

  // Estimativa: as regras de frete (faixa de CEP, UF) dependem do endereço,
  // que só existe no checkout. Aqui usamos o valor padrão da loja e deixamos
  // claro que o número final é calculado no servidor, na finalização.
  const freeShippingFrom = settings?.freeShippingFrom ?? 0;
  const shippingFrom = settings?.shippingFrom ?? 0;

  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const itemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  // Regra de frete grátis desligada (minOrder 0) = loja sem frete grátis:
  // nada de barra de progresso nem "Faltam R$ 0,00".
  const freeShippingOn = freeShippingFrom > 0;
  const hasFreeShipping = freeShippingOn && subtotal >= freeShippingFrom;
  /*
   * Sem CEP não há frete de verdade: o valor depende do destino (Correios ou
   * regras do painel). Só mostramos número quando temos um — o grátis por
   * valor mínimo ou o "a partir de" configurado. Valor padrão 0 significa
   * "não configurado", e nunca vira "Grátis".
   */
  const shippingKnown = hasFreeShipping || shippingFrom > 0;
  const shipping = hasFreeShipping ? 0 : shippingFrom;
  const total = subtotal + (shippingKnown ? shipping : 0);
  const progress = freeShippingFrom > 0 ? Math.min(100, (subtotal / freeShippingFrom) * 100) : 100;
  const remaining = Math.max(0, freeShippingFrom - subtotal);

  /*
   * Desconto do Pix: o mesmo empurrãozinho do frete grátis.
   *
   * A conta usa o subtotal dos produtos, sem frete — é a regra do servidor, e
   * o texto diz "em produtos" com todas as letras justamente para o cliente
   * não somar o frete e achar que já chegou. Aqui vale calcular na tela: esta
   * gaveta ainda não tem CEP nem cotação, então não há pedido no servidor
   * para consultar; o valor cobrado, esse sim, vem sempre de lá.
   */
  const pixPct = settings?.pixDiscountPct ?? 0;
  const pixMin = settings?.pixMinOrder ?? 0;
  const pixTemRegra = pixPct > 0 && pixMin > 0;
  const pixLiberado = pixTemRegra && subtotal >= pixMin;
  const pixFaltam = Math.max(0, pixMin - subtotal);

  // Prazo de fabricação da sacola: o da peça mais demorada.
  const fabricacao = cartItems.reduce(
    (maior, item) => Math.max(maior, fabricacaoPara(item.product, item.quantity, encomenda)), 0,
  );

  return (
    <ModalShell
      onClose={onClose}
      labelledBy="cart-drawer-title"
      overlayClassName="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
      className="w-full max-w-md h-full"
    >
      <motion.div
        id="cart-drawer-container"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative bg-brand-cream w-full h-full shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <ShoppingBag className="w-6 h-6 text-primary-blue" />
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-brand-red text-white text-[10px] font-bold h-4.5 w-4.5 min-w-[18px] px-1 rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </div>
            <h2 id="cart-drawer-title" className="text-lg font-extrabold text-gray-900">Sua sacola</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {cartItems.length === 0 ? (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <div className="w-20 h-20 rounded-full bg-primary-blue/5 flex items-center justify-center mb-4">
              <ShoppingBag className="w-9 h-9 text-primary-blue/40" />
            </div>
            <h4 className="text-base font-bold text-gray-700 mb-1">Sua sacola está vazia</h4>
            <p className="text-sm text-gray-400 max-w-xs leading-relaxed mb-6">
              Escolha pirâmides, cristais e incensos e adicione à sua sacola.
            </p>
            <button
              onClick={onClose}
              className="py-3 px-7 rounded-full bg-primary-blue text-white text-xs font-bold uppercase tracking-widest hover:bg-primary-container transition"
            >
              Explorar produtos
            </button>
          </div>
        ) : (
          <>
            {/* Free shipping progress — só quando a loja tem frete grátis por valor */}
            {freeShippingOn && (
            <div className="px-5 pt-4 pb-3 bg-white border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-2 mb-2">
                <Truck size={15} className={hasFreeShipping ? 'text-emerald-500' : 'text-primary-blue'} />
                {hasFreeShipping ? (
                  <p className="text-xs font-semibold text-emerald-600">Você ganhou frete grátis! 🎉</p>
                ) : (
                  <p className="text-xs text-gray-600">
                    Faltam <strong className="text-primary-blue">{brl(remaining)}</strong> para o <strong>frete grátis</strong>
                  </p>
                )}
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${hasFreeShipping ? 'bg-emerald-500' : 'bg-gradient-to-r from-primary-blue to-primary-container'}`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              {pixTemRegra && (
                <div className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-gray-100">
                  <QrCode size={15} className={pixLiberado ? 'text-emerald-500' : 'text-gray-400'} />
                  {pixLiberado ? (
                    <p className="text-xs font-semibold text-emerald-600">
                      Você garantiu {pixPct}% de desconto pagando no Pix
                    </p>
                  ) : (
                    <p className="text-xs text-gray-600">
                      Faltam <strong className="text-primary-blue">{brl(pixFaltam)}</strong> em
                      produtos para <strong>{pixPct}% de desconto no Pix</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cartItems.map((item) => {
                const lineTotal = item.product.price * item.quantity;
                return (
                  <div
                    id={`cart-row-${item.product.id}`}
                    key={item.product.id}
                    className="bg-white p-3 rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(43,49,37,0.04)] flex gap-3 group"
                  >
                    {/* Image */}
                    <div className="w-20 h-20 bg-gray-50 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden">
                      <img src={safeImageSrc(item.product.image)} alt={item.product.name} className="max-h-full max-w-full object-contain p-1.5" referrerPolicy="no-referrer" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[9px] font-bold text-primary-blue uppercase tracking-widest block">{item.product.categoryLabel}</span>
                            <h4 className="text-sm font-bold text-gray-800 leading-snug line-clamp-2">{item.product.name}</h4>
                            {/* Qual peça da sacola é a que estica o prazo. */}
                            {fabricacaoPara(item.product, item.quantity, encomenda) > 0 && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                                <Hammer size={10} aria-hidden="true" />
                                Fabricação: até {diasUteis(fabricacaoPara(item.product, item.quantity, encomenda))}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => onRemoveItem(item.product.id)}
                            className="p-1.5 text-gray-300 hover:text-brand-red rounded-lg hover:bg-red-50 transition-colors flex-shrink-0"
                            title="Remover"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        {/* Stepper */}
                        <div className="flex items-center bg-gray-50 border border-gray-150 rounded-full h-8">
                          <button
                            onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                            className="w-8 h-full flex items-center justify-center text-gray-500 hover:text-primary-blue rounded-l-full transition-colors"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-sm font-bold text-gray-800">{item.quantity}</span>
                          <button
                            onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                            className="w-8 h-full flex items-center justify-center text-gray-500 hover:text-primary-blue rounded-r-full transition-colors"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-gray-900">{brl(lineTotal)}</p>
                          {item.quantity > 1 && (
                            <p className="text-[10px] text-gray-400">{brl(item.product.price)} cada</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="bg-white border-t border-gray-100 px-5 pt-4 pb-5 flex-shrink-0 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span><span>{brl(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Frete estimado</span>
                  <span className={hasFreeShipping ? 'text-emerald-600 font-semibold' : ''}>
                    {hasFreeShipping
                      ? 'Grátis'
                      : shippingKnown
                        ? `a partir de ${brl(shipping)}`
                        : 'calculado no checkout'}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-gray-200">
                  <span className="font-bold text-gray-900">{shippingKnown ? 'Total estimado' : 'Total sem frete'}</span>
                  <span className="text-2xl font-extrabold text-primary-blue">{brl(total)}</span>
                </div>
                <p className="text-[11px] text-gray-400 pt-1">
                  O frete exato depende do CEP e é calculado na finalização.
                </p>
                {/*
                  Vale o MAIOR prazo, não a soma: as peças são produzidas em
                  paralelo e seguem juntas. É a mesma regra do servidor.
                */}
                {fabricacao > 0 && (
                  <p id="cart-production-notice" className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 leading-snug">
                    Sua sacola tem peça de fabricação própria: o pedido é enviado em até{' '}
                    <strong>{diasUteis(fabricacao)}</strong>, mais o prazo do frete.
                  </p>
                )}
              </div>

              <button
                id="btn-checkout"
                onClick={onProceedToCheckout}
                className="w-full py-4 bg-brand-red hover:bg-[#82502d] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-md active:scale-[0.98] cursor-pointer"
              >
                Finalizar compra
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-gray-400 pt-1">
                <span className="inline-flex items-center gap-1"><Lock size={12} /> Compra segura</span>
                <span className="inline-flex items-center gap-1"><ShieldCheck size={12} className="text-emerald-500" /> Dados protegidos</span>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </ModalShell>
  );
}
