'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Zap, Globe } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferMockup } from '@/components/marketing/TransferMockup';
import { Header } from '@/components/layout/Header';

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Fond grille */}
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      <Header />

      {/* ===== HERO ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Colonne gauche : texte */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-1 text-xs text-muted mb-8"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Live · France → Bénin
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter leading-[1.05]"
            >
              Envoyez de l&apos;argent{' '}
              <span className="text-muted-2">au Bénin</span>
              <br />
              <span className="text-accent">sans friction.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-6 max-w-lg text-lg text-muted leading-relaxed"
            >
              Paiement par carte, réception immédiate sur{' '}
              <span className="text-foreground font-medium">MTN</span> ou{' '}
              <span className="text-foreground font-medium">Moov Money</span>.
              Frais transparents. Taux fixe. Zéro surprise.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-10 flex flex-col sm:flex-row gap-3"
            >
              <Link href="/register">
                <Button size="lg">
                  Créer un compte
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg">
                  J&apos;ai déjà un compte
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-2"
            >
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                <span>Réception en minutes</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                <span>100% sécurisé</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span>Taux fixe 650 FCFA/€</span>
              </div>
            </motion.div>
          </div>

          {/* Colonne droite : mockup animé */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="relative"
          >
            <TransferMockup />
          </motion.div>
        </div>
      </section>

      {/* ===== TRUSTED BY ===== */}
      <section className="relative border-y border-border py-8 overflow-hidden">
        <div className="container mx-auto px-6">
          <p className="text-center text-xs font-semibold text-muted-2 uppercase tracking-widest mb-6">
            Paiement par carte · Réception Mobile Money
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 opacity-60">
            <span className="text-xl font-bold text-muted tracking-tight">VISA</span>
            <span className="text-xl font-bold text-muted tracking-tight">Mastercard</span>
            <span className="text-xl font-bold text-warning tracking-tight">MTN MoMo</span>
            <span className="text-xl font-bold text-accent tracking-tight">Moov Money</span>
          </div>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-24">
        <div className="max-w-2xl mb-16">
          <p className="text-xs font-semibold text-accent uppercase tracking-widest mb-3">
            Pourquoi BENELYO
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter">
            Conçu pour la diaspora.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            {
              icon: Zap,
              title: 'Réception en minutes',
              description: 'Pas de délai de 3 jours. Le bénéficiaire reçoit sur son Mobile Money en quelques instants.',
            },
            {
              icon: ShieldCheck,
              title: 'Sécurité bancaire',
              description: 'Chiffrement bout-en-bout, conformité LCB-FT, transactions traçables de bout en bout.',
            },
            {
              icon: Globe,
              title: 'Taux transparent',
              description: 'Taux fixe 650 FCFA/€. Frais de 2%. Zéro frais cachés, zéro surprise à la réception.',
            },
          ].map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="group bg-surface-1 border border-border rounded-lg p-6 hover:border-border-strong transition-all hover:bg-surface-2"
            >
              <div className="h-10 w-10 rounded-md bg-surface-2 border border-border flex items-center justify-center mb-4 group-hover:border-accent/50 group-hover:bg-accent/10 transition-all">
                <feature.icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight mb-2">{feature.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-2xl border border-border bg-surface-1 p-12 md:p-20 text-center"
        >
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/10 blur-3xl rounded-full" />

          <div className="relative">
            <h2 className="text-4xl md:text-6xl font-bold tracking-tighter max-w-3xl mx-auto">
              Prêt à envoyer votre premier transfert ?
            </h2>
            <p className="mt-6 text-lg text-muted max-w-xl mx-auto">
              50€ minimum. Réception instantanée. Commencez en 2 minutes.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/register">
                <Button size="lg">
                  Créer mon compte gratuit
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#how">
                <Button variant="secondary" size="lg">
                  Comment ça marche
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}