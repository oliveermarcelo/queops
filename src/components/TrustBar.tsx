/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Truck, ShieldCheck, CreditCard, Headphones } from 'lucide-react';

const ITEMS = [
  { icon: Truck, title: 'Envio para o mundo', sub: 'Nacional e internacional' },
  // Textos pedidos pela lojista (dez/2026). O parcelamento e o desconto do Pix
  // continuam ditos onde valem: no preço do produto e no checkout.
  { icon: CreditCard, title: 'Pagamento', sub: 'Pix ou Cartão' },
  { icon: ShieldCheck, title: 'Fabricação Própria', sub: 'Feito à mão desde 1996' },
  { icon: Headphones, title: 'Atendimento', sub: 'Fale direto com a gente' },
];

export default function TrustBar() {
  return (
    <section className="bg-white border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-4">
        {ITEMS.map((it) => (
          <div key={it.title} className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-brand-green-100 text-brand-green-700 flex items-center justify-center flex-shrink-0">
              <it.icon size={20} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-gray-800">{it.title}</p>
              <p className="text-xs text-gray-600">{it.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
