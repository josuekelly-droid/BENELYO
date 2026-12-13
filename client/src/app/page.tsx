'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ShieldCheck, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export default function Home() {
  const prefersReducedMotion = useReducedMotion();

  const paymentBrands = [
    { name: 'Visa', role: 'Émission carte', src: '/brands/visa.svg', width: 82, height: 28, className: 'h-6 w-auto' },
    { name: 'Mastercard', role: 'Émission carte', src: '/brands/mastercard.svg', width: 70, height: 28, className: 'h-7 w-auto' },
    {
      name: 'MTN MoMo',
      role: 'Livraison Bénin',
      src: '/brands/mtn-momo.svg',
      width: 36,
      height: 36,
      className: 'h-full w-full',
      badgeClassName: 'h-9 w-9 rounded-xl bg-[#ffcb05] p-1.5',
    },
    { name: 'Moov Money', role: 'Livraison Bénin', src: '/brands/moov-africa.png', width: 104, height: 36, className: 'h-8 w-auto' },
    { name: 'FedaPay', role: 'Compensation', src: '/brands/fedapay.svg', width: 108, height: 24, className: 'h-5 w-auto brightness-0 invert' },
  ];

  const guarantees = [
    {
      icon: Wallet,
      label: 'Livraison directe',
      title: 'Réception sur portefeuille Mobile Money',
      desc: 'Le bénéficiaire reçoit les fonds directement sur MTN MoMo ou Moov Money, sans compte bancaire intermédiaire ni retrait en agence.',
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

  const fadeUp = (delay = 0) => ({
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: prefersReducedMotion ? 0 : 0.65, delay, ease: EASE_EDITORIAL },
  });

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-25" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 pb-20 pt-12 lg:pb-28 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
            <div>
              <motion.div
                {...fadeUp(0)}
                className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface-1 px-3.5 py-1.5"
              >
                <span className="h-2 w-2 rounded-full bg-accent" />
              </motion.div>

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
                className="mt-10 grid max-w-[520px] grid-cols-3 rounded-2xl border border-border bg-surface-1/70"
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
        <section className="relative border-y border-border bg-surface-1/50 py-6">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {paymentBrands.map((brand) => (
                <div
                  key={brand.name}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/70 bg-background/70 px-4 py-3.5 transition-colors duration-200 hover:border-border"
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

        {/* ===== PRODUCT / GUARANTEES ===== */}
        <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-24 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
              className="lg:sticky lg:top-24"
            >
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Le corridor
              </p>
              <h2 className="max-w-md text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                Une ligne directe. Sans détour coûteux.
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
                Chaque opération suit une preuve lisible : carte, taux, destination et livraison.
                Vous voyez exactement ce qui quitte l’Europe et ce que le bénéficiaire reçoit au Bénin.
              </p>
            </motion.div>

            <div className="flex flex-col gap-4">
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
                    className="group rounded-2xl border border-border bg-surface-1/60 p-6 transition-colors duration-200 hover:border-accent/40 hover:bg-surface-1 md:p-8"
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-accent">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                          {item.label}
                        </span>
                      </div>
                      <span className="rounded-full border border-border bg-background px-3 py-1 font-mono text-[11px] text-accent">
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
        <section id="how" className="relative border-t border-border bg-surface-1/30 py-24 lg:py-28">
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

            <div className="relative rounded-3xl border border-border bg-background p-4 md:p-6">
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
                    className="relative flex flex-col justify-between rounded-2xl border border-border/80 bg-surface-1/60 p-6 transition-colors duration-200 hover:bg-surface-1 md:p-7"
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

        {/* ===== CTA FINAL ===== */}
        <section id="pricing" className="relative container mx-auto max-w-screen-2xl px-6 py-24">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className="relative overflow-hidden rounded-3xl border border-border bg-surface-1 px-7 py-12 md:px-14 md:py-16"
          >
            <div className="pointer-events-none absolute inset-0 route-grid opacity-20" />

            <div className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Prochaine étape
                </p>
                <h2 className="text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] md:text-[56px]">
                  Envoyez. Recevez.
                  <br />
                  Fermez la boucle.
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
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
                  <Button variant="secondary" size="lg" className="rounded-xl">
                    Revoir les étapes
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </main>
    </MotionConfig>
  );
}