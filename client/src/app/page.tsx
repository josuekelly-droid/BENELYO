'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronDown, ShieldCheck, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
const RATE_XOF = 650;
const FEE_RATE = 0.02;

export default function Home() {
  const prefersReducedMotion = useReducedMotion();

  const [amountInput, setAmountInput] = useState<string>('50');
  const [operator, setOperator] = useState<'MTN MoMo' | 'Moov Money'>('MTN MoMo');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const parsedAmount = Number.parseFloat(amountInput.replace(',', '.'));
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount >= 50 ? parsedAmount : 50;
  const feeEur = validAmount * FEE_RATE;
  const netEur = validAmount - feeEur;
  const receivedXof = Math.round(netEur * RATE_XOF);

  const formatEur = (val: number) =>
    val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatXof = (val: number) => val.toLocaleString('fr-FR');

  const paymentBrands = [
    {
      name: 'Visa',
      role: 'Émission carte',
      src: '/brands/visa.svg',
      width: 82,
      height: 28,
      className: 'h-5 w-auto brightness-0',
    },
    {
      name: 'Mastercard',
      role: 'Émission carte',
      src: '/brands/mastercard.svg',
      width: 70,
      height: 28,
      className: 'h-7 w-auto',
    },
    {
      name: 'MTN MoMo',
      role: 'Livraison Bénin',
      src: '/brands/mtn-momo.svg',
      width: 36,
      height: 36,
      className: 'h-full w-full',
      badgeClassName: 'h-9 w-9 rounded-xl bg-[#ffcb05] p-1.5',
    },
    {
      name: 'Moov Money',
      role: 'Livraison Bénin',
      src: '/brands/moov-africa.png',
      width: 104,
      height: 36,
      className: 'h-6 w-auto',
      badgeClassName: 'h-9 rounded-xl bg-[#111111] px-3 py-1.5',
    },
    {
      name: 'FedaPay',
      role: 'Compensation',
      src: '/brands/fedapay.svg',
      width: 108,
      height: 24,
      className: 'h-5 w-auto',
    },
  ];

  const guarantees = [
    {
      icon: Wallet,
      label: 'Livraison directe',
      title: 'Réception sur portefeuille Mobile Money',
      desc: 'Le bénéficiaire reçoit les fonds directement sur MTN MoMo ou Moov Money, sans compte bancaire intermédiaire.',
      proof: '45 s en moyenne',
    },
    {
      icon: ShieldCheck,
      label: 'Paiement traçable',
      title: 'Chaque étape est horodatée',
      desc: 'Votre opération est vérifiée, signée et liée à une référence unique, du débit carte jusqu’à la confirmation opérateur.',
      proof: 'Visa · Mastercard · 3D Secure',
    },
    {
      icon: CheckCircle2,
      label: 'Taux verrouillé',
      title: 'Montant exact garanti à l’arrivée',
      desc: 'Le taux de change et les frais sont figés avant validation. Le montant affiché sur le bordereau est celui reçu au Bénin.',
      proof: '650 XOF/€ · Frais 2 %',
    },
  ];

  const routeSteps = [
    {
      stage: 'Départ · Europe',
      title: 'Montant et bénéficiaire',
      desc: 'Saisissez 50 € minimum, choisissez votre destinataire et son opérateur Mobile Money.',
      duration: '~20 secondes',
    },
    {
      stage: 'Compensation',
      title: 'Règlement sécurisé par carte',
      desc: 'Validez par Visa ou Mastercard avec authentification forte. Le taux est verrouillé à cet instant.',
      duration: '~45 secondes',
    },
    {
      stage: 'Arrivée · Bénin',
      title: 'Crédit instantané en XOF',
      desc: 'Le portefeuille MTN MoMo ou Moov Money est crédité avec reçu et confirmation immédiate.',
      duration: '~30 secondes',
    },
  ];

  const faqs = [
    {
      q: 'Quels opérateurs Mobile Money sont pris en charge au Bénin ?',
      a: 'Vous pouvez livrer directement sur MTN MoMo et Moov Money. Le bénéficiaire n’a besoin d’aucun compte bancaire.',
    },
    {
      q: 'Comment sont calculés les frais et le taux de change ?',
      a: 'Les frais fixes sont de 2 % sur le montant envoyé, avec un taux verrouillé à 650 XOF/€ affiché avant validation. Aucun frais caché à l’arrivée.',
    },
    {
      q: 'Quel est le montant minimum et le délai de réception ?',
      a: 'Le minimum par transfert est de 50 €. Une fois le paiement par carte validé en 3D Secure, les fonds arrivent en moyenne en 45 secondes.',
    },
    {
      q: 'Quelles cartes bancaires sont acceptées ?',
      a: 'Toutes les cartes Visa et Mastercard émises en Europe et compatibles 3D Secure, orchestrées via FedaPay.',
    },
  ];

  const fadeUp = (delay = 0) => ({
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: prefersReducedMotion ? 0 : 0.65, delay, ease: EASE_EDITORIAL },
  });

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-70" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 pb-20 pt-12 lg:pb-28 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
            <div>
              {/* <motion.div
                {...fadeUp(0)}
                className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface-1 px-3.5 py-1.5"
              >
                <span className="h-2 w-2 rounded-full bg-accent" />
              </motion.div> */}

              <motion.h1
                {...fadeUp(0.08)}
                className="max-w-[680px] text-[42px] font-semibold leading-[1.0] tracking-[-0.04em] md:text-[62px] lg:text-[74px]"
              >
                <span className="block">50 € quittent</span>
                <span className="block text-muted-2">Paris.</span>
                <span className="block text-accent">31 850 XOF arrivent.</span>
              </motion.h1>

              <motion.p
                {...fadeUp(0.16)}
                className="mt-6 max-w-[500px] text-[15px] leading-relaxed text-muted"
              >
                Une ligne directe dessinée pour aller droit au portefeuille.
                Payez par carte en Europe, livrez sur{' '}
                <span className="font-medium text-foreground">MTN MoMo</span> ou{' '}
                <span className="font-medium text-foreground">Moov Money</span>.
              </motion.p>

              <motion.div
                {...fadeUp(0.24)}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link href="/register">
                  <Button size="lg" className="group min-w-48 rounded-xl">
                    Ouvrir un transfert
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" size="lg" className="rounded-xl">
                    Voir mes transferts
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                {...fadeUp(0.32)}
                className="mt-10 grid max-w-[520px] grid-cols-3 rounded-2xl border border-border bg-surface-1/80"
              >
                {[
                  { label: 'Frais fixes', value: '2', unit: '%' },
                  { label: 'Taux', value: '650', unit: 'XOF/€' },
                  { label: 'Délai moyen', value: '45', unit: 'sec' },
                ].map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`px-4 py-4 md:px-5 ${index > 0 ? 'border-l border-border' : ''}`}
                  >
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                      {stat.label}
                    </p>
                    <p className="font-mono text-[20px] font-bold leading-none tracking-tight text-foreground md:text-[24px]">
                      {stat.value}
                      <span className="ml-1 text-[11px] font-medium text-muted-2">{stat.unit}</span>
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.75, delay: 0.15, ease: EASE_EDITORIAL }}
              className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
            >
              <TransferReceipt />
            </motion.div>
          </div>
        </section>

        {/* ===== PAYMENT NETWORK ===== */}
        <section className="relative border-y border-border bg-surface-1/70 py-6">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {paymentBrands.map((brand) => (
                <div
                  key={brand.name}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background px-4 py-3.5 transition-colors duration-200 hover:border-border-strong"
                >
                  <div className={`flex h-9 items-center justify-center ${brand.badgeClassName ?? ''}`}>
                    <Image
                      src={brand.src}
                      alt={brand.name}
                      width={brand.width}
                      height={brand.height}
                      className={brand.className}
                    />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                    {brand.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== SIMULATEUR + GARANTIES ===== */}
        <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-24 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
            <div>
              {/* <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Le corridor
              </p> */}
              <h2 className="max-w-md text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                Une ligne directe. Sans détour coûteux.
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
                Simulez votre envoi avant même d’ouvrir un compte. Chaque euro envoyé est converti au taux verrouillé, sans retenue surprise à l’arrivée.
              </p>

              {/* Simulateur interactif style produit */}
              <div className="mt-8 rounded-3xl border border-border bg-surface-1 p-6 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)] md:p-7">
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    Simulateur instantané
                  </span>
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
                    1 € = {RATE_XOF} XOF
                  </span>
                </div>

                <label htmlFor="sim-amount" className="mb-2 block text-[12px] font-medium text-muted">
                  Vous envoyez (min. 50 €)
                </label>
                <div className="flex items-center justify-between rounded-2xl border border-border bg-background px-4 py-3 focus-within:border-accent">
                  <input
                    id="sim-amount"
                    type="number"
                    min={50}
                    step={10}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full bg-transparent font-mono text-[24px] font-bold tracking-tight text-foreground outline-none"
                  />
                  <span className="ml-3 rounded-lg bg-surface-1 px-2.5 py-1 font-mono text-[12px] font-semibold text-foreground">
                    EUR €
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {[50, 100, 250, 500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                        validAmount === preset
                          ? 'border-accent bg-accent text-white'
                          : 'border-border bg-background text-muted hover:border-border-strong hover:text-foreground'
                      }`}
                    >
                      {preset} €
                    </button>
                  ))}
                </div>

                <div className="my-5 space-y-2 border-y border-dashed border-border-strong py-4 font-mono text-[12px]">
                  <div className="flex justify-between text-muted">
                    <span>Frais BENELYO (2 %)</span>
                    <span>− {formatEur(feeEur)} €</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Montant converti</span>
                    <span>{formatEur(netEur)} €</span>
                  </div>
                </div>

                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                      Le bénéficiaire reçoit
                    </p>
                    <p className="mt-1 font-mono text-[28px] font-bold leading-none tracking-tight text-accent">
                      {formatXof(receivedXof)} <span className="text-[14px]">XOF</span>
                    </p>
                  </div>

                  <div className="flex rounded-xl border border-border bg-background p-1">
                    {(['MTN MoMo', 'Moov Money'] as const).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setOperator(op)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                          operator === op
                            ? 'bg-foreground text-background'
                            : 'text-muted hover:text-foreground'
                        }`}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                <Link href="/register" className="block">
                  <Button size="lg" className="w-full rounded-xl">
                    Envoyer {formatEur(validAmount)} € vers {operator}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:pt-12">
              {guarantees.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.label}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : index * 0.08,
                      ease: EASE_EDITORIAL,
                    }}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    className="group rounded-2xl border border-border bg-background p-6 shadow-[0_4px_24px_-12px_rgba(17,17,17,0.06)] transition-all duration-200 hover:border-accent/40 md:p-8"
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-1 text-accent">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                          {item.label}
                        </span>
                      </div>
                      <span className="rounded-full border border-border bg-surface-1 px-3 py-1 font-mono text-[11px] text-accent">
                        {item.proof}
                      </span>
                    </div>

                    <h3 className="text-[22px] font-semibold leading-snug tracking-[-0.02em] md:text-[26px]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                      {item.desc}
                    </p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section id="how" className="relative border-t border-border bg-surface-1/70 py-24 lg:py-28">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Du départ à l’arrivée
                </p>
                <h2 className="max-w-2xl text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                  Trois gestes. Une arrivée certaine.
                </h2>
              </div>
              <p className="max-w-sm text-[14px] leading-relaxed text-muted">
                Un parcours linéaire de la saisie à la réception, sans étape cachée ni conversion surprise.
              </p>
            </div>

            <div className="relative rounded-3xl border border-border bg-background p-4 shadow-[0_8px_32px_-16px_rgba(17,17,17,0.06)] md:p-6">
              <motion.div
                initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
                style={{ originX: 0 }}
                className="pointer-events-none absolute left-10 right-10 top-[54px] hidden h-px bg-gradient-to-r from-border via-accent/60 to-accent md:block"
              />

              <div className="grid gap-4 md:grid-cols-3">
                {routeSteps.map((step, index) => (
                  <motion.div
                    key={step.stage}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : index * 0.1,
                      ease: EASE_EDITORIAL,
                    }}
                    className="relative flex flex-col justify-between rounded-2xl border border-border bg-surface-1/60 p-6 transition-colors duration-200 hover:bg-surface-1 md:p-7"
                  >
                    <div>
                      <div className="mb-7 flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                          {step.stage}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-accent">
                          {step.duration}
                        </span>
                      </div>
                      <h3 className="text-[20px] font-semibold tracking-[-0.02em]">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                        {step.desc}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="relative border-t border-border bg-background py-20 lg:py-24">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr]">
              <div>
                {/* <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Questions fréquentes
                </p> */}
                <h2 className="text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] md:text-[42px]">
                  Tout est clair avant l’envoi.
                </h2>
              </div>

              <div className="divide-y divide-border rounded-2xl border border-border bg-surface-1/40">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="px-6 py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left font-medium text-foreground"
                      >
                        <span className="text-[15px] md:text-[16px]">{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-accent' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: EASE_EDITORIAL }}
                            className="overflow-hidden"
                          >
                            <p className="pt-3 text-[14px] leading-relaxed text-muted">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ===== CTA FINAL (contraste fort style éditorial) ===== */}
        <section id="pricing" className="relative container mx-auto max-w-screen-2xl px-6 pb-20 pt-8">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className="relative overflow-hidden rounded-3xl bg-[#111111] px-7 py-12 text-white md:px-14 md:py-16"
          >
            <div className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
                  Prochaine étape
                </p>
                <h2 className="text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] md:text-[56px]">
                  Envoyez. Recevez.
                  <br />
                  Fermez la boucle.
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-zinc-400">
                  50 € minimum. Aucun frais d’adhésion. Vous ne payez que le transfert,
                  avec un tarif annoncé avant validation.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link href="/register">
                  <Button size="lg" className="group rounded-xl">
                    Créer mon compte
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="#how">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="rounded-xl border-white/15 bg-white/10 text-white hover:bg-white/15"
                  >
                    Revoir les étapes
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ===== FOOTER ===== */}
        <footer className="border-t border-border bg-surface-1/50 py-12">
          <div className="container mx-auto flex max-w-screen-2xl flex-col justify-between gap-8 px-6 md:flex-row md:items-center">
            <div>
              <span className="text-[14px] font-bold tracking-[0.08em] text-foreground">
                BENELYO
              </span>
              <p className="mt-1.5 text-[13px] text-muted">
                Corridor France — Bénin · Paiement par carte, livraison Mobile Money.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-[13px] text-muted">
              <Link href="#features" className="hover:text-foreground">Simulateur</Link>
              <Link href="#how" className="hover:text-foreground">Étapes</Link>
              <Link href="/login" className="hover:text-foreground">Connexion</Link>
              <Link href="/register" className="hover:text-foreground">Ouvrir un compte</Link>
            </div>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}