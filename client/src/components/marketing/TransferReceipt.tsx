'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';

export function TransferReceipt() {
  return (
    <div className="relative mx-auto w-full max-w-[390px]">
      <div className="pointer-events-none absolute inset-x-10 bottom-[-32px] h-32 rounded-full bg-accent/15 blur-[60px]" />

      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: -6 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="absolute -top-8 left-0 right-0 hidden items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-muted-2 md:flex">
          <span>Paris · origine</span>
          <span className="flex items-center gap-2">
            <span className="h-px w-10 bg-accent/60" />
            650
            <span className="h-px w-10 bg-accent/60" />
          </span>
          <span>Cotonou · arrivée</span>
        </div>
        <div className="relative">
          <div className="h-2 rounded-t-[4px] bg-[#171813]" />
          <svg
            viewBox="0 0 400 14"
            preserveAspectRatio="none"
            className="-mt-px block h-3 w-full"
          >
            <path
              d="M0 0 L0 7 L7 0 L14 7 L21 0 L28 7 L35 0 L42 7 L49 0 L56 7 L63 0 L70 7 L77 0 L84 7 L91 0 L98 7 L105 0 L112 7 L119 0 L126 7 L133 0 L140 7 L147 0 L154 7 L161 0 L168 7 L175 0 L182 7 L189 0 L196 7 L203 0 L210 7 L217 0 L224 7 L231 0 L238 7 L245 0 L252 7 L259 0 L266 7 L273 0 L280 7 L287 0 L294 7 L301 0 L308 7 L315 0 L322 7 L329 0 L336 7 L343 0 L350 7 L357 0 L364 7 L371 0 L378 7 L385 0 L392 7 L400 0 Z"
              fill="#171813"
            />
          </svg>
        </div>

        <div className="relative overflow-hidden bg-[#f3f0e7] px-7 pb-7 pt-6 text-[#171813] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.72)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 30%, #171813 0.6px, transparent 0.7px)',
              backgroundSize: '5px 5px',
            }}
          />

          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#171813]">
                <div className="h-2 w-2 rounded-full bg-[#f3f0e7]" />
              </div>
              <span className="font-mono text-[11px] font-bold tracking-[0.16em]">
                BENELYO
              </span>
            </div>
            <div className="text-right font-mono text-[9px] leading-[1.55] text-[#77766f]">
              <div>TR-8472-BJ</div>
              <div>13 DÉC 2026 · 14:22</div>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          <div className="relative flex items-end justify-between">
            <div>
              <p className="mb-1 font-mono text-[8px] uppercase tracking-[0.18em] text-[#77766f]">
                Montant débité
              </p>
              <p className="font-mono text-[31px] font-black leading-none tracking-[-0.055em]">
                51,00 €
              </p>
            </div>
            <div className="mb-0.5 flex items-center gap-1.5 rounded-[3px] border border-[#17834f]/30 bg-[#17834f]/10 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.11em] text-[#17643e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#17834f]" />
              Livré
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          <div className="relative space-y-3 font-mono text-[10px]">
            <div className="flex items-baseline gap-2">
              <span className="text-[#77766f]">Montant envoyé</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold">50,00 €</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#77766f]">Frais BENELYO · 2%</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold">1,00 €</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#77766f]">Taux appliqué</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold">650 XOF/€</span>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          <div className="relative grid grid-cols-[1fr_auto] items-end gap-4">
            <div className="font-mono text-[9px] leading-[1.75] text-[#77766f]">
              <div className="flex gap-3">
                <span className="w-20">Bénéficiaire</span>
                <span className="font-semibold text-[#171813]">Jean D.</span>
              </div>
              <div className="flex gap-3">
                <span className="w-20">Numéro</span>
                <span className="text-[#171813]">+229 ·· 45 67</span>
              </div>
              <div className="flex gap-3">
                <span className="w-20">Opérateur</span>
                <span className="font-semibold text-[#171813]">MTN MoMo</span>
              </div>
            </div>
            <div className="text-right">
              <p className="mb-1 font-mono text-[8px] uppercase tracking-[0.15em] text-[#77766f]">Reçu</p>
              <p className="font-mono text-[26px] font-black leading-none tracking-[-0.05em]">31 850</p>
              <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.16em] text-[#77766f]">XOF</p>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          <div className="relative flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.08em] text-[#77766f]">
            <div className="flex items-center gap-1.5">
              <Image src="/brands/visa.svg" alt="Visa" width={40} height={16} className="h-3.5 w-auto brightness-0" />
              <span>···· 4242</span>
            </div>
            <span>FedaPay · sécurisé</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: -12, y: 8 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ delay: 1.65, duration: 0.45 }}
          className="absolute bottom-[4px] left-[-46px] hidden -rotate-[5deg] text-[#c8382f] md:block"
        >
          <div className="font-serif text-[15px] italic">taux verrouillé</div>
          <svg width="88" height="10" viewBox="0 0 88 10" fill="none" className="-mt-0.5">
            <path d="M2 7C26 2 55 2 86 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 30, y: 20 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.8, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -bottom-4 -right-3 z-10 w-[228px] rounded-[10px] border border-white/10 bg-[#101216] p-3 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)] md:-right-10"
      >
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[7px] bg-[#ffcb05] p-1">
            <Image
              src="/brands/mtn-momo.svg"
              alt="MTN MoMo"
              width={28}
              height={28}
              className="h-full w-full"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-semibold text-foreground">MTN MoMo</p>
              <p className="font-mono text-[8px] text-muted-2">À l&apos;instant</p>
            </div>
            <p className="mt-1 text-[9px] leading-relaxed text-muted">
              Crédit reçu : <span className="font-semibold text-foreground">31 850 FCFA</span>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}