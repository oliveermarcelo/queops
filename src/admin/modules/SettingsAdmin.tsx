/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { Card, Btn, Field, brl, inputCls } from '../ui';

export default function SettingsAdmin() {
  const { state, updateSettings, error, loading } = useAdmin();
  const [form, setForm] = useState(state.settings);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // A primeira carga chega depois da montagem: sincroniza o formulário.
  useEffect(() => {
    if (!loading) setForm(state.settings);
  }, [loading, state.settings]);

  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setSaved(false); };

  const handleSave = async () => {
    setBusy(true);
    await updateSettings(form);
    setBusy(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="p-6 space-y-4">
        <h2 className="font-bold text-gray-800">Dados da loja</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nome da loja">
            <input value={form.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} />
          </Field>
          <Field label="E-mail de contato">
            <input value={form.email} onChange={(e) => set({ email: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Telefone">
            <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={inputCls} />
          </Field>
          <Field label="WhatsApp (com DDI/DDD)">
            <input value={form.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} placeholder="5511999999999" className={inputCls} />
          </Field>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-bold text-gray-800">Pagamento</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Desconto no Pix (%)">
            <input type="number" step="1" min="0" max="100" value={form.pixDiscountPct}
              onChange={(e) => set({ pixDiscountPct: parseFloat(e.target.value) || 0 })} className={inputCls} />
          </Field>
          <Field label="Só a partir de (R$ em produtos)">
            <input type="number" step="0.01" min="0" value={form.pixMinOrder}
              onChange={(e) => set({ pixMinOrder: parseFloat(e.target.value) || 0 })} className={inputCls} />
          </Field>
        </div>
        {/*
          O texto muda conforme o valor: um aviso que descreve a regra que
          está valendo agora é conferível de relance; um que explica as duas
          possibilidades obriga a pessoa a descobrir em qual delas está.
        */}
        <p className="text-[11px] text-gray-500">
          {form.pixMinOrder > 0 ? (
            <>
              O desconto de <strong>{form.pixDiscountPct}%</strong> aparece quando os produtos
              somarem <strong>{brl(form.pixMinOrder)}</strong> ou mais. O frete e os cupons não
              entram nessa conta — é a mesma base do frete grátis. Abaixo disso, a loja mostra
              ao cliente quanto falta.
            </>
          ) : (
            <>Deixe <strong>0</strong> para o desconto valer em qualquer valor.</>
          )}
        </p>
        <p className="text-[11px] text-gray-400">
          Valores de frete ficam em <strong>Frete &amp; Entrega</strong>. Antes havia campos de frete
          também aqui, e eles não eram usados pelo checkout — duas telas diziam preços diferentes.
        </p>
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider pt-2">
          Formas de pagamento aceitas
        </p>
        <div className="flex flex-wrap gap-4 pt-1">
          {(['card', 'pix', 'boleto'] as const).map((m) => (
            <label key={m} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.payments[m]}
                onChange={(e) => set({ payments: { ...form.payments, [m]: e.target.checked } })}
                className="accent-primary-blue w-4 h-4"
              />
              {m === 'card' ? 'Cartão de crédito' : m === 'pix' ? 'Pix' : 'Boleto'}
            </label>
          ))}
        </div>
      </Card>

      {/*
        A cortina da loja.
        Fica num cartão próprio, e não no meio dos campos acima, porque é a
        única configuração desta tela que decide se existe loja para o cliente.
      */}
      <Card className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-bold text-gray-800">Loja aberta ao público</h3>
            <p className="text-xs text-gray-400 leading-relaxed max-w-2xl mt-0.5">
              Desligado, quem entrar no site vê um aviso em vez da vitrine, e nenhum pedido é
              aceito — nem por link direto, nem por aba aberta de ontem. <b>Nada é apagado:</b>{' '}
              produtos, pedidos e cadastros ficam onde estão, e tudo volta exatamente como
              estava quando você reabrir.
            </p>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={form.storeClosed !== true}
              onChange={(e) => set({ storeClosed: !e.target.checked })}
              className="accent-primary-blue w-5 h-5"
            />
            <span className={`text-sm font-bold ${
              form.storeClosed === true ? 'text-amber-700' : 'text-emerald-700'
            }`}>
              {form.storeClosed === true ? 'Fechada' : 'Aberta'}
            </span>
          </label>
        </div>

        {form.storeClosed === true && (
          <>
            <Field label="O que o visitante vê (opcional)">
              <textarea
                rows={3}
                value={form.closedMessage ?? ''}
                onChange={(e) => set({ closedMessage: e.target.value })}
                placeholder="Estamos preparando tudo com cuidado para receber você. Volte em breve."
                className={inputCls}
              />
            </Field>
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Enquanto estiver fechada, <b>você continua vendo a loja normalmente</b> por estar
              logada no painel — inclusive para testar uma compra. Para conferir o que o cliente
              vê, abra o site numa janela anônima.
            </p>
          </>
        )}
      </Card>

      {/*
        Venda sob encomenda. Cartão próprio pelo mesmo motivo da cortina: muda
        o que a loja aceita vender, não é um dado de cadastro.
      */}
      <Card className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-bold text-gray-800">Venda sob encomenda</h3>
            <p className="text-xs text-gray-400 leading-relaxed max-w-2xl mt-0.5">
              Vale só para produto com <b>prazo de fabricação</b> cadastrado. Ligado: havendo
              estoque, a peça sai como pronta entrega, sem o prazo; sem estoque (ou pedindo mais
              do que há), o produto <b>continua à venda</b> e o pedido inteiro leva o prazo de
              fabricação. Desligado: sem estoque o produto fica indisponível, e o prazo de
              fabricação é somado sempre.
            </p>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer select-none shrink-0">
            <input
              id="settings-made-to-order"
              type="checkbox"
              checked={form.madeToOrder === true}
              onChange={(e) => set({ madeToOrder: e.target.checked })}
              className="accent-primary-blue w-5 h-5"
            />
            <span className={`text-sm font-bold ${
              form.madeToOrder === true ? 'text-emerald-700' : 'text-gray-500'
            }`}>
              {form.madeToOrder === true ? 'Ligada' : 'Desligada'}
            </span>
          </label>
        </div>
        {form.madeToOrder === true && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Com isto ligado, o estoque desses produtos precisa ser o de <b>peças realmente
            prontas</b>. Um saldo "de enfeite", posto só para o produto aparecer, passa a ser
            prometido ao cliente como pronta entrega.
          </p>
        )}
      </Card>

      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] text-gray-400 max-w-sm">
          Estes valores valem para a loja inteira: o checkout usa o desconto do Pix e o mínimo de
          frete grátis daqui. As regras por estado e faixa de CEP ficam em “Frete &amp; Entrega”.
        </p>
        <div className="flex items-center gap-3">
          {error && (
            <span role="alert" className="text-xs text-brand-red font-medium inline-flex items-center gap-1">
              <AlertCircle size={14} /> {error}
            </span>
          )}
          {saved && !error && (
            <span className="text-xs text-emerald-600 font-medium inline-flex items-center gap-1">
              <CheckCircle2 size={14} /> Salvo!
            </span>
          )}
          <Btn onClick={handleSave} disabled={busy}><Save size={15} /> {busy ? 'Salvando…' : 'Salvar alterações'}</Btn>
        </div>
      </div>
    </div>
  );
}
