/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Mail, Check, AlertCircle, Instagram, Facebook, Phone, MapPin, Clock,
  CreditCard, QrCode, Barcode, ShieldCheck, ArrowRight, Send,
} from 'lucide-react';
import logoWhite from '../assets/logo-white.svg';
import { LOJA } from '../config';
import { useCatalog } from '../catalog/CatalogContext';
import { LEGAL_DOCS, LegalDoc } from '../legal';

interface FooterProps {
  onSelectCategory: (categoryId: string) => void;
  onOpenStory: () => void;
  onOpenCertifications: () => void;
  onOpenLegal: (doc: LegalDoc) => void;
}

export default function Footer({ onSelectCategory, onOpenStory, onOpenCertifications, onOpenLegal }: FooterProps) {
  const { menu } = useCatalog();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      setNewsletterStatus('error');
      return;
    }
    setNewsletterStatus('success');
    setNewsletterEmail('');
    setTimeout(() => setNewsletterStatus('idle'), 3000);
  };

  return (
    <footer id="main-footer" className="relative bg-[#1b2b18] text-white overflow-hidden">
      <div className="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-brand-gold/5 blur-3xl pointer-events-none" />

      {/* Newsletter band */}
      <div className="relative border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="text-center lg:text-left">
            <h3 className="text-xl sm:text-2xl font-extrabold">
              Receba novidades e ofertas <span className="text-brand-gold">exclusivas</span>
            </h3>
            <p className="text-sm text-white/60 mt-1">Cadastre seu e-mail e seja o primeiro a saber das novidades.</p>
          </div>
          <form onSubmit={handleSubscribe} className="w-full lg:w-auto">
            <div className="flex gap-2 w-full lg:w-[420px]">
              <input
                type="email"
                placeholder="Seu melhor e-mail"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="flex-1 text-sm rounded-xl px-4 py-3 bg-white/10 border border-white/15 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-brand-gold/40 focus:border-brand-gold/50"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-rose-deep hover:bg-brand-rose text-brand-ink font-bold text-sm uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Send size={15} /> Cadastrar
              </button>
            </div>
            {newsletterStatus === 'success' && (
              <p className="text-xs text-emerald-300 font-medium flex items-center gap-1 mt-2"><Check size={13} /> E-mail registrado com sucesso!</p>
            )}
            {newsletterStatus === 'error' && (
              <p className="text-xs text-red-300 font-medium flex items-center gap-1 mt-2"><AlertCircle size={13} /> Informe um e-mail válido.</p>
            )}
          </form>
        </div>
      </div>

      {/* Main columns */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-4 space-y-5">
            <img src={logoWhite} alt="Quéops Pirâmides" className="h-12 w-auto" />
            <p className="text-sm text-white/60 leading-relaxed max-w-xs">
              Loja Quéops Pirâmides: desde 1996 fabricamos pirâmides de cobre e, desde 2019,
              lapidamos pirâmides de cristal, todas proporcionais à Grande Pirâmide de Quéops.
              Oferecemos pirâmides em diversos modelos e tamanhos, cristais, incensos,
              aromaterapia e presentes exclusivos que inspiram energia, espiritualidade e
              harmonia. Visite nossa loja física ou compre online.
            </p>
            <div className="flex items-center gap-2.5">
              {[Instagram, Facebook].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-brand-gold hover:text-primary-blue flex items-center justify-center text-white/80 transition-colors"
                >
                  <Icon size={17} />
                </a>
              ))}
              <a
                href={LOJA.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#25D366] flex items-center justify-center text-white/80 hover:text-white transition-colors"
                title="WhatsApp"
              >
                <Phone size={16} />
              </a>
            </div>
          </div>

          {/* Categorias */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-sm mb-4">Categorias</h4>
            {/*
              As categorias vêm do menu da loja, na mesma ordem. Antes eram
              cinco nomes escritos à mão, com link para lugar nenhum — e
              "Incensos" e "Decoração" nem existem com esse nome no catálogo.

              Uma coluna só: o bloco é estreito, e nomes como "Radiestesia e
              Instrumentos" quebrariam em três linhas se fossem duas.
            */}
            <ul id="footer-categories" className="space-y-2.5 text-sm text-white/60">
              {/* "Destaques" e "Novidades" são vitrines, não categorias. */}
              {menu.filter((c) => c.featured !== true).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(c.id)}
                    className="text-left hover:text-brand-gold transition-colors"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Institucional */}
          <div className="lg:col-span-3">
            <h4 className="font-bold text-sm mb-4">Institucional</h4>
            <ul className="space-y-2.5 text-sm text-white/60">
              <li><button onClick={onOpenStory} className="hover:text-brand-gold transition-colors">Sobre nós</button></li>
              <li><button onClick={onOpenCertifications} className="hover:text-brand-gold transition-colors">Qualidade & Selos</button></li>
              {/*
                Documento legal é `<a>` com href de verdade, e não botão.
                Continua abrindo sem recarregar a página, mas dá para abrir em
                nova aba, copiar o endereço e ser indexado — coisas que a loja
                precisa ter para uma política de troca, e que um botão não faz.

                Só entram aqui os documentos que existem: privacidade e termos
                de uso apontavam para "#privacidade" e "#termos", que não
                levavam a lugar nenhum. Link que não abre nada é pior do que
                link nenhum quando o assunto é informação obrigatória.
              */}
              {LEGAL_DOCS.map((doc) => (
                <li key={doc.slug}>
                  <a
                    href={`/${doc.slug}`}
                    onClick={(e) => {
                      // Clique com Ctrl/Cmd ou botão do meio abre em nova aba:
                      // é do navegador, não nosso.
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                      e.preventDefault();
                      onOpenLegal(doc);
                    }}
                    className="hover:text-brand-gold transition-colors"
                  >
                    {doc.navLabel}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Atendimento */}
          <div className="col-span-2 lg:col-span-3">
            <h4 className="font-bold text-sm mb-4">Atendimento</h4>
            <ul className="space-y-3 text-sm text-white/60">
              <li className="flex items-start gap-2.5">
                <Phone size={16} className="text-brand-gold mt-0.5 flex-shrink-0" />
                <a href={LOJA.telefoneLink} className="hover:text-brand-gold transition-colors">{LOJA.telefone}</a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail size={16} className="text-brand-gold mt-0.5 flex-shrink-0" />
                <a href={`mailto:${LOJA.email}`} className="hover:text-brand-gold transition-colors break-all">{LOJA.email}</a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock size={16} className="text-brand-gold mt-0.5 flex-shrink-0" />
                <span>{LOJA.horario}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="text-brand-gold mt-0.5 flex-shrink-0" />
                <span>{LOJA.endereco}<br />{LOJA.cidade}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Trust + payments */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-2 text-sm text-white/60">
            <ShieldCheck size={18} className="text-emerald-400" />
            Site seguro · seus dados protegidos
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/40 uppercase tracking-wider">Pagamento:</span>
            {[CreditCard, QrCode, Barcode].map((Icon, i) => (
              <div key={i} className="w-10 h-7 rounded-md bg-white/10 flex items-center justify-center text-white/70">
                <Icon size={16} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legal bar */}
      <div className="relative border-t border-white/10 bg-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center sm:flex sm:items-center sm:justify-between text-[11px] text-white/40 gap-4">
          <p>© {new Date().getFullYear()} Quéops Pirâmides. Todos os direitos reservados.</p>
          <p className="font-mono mt-2 sm:mt-0">
            {LOJA.razaoSocial} · {LOJA.cnpj}
            <a href="/admin" className="ml-2 text-white/30 hover:text-brand-gold transition-colors">· Admin</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
