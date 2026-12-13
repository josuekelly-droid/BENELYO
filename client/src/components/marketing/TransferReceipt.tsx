'use client';

import { motion } from 'framer-motion';

export function TransferReceipt() {
  return (
    <div className="relative w-full max-w-sm mx-auto">
      {/* Halo doux derrière le reçu */}
      <div className="absolute inset-0 bg-accent/10 blur-[80px] rounded-full scale-90 pointer-events-none" />

      {/* Reçu */}
      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: -6 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Barre noire + dents du papier thermique */}
        <div className="relative">
          <div className="h-3 bg-[#0a0a0a] rounded-t-[3px]" />
          <svg
            viewBox="0 0 400 14"
            preserveAspectRatio="none"
            className="w-full h-3.5 block -mt-px"
          >
            <path
              d="M0 0 L0 6 L7 0 L14 6 L21 0 L28 6 L35 0 L42 6 L49 0 L56 6 L63 0 L70 6 L77 0 L84 6 L91 0 L98 6 L105 0 L112 6 L119 0 L126 6 L133 0 L140 6 L147 0 L154 6 L161 0 L168 6 L175 0 L182 6 L189 0 L196 6 L203 0 L210 6 L217 0 L224 6 L231 0 L238 6 L245 0 L252 6 L259 0 L266 6 L273 0 L280 6 L287 0 L294 6 L301 0 L308 6 L315 0 L322 6 L329 0 L336 6 L343 0 L350 6 L357 0 L364 6 L371 0 L378 6 L385 0 L392 6 L400 0 L400 0 Z"
              fill="#0a0a0a"
            />
          </svg>
        </div>

        {/* Corps du reçu - crème */}
        <div className="relative bg-[#faf7ef] text-[#141413] px-6 pt-5 pb-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
          {/* Header : logo + ref */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {/* Symbole simple : barre oblique + point (pas une icône générique) */}
              <div className="h-5 w-5 bg-[#0a0a0a] rounded-[3px] flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-[#faf7ef]" />
              </div>
              <span className="font-mono text-[11px] font-bold tracking-[0.12em]">
                BENELYO
              </span>
            </div>
            <div className="text-right font-mono text-[9px] text-[#8a8780] leading-tight">
              <div>#TR-8472</div>
              <div>13 déc · 14:22</div>
            </div>
          </div>

          <div className="border-t border-dashed border-[#c9c4b8] my-4" />

          {/* Lignes avec dotted leaders */}
          <div className="font-mono text-[11px] space-y-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-[#3a3833]">Envoyé depuis France</span>
              <span className="flex-1 border-b border-dotted border-[#c9c4b8] mb-1" />
              <span className="font-semibold">50,00 €</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#3a3833]">Frais · 2%</span>
              <span className="flex-1 border-b border-dotted border-[#c9c4b8] mb-1" />
              <span>1,00 €</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#3a3833]">Taux fixe</span>
              <span className="flex-1 border-b border-dotted border-[#c9c4b8] mb-1" />
              <span>650 FCFA/€</span>
            </div>
          </div>

          <div className="border-t border-dashed border-[#c9c4b8] my-4" />

          {/* Bénéficiaire */}
          <div className="font-mono text-[10px] text-[#3a3833] space-y-1">
            <div className="flex justify-between">
              <span className="text-[#8a8780]">Bénéficiaire</span>
              <span className="font-semibold">Jean D.</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8780]">Numéro</span>
              <span>+229 ·· 45 67</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8780]">Opérateur</span>
              <span className="font-semibold">MTN MoMo</span>
            </div>
          </div>

          <div className="border-t border-dashed border-[#c9c4b8] my-4" />

          {/* Total en mono bold XXL */}
          <div className="flex items-baseline justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.15em] font-bold text-[#141413]">
              Reçu au Bénin
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-black tracking-tight leading-none">
                31 850
              </div>
              <div className="font-mono text-[9px] text-[#8a8780] mt-0.5">XOF</div>
            </div>
          </div>

          <div className="border-t border-dashed border-[#c9c4b8] my-4" />

          {/* Footer style carte */}
          <div className="flex items-center justify-between font-mono text-[9px] text-[#8a8780]">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center px-1.5 py-0.5 bg-[#0a0a0a] text-white rounded-[2px] text-[7px] font-bold tracking-wider">
                VISA
              </span>
              <span>···· 4242</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[#10b981]">✓</span>
              <span>delivered · 0.4s</span>
            </div>
          </div>
        </div>

        {/* Tampon PAID incliné (exactement comme Bachs) */}
        <motion.div
          initial={{ scale: 1.6, opacity: 0, rotate: -20 }}
          animate={{ scale: 1, opacity: 1, rotate: -9 }}
          transition={{ delay: 1.2, duration: 0.55, type: 'spring', bounce: 0.35 }}
          className="absolute top-[58%] left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none"
        >
          <div className="border-[2.5px] border-[#c8382f] text-[#c8382f] px-4 py-1.5 font-mono text-[18px] font-black tracking-[0.28em] rounded-[3px] opacity-85">
            PAID
          </div>
        </motion.div>
      </motion.div>

      {/* Notification MTN flottante (comme une vraie notif téléphone) */}
      <motion.div
        initial={{ opacity: 0, x: 30, y: 20 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.8, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -right-6 md:-right-12 bottom-8 z-10 w-[220px] rounded-xl bg-[#0f1116] border border-border shadow-2xl p-3"
      >
        <div className="flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#ffcb05] flex items-center justify-center flex-shrink-0">
            <span className="font-black text-[#0a0a0a] text-[10px] tracking-tight">MTN</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold text-foreground">MoMo Money</p>
              <p className="text-[9px] text-muted-2 font-mono">now</p>
            </div>
            <p className="text-[10px] text-muted leading-snug mt-0.5">
              Vous avez reçu <span className="text-foreground font-semibold">31 850 FCFA</span> de Jean D.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}