'use client';

import { motion } from 'framer-motion';
import { Check, CreditCard, Smartphone, ArrowRight } from 'lucide-react';

export function TransferMockup() {
  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Glow de fond */}
      <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full scale-75" />

      {/* Carte principale (facture style Bachs) */}
      <motion.div
        initial={{ opacity: 0, y: 20, rotateX: -8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative bg-surface-1 border border-border rounded-xl p-6 card-inset"
      >
        {/* Header de la carte */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-accent flex items-center justify-center">
              <span className="text-white font-bold text-[10px]">B</span>
            </div>
            <span className="text-xs font-semibold text-muted tracking-wider">BENELYO</span>
          </div>
          <span className="font-mono text-[10px] text-muted-2">#A4-7821</span>
        </div>

        {/* Lignes du "reçu" */}
        <div className="py-4 space-y-3 font-mono text-xs">
          <div className="flex justify-between">
            <span className="text-muted">Montant envoyé</span>
            <span className="text-foreground">50,00 €</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Frais (2%)</span>
            <span className="text-muted">1,00 €</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Taux de change</span>
            <span className="text-foreground">650 FCFA/€</span>
          </div>
          <div className="h-px bg-border my-2" />
          <div className="flex justify-between items-baseline">
            <span className="text-muted">Bénéficiaire reçoit</span>
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.4 }}
              className="text-2xl font-bold text-foreground tracking-tight"
            >
              31 850 <span className="text-sm text-muted">XOF</span>
            </motion.span>
          </div>
        </div>

        {/* Tampon PAID animé (clin d'œil à Bachs) */}
        <motion.div
          initial={{ scale: 1.5, opacity: 0, rotate: -15 }}
          animate={{ scale: 1, opacity: 1, rotate: -12 }}
          transition={{ delay: 1.2, duration: 0.5, type: 'spring', bounce: 0.4 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <div className="border-[3px] border-success/60 text-success/80 px-4 py-2 rounded-md font-bold text-2xl tracking-widest rotate-[-12deg]">
            PAID
          </div>
        </motion.div>

        {/* Footer de la carte */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div className="flex items-center gap-1.5">
            <CreditCard className="h-3 w-3 text-muted" />
            <span className="font-mono text-[10px] text-muted">•••• 4242</span>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
            className="flex items-center gap-1.5"
          >
            <Check className="h-3 w-3 text-success" />
            <span className="font-mono text-[10px] text-success">approved · 0.4s</span>
          </motion.div>
        </div>
      </motion.div>

      {/* Badge flottant : MTN (animé) */}
      <motion.div
        initial={{ opacity: 0, x: -20, y: 10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.8, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -left-6 top-1/3 bg-surface-2 border border-border rounded-lg px-3 py-2 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-warning" />
          <div>
            <p className="text-[10px] text-muted-2 leading-none">Reçu sur</p>
            <p className="text-xs font-semibold text-foreground leading-tight">MTN MoMo</p>
          </div>
        </div>
      </motion.div>

      {/* Badge flottant : Décaissement (animé) */}
      <motion.div
        initial={{ opacity: 0, x: 20, y: -10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -right-4 bottom-1/4 bg-surface-2 border border-border rounded-lg px-3 py-2 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <ArrowRight className="h-3 w-3 text-accent" />
          <p className="text-xs font-semibold text-foreground">Instantané</p>
        </div>
      </motion.div>
    </div>
  );
}