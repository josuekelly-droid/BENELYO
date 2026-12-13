'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';

export default function Home() {
  const paymentBrands = [
    { name: 'Visa', src: '/brands/visa.svg', width: 82, height: 28, className: 'h-7 w-auto' },
    { name: 'Mastercard', src: '/brands/mastercard.svg', width: 70, height: 28, className: 'h-8 w-auto' },
    { name: 'MTN MoMo', src: '/brands/mtn-momo.svg', width: 36, height: 36, className: 'h-9 w-9' },
    { name: 'Moov Money', src: '/brands/moov-africa.png', width: 104, height: 36, className: 'h-9 w-auto' },
    { name: 'FedaPay', src: '/brands/fedapay.svg', width: 108, height: 24, className: 'h-6 w-auto brightness-0 invert' },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
      <div className="absolute left-1/2 top-0 h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-accent/[0.055] blur-[140px] pointer-events-none" />
      <Header />

      {/* ===== HERO ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div>
            {/* <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8 inline-flex items-center gap-3 border-l border-accent pl-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              Système opérationnel · Europe ↔ Bénin
            </motion.div> */}

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="max-w-[760px] text-[46px] font-bold leading-[0.98] tracking-[-0.055em] md:text-[68px] lg:text-[82px]"
            >
              Envoyez de l&apos;argent,
              <br />
              <span className="text-muted-2">pas des délais.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-7 max-w-[520px] text-[16px] leading-relaxed text-muted"
            >
              Payez par carte. Le bénéficiaire reçoit directement sur{' '}
              <span className="text-foreground">MTN MoMo</span> ou{' '}
              <span className="text-foreground">Moov Money</span>. Taux fixe,
              frais lisibles, confirmation immédiate.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-9 flex flex-col gap-3 sm:flex-row"
            >
              <Link href="/register">
                <Button size="lg" className="min-w-44">
                  Envoyer maintenant
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg">
                  Accéder à mon espace
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="mt-12 grid max-w-[520px] grid-cols-3 border-y border-border"
            >
              {[
                { label: 'Frais', value: '2', unit: '%' },
                { label: 'Taux garanti', value: '650', unit: 'FCFA/€' },
                { label: 'Délai moyen', value: '45', unit: 'sec' },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className={`py-5 ${index > 0 ? 'border-l border-border pl-5 md:pl-7' : 'pr-5'}`}
                >
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.15em] text-muted-2">{stat.label}</p>
                  <p className="font-mono text-[22px] font-bold leading-none tracking-tight text-foreground md:text-[26px]">
                    {stat.value}
                    <span className="ml-1 text-[10px] font-medium text-muted-2">{stat.unit}</span>
                  </p>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
          >
            <TransferReceipt />
          </motion.div>
        </div>
      </section>

      {/* ===== PAYMENT NETWORK ===== */}
      <section className="relative overflow-hidden border-y border-border bg-surface-1/30">
        <div className="container mx-auto px-6">
          <div className="grid min-h-24 grid-cols-2 items-center gap-6 py-6 md:grid-cols-5 md:gap-4">
            {paymentBrands.map((brand) => (
              <div key={brand.name} className="flex h-10 items-center justify-center opacity-75 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0">
                <Image
                  src={brand.src}
                  alt={brand.name}
                  width={brand.width}
                  height={brand.height}
                  className={brand.className}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRODUCT ===== */}
      <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-24 lg:py-32">
        <div className="mb-14 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
              01 — Le produit
            </p>
            <h2 className="text-[40px] font-bold leading-[1.02] tracking-[-0.045em] md:text-[56px]">
              Tout est lisible.<br />Rien n&apos;est caché.
            </h2>
          </div>
          <div className="max-w-xl lg:justify-self-end">
            <p className="text-[16px] leading-relaxed text-muted">
              BENELYO transforme un paiement international en une expérience locale :
              le destinataire ne reçoit pas un crédit bancaire complexe, mais directement
              les XOF sur son portefeuille habituel.
            </p>
          </div>
        </div>

        <div className="border-t border-border">
          {[
            {
              n: '01',
              title: 'Réception directe',
              desc: 'Le bénéficiaire reçoit sur MTN MoMo ou Moov Money, sans passer par un compte bancaire intermédiaire.',
              data: '45 s en moyenne',
            },
            {
              n: '02',
              title: 'Paiement traçable',
              desc: 'Chaque opération est vérifiée, horodatée et liée à une référence unique, du paiement jusqu’à la livraison.',
              data: 'Visa · Mastercard · 3D Secure',
            },
            {
              n: '03',
              title: 'Montant garanti',
              desc: 'Le taux est fixé avant validation. Le montant annoncé est celui que le destinataire recevra.',
              data: '650 FCFA/€ · Frais 2%',
            },
          ].map((f, i) => (
            <motion.div
              key={f.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group grid gap-5 border-b border-border py-9 md:grid-cols-[70px_1fr_1fr] md:items-start md:gap-8"
            >
              <span className="font-mono text-[12px] text-muted-2 transition-colors group-hover:text-accent">
                {f.n}
              </span>
              <h3 className="text-[26px] font-semibold leading-tight tracking-[-0.035em] md:text-[32px]">
                {f.title}
              </h3>
              <div>
                <p className="text-[14px] leading-relaxed text-muted">{f.desc}</p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                  {f.data}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how" className="relative border-t border-border py-28">
        <div className="container mx-auto max-w-screen-2xl px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-4">
            02 — Le flow
          </p>
          <h2 className="mb-16 max-w-3xl text-[40px] font-bold leading-[1.02] tracking-[-0.045em] md:text-[56px]">
            De votre carte<br />au téléphone, en trois étapes.
          </h2>

          <div className="grid overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
            {[
              {
                n: '01',
                title: 'Montant + bénéficiaire',
                desc: 'Saisissez 50 € minimum. Sélectionnez le bénéficiaire et son opérateur.',
                tag: '~20 secondes',
              },
              {
                n: '02',
                title: 'Paiement par carte',
                desc: 'Validez avec Visa ou Mastercard. FedaPay orchestre le paiement sécurisé.',
                tag: '~45 secondes',
              },
              {
                n: '03',
                title: 'Réception Mobile Money',
                desc: 'Le destinataire reçoit les XOF sur son portefeuille avec confirmation instantanée.',
                tag: '~30 secondes',
              },
            ].map((step) => (
              <div
                key={step.n}
                className="group bg-background p-8 transition-colors hover:bg-surface-1 md:p-10"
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
      <section id="pricing" className="relative container mx-auto max-w-screen-2xl px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative overflow-hidden rounded-2xl border border-border bg-surface-1 p-8 md:p-16 lg:p-20"
        >
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-accent/15 blur-[120px]" />

          <div className="relative max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-4">
              03 — Commencez
            </p>
            <h2 className="text-[40px] font-bold leading-[1.02] tracking-[-0.045em] md:text-[64px]">
              Votre premier transfert.
              <br />
              Sans compter les secondes.
            </h2>
            <p className="mt-6 text-muted max-w-lg leading-relaxed">
              50 € minimum. Aucun frais d&apos;adhésion. Vous ne payez que le transfert,
              avec un tarif annoncé avant validation.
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