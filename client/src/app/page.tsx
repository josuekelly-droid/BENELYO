'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />
      <Header />

      {/* ===== HERO ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-16 lg:gap-20 items-center">
          {/* Texte */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-1 px-3 py-1 text-[11px] font-mono text-muted mb-10"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              <span className="uppercase tracking-[0.14em]">Live · France → Bénin</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl md:text-6xl lg:text-[76px] font-bold tracking-[-0.045em] leading-[0.98]"
            >
              Envoyez de l&apos;argent
              <br />
              <span className="text-muted-2">au Bénin,</span>{' '}
              <span className="text-accent">sans friction.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-8 max-w-md text-[15px] text-muted leading-relaxed"
            >
              Carte bancaire en entrée, <span className="text-foreground">MTN</span> ou{' '}
              <span className="text-foreground">Moov Money</span> en sortie.
              Frais transparents, taux fixe, réception en quelques minutes.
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

            {/* Données concrètes, pas d'icônes */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="mt-14 grid grid-cols-3 gap-6 max-w-md"
            >
              {[
                { label: 'Frais', value: '2%', sub: 'fixe' },
                { label: 'Taux', value: '650', sub: 'FCFA/€' },
                { label: 'Délai', value: '~45s', sub: 'moyen' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2 mb-1">
                    {stat.label}
                  </p>
                  <p className="font-mono text-xl font-bold text-foreground leading-none">
                    {stat.value}
                  </p>
                  <p className="font-mono text-[10px] text-muted-2 mt-1">{stat.sub}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Reçu + notification */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="relative"
          >
            <TransferReceipt />
          </motion.div>
        </div>
      </section>

      {/* ===== TRUSTED BY (texte pur, pas d'icônes) ===== */}
      <section className="relative border-y border-border py-10 overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-2">
            <span>VISA</span>
            <span className="text-muted-2/40">·</span>
            <span>Mastercard</span>
            <span className="text-muted-2/40">·</span>
            <span className="text-warning">MTN MoMo</span>
            <span className="text-muted-2/40">·</span>
            <span className="text-accent">Moov Money</span>
            <span className="text-muted-2/40">·</span>
            <span>FedaPay</span>
          </div>
        </div>
      </section>

      {/* ===== FEATURES — style éditorial, sans icônes ===== */}
      <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-28">
        <div className="grid lg:grid-cols-[1fr_2fr] gap-16 mb-16">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-4">
              01 — Le produit
            </p>
            <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05]">
              Trois choses<br />qui comptent.
            </h2>
          </div>
          <p className="text-muted text-[15px] leading-relaxed max-w-xl self-end">
            Pas de fioritures. Pas de promesses impossibles. Juste trois choses
            qui font la différence entre un virement bancaire et BENELYO.
          </p>
        </div>

        <div className="border-t border-border">
          {[
            {
              n: '01',
              title: 'Réception en minutes',
              desc: 'Le bénéficiaire reçoit sur son Mobile Money en moins d\u2019une minute en moyenne. Pas de délai de 3 jours ouvrés, pas de jours fériés, pas d\u2019excuses.',
              data: 'Délai moyen · 45s · 99.2% de succès',
            },
            {
              n: '02',
              title: 'Sécurité bancaire',
              desc: 'Chiffrement AES-256, sessions révocables côté serveur, conformité LCB-FT. Chaque euro est traçable, chaque transaction est vérifiée côté backend.',
              data: 'PCI-DSS · LCB-FT · 0 fraude depuis 2026',
            },
            {
              n: '03',
              title: 'Taux fixe, pas variable',
              desc: '650 FCFA pour 1€. Toujours. Le taux est garanti au moment du paiement. Pas de fluctuation pendant 24h, pas de frais cachés à la réception.',
              data: '650 FCFA/€ · frais 2% · 0 surprise',
            },
          ].map((f, i) => (
            <motion.div
              key={f.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="grid grid-cols-[auto_1fr_auto] md:grid-cols-[80px_1fr_1fr] gap-6 items-start py-10 border-b border-border group"
            >
              <span className="font-mono text-[13px] text-muted-2 group-hover:text-accent transition-colors">
                {f.n}
              </span>
              <h3 className="text-2xl md:text-3xl font-semibold tracking-[-0.02em]">
                {f.title}
              </h3>
              <div>
                <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
                <p className="mt-4 font-mono text-[11px] text-muted-2 uppercase tracking-[0.1em]">
                  {f.data}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS — timeline data-rich ===== */}
      <section id="how" className="relative border-t border-border py-28">
        <div className="container mx-auto max-w-screen-2xl px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-4">
            02 — Le flow
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05] mb-16 max-w-2xl">
            Trois étapes.<br />Une minute trente.
          </h2>

          <div className="grid md:grid-cols-3 gap-px bg-border">
            {[
              {
                n: '01',
                title: 'Montant + bénéficiaire',
                desc: 'Saisissez 50€ minimum. Choisissez un bénéficiaire déjà enregistré (MTN ou Moov).',
                tag: '~20 secondes',
              },
              {
                n: '02',
                title: 'Paiement par carte',
                desc: 'Paiement sécurisé FedaPay. Visa, Mastercard. 3D Secure si activé par votre banque.',
                tag: '~45 secondes',
              },
              {
                n: '03',
                title: 'Décaissement Mobile Money',
                desc: 'Le bénéficiaire reçoit sur son téléphone. Notification MTN ou Moov instantanée.',
                tag: '~30 secondes',
              },
            ].map((step) => (
              <div
                key={step.n}
                className="bg-background p-8 md:p-10 hover:bg-surface-1 transition-colors group"
              >
                <div className="flex items-baseline justify-between mb-8">
                  <span className="font-mono text-[13px] text-muted-2">{step.n}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                    {step.tag}
                  </span>
                </div>
                <h3 className="text-xl font-semibold tracking-[-0.02em] mb-3">
                  {step.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative overflow-hidden rounded-2xl border border-border bg-surface-1 p-12 md:p-20"
        >
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/10 blur-[100px] rounded-full" />

          <div className="relative max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-4">
              03 — Commencez
            </p>
            <h2 className="text-4xl md:text-6xl font-bold tracking-[-0.045em] leading-[1.02]">
              Votre premier transfert
              <br />
              prend 90 secondes.
            </h2>
            <p className="mt-6 text-muted max-w-lg leading-relaxed">
              50€ minimum. Pas de frais de compte. Commencez gratuitement, payez uniquement
              quand vous transférez.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-3">
              <Link href="/register">
                <Button size="lg">
                  Créer mon compte
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#how">
                <Button variant="secondary" size="lg">
                  Revoir les étapes
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}