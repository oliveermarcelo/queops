/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Small shared UI primitives for the admin panel.
 */

import React from 'react';

// Reexporta o helper único de moeda (src/utils/currency.ts) — antes existia
// uma segunda implementação aqui, que podia divergir da usada na loja.
export { brl } from '../utils/currency';

export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

export function Card(
  { children, className = '', id }:
  { children: React.ReactNode; className?: string; id?: string; key?: React.Key },
) {
  return (
    <div id={id} className={`bg-white rounded-xl border border-gray-200 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function PageActions({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2 flex-wrap">{children}</div>;
}

export function Btn({
  children, onClick, variant = 'primary', type = 'button', className = '', disabled, autoFocus,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  className?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Explicação no hover — para um botão cujo rótulo é curto demais. */
  title?: string;
}) {
  const styles = {
    primary: 'bg-primary-blue hover:bg-primary-container text-white',
    ghost: 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50',
    danger: 'bg-brand-red/90 hover:bg-brand-red text-white',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      title={title}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label, children, extra,
}: {
  label: string; children: React.ReactNode; key?: React.Key;
  /** Controle pequeno à direita do rótulo (o cadeado do ERP, por exemplo). */
  extra?: React.ReactNode;
}) {
  if (extra === undefined || extra === null || extra === false) {
    return (
      <label className="block">
        <span className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">{label}</span>
        {children}
      </label>
    );
  }
  /*
   * Com controle ao lado, o rótulo e o botão ficam FORA um do outro: botão
   * dentro de <label> faz o toque no cadeado também focar o campo, e no
   * celular isso abre o teclado por cima do que a pessoa acabou de tocar.
   */
  return (
    <div className="block">
      <div className="flex items-end justify-between gap-2 mb-1.5">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider min-w-0">{label}</span>
        <span className="flex-shrink-0">{extra}</span>
      </div>
      <label className="block">
        <span className="sr-only">{label}</span>
        {children}
      </label>
    </div>
  );
}

export const inputCls =
  'w-full border border-gray-200 rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-blue/20 focus:border-primary-blue';

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    paid: 'bg-blue-100 text-blue-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-emerald-100 text-emerald-700',
    canceled: 'bg-gray-200 text-gray-600',
    connected: 'bg-emerald-100 text-emerald-700',
    error: 'bg-red-100 text-red-700',
    unknown: 'bg-gray-100 text-gray-500',
  };
  const labels: Record<string, string> = {
    pending: 'Pendente', paid: 'Pago', shipped: 'Enviado',
    delivered: 'Entregue', canceled: 'Cancelado',
    connected: 'Conectado', error: 'Erro', unknown: 'Não testado',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${map[status] ?? 'bg-gray-100 text-gray-500'}`}>
      {labels[status] ?? status}
    </span>
  );
}

/**
 * Diálogo de confirmação do painel.
 *
 * Substitui o `confirm()` nativo, que ignorava o visual do sistema, não dava
 * para rotular a ação destrutiva e bloqueava a aba inteira.
 */
export function ConfirmDialog({
  title, message, confirmLabel = 'Confirmar', onConfirm, onCancel, danger = true,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-msg"
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6"
      >
        <h3 id="confirm-title" className="font-extrabold text-gray-900">{title}</h3>
        {/*
          `whitespace-pre-line` para que uma confirmação com vários parágrafos
          possa separá-los. Sem isso, avisar sobre três consequências diferentes
          vira um bloco corrido — e a terceira, que costuma ser a pior, se perde
          no meio.
        */}
        <p id="confirm-msg" className="text-sm text-gray-500 mt-2 leading-relaxed whitespace-pre-line">
          {message}
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
          <Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm} autoFocus>
            {confirmLabel}
          </Btn>
        </div>
      </div>
    </div>
  );
}
