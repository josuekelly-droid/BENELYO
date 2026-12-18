'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronDown, ShieldCheck, Wallet } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';
import { Simulator } from '@/components/marketing/Simulator';
import { usePublicSettings } from '@/hooks/usePublicSettings';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type Brand = {
  name: string;
  role: string;
  src: string;
  width: number;
  height: number;
  className: string;
  badgeClassName?: string;
};

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtEur = (val: number) =>
  val.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const fmtXof = (val: number) => Math.round(val).toLocaleString('fr-FR');

function InlineShimmer({ width = 'w-14', height = 'h-5' }: { width?: string; height?: string }) {
  return (
    <span
      className={`inline-block ${height} ${width} animate-pulse rounded-md bg-surface-3 align-middle`}
    />
  );
}

function BrandCard({ brand }: { brand: Brand }) {
  return (
    <div className="flex h-16 min-w-[152px] shrink-0 items-center justify-center gap-3 rounded-2xl border border-border/80 bg-background px-5 shadow-[0_2px_10px_-6px_rgba(17,17,17,0.08)] transition-colors duration-200 hover:border-border-strong">
      {brand.badgeClassName ? (
        <div className={`flex shrink-0 items-center justify-center ${brand.badgeClassName}`}>
          <Image
            src={brand.src}
            alt={brand.name}
            width={brand.width}
            height={brand.height}
            className={brand.className}
          />
        </div>
      ) : (
        <Image
          src={brand.src}
          alt={brand.name}
          width={brand.width}
          height={brand.height}
          className={`shrink-0 ${brand.className}`}
        />
      )}
    </div>
  );
}

export default function Home() {
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const isLoading = settings === null;

  // ===== Valeurs 100 % issues de la base de données =====
  const rate = settings?.exchangeRate;
  const commissionRate = settings?.commissionRate;
  const cardFeeRate = settings?.cardFeeRate;
  const minAmount = settings?.minAmount;

  const displayCommissionPct =
    commissionRate !== undefined ? fmtPct(commissionRate * 100) : undefined;
  const displayCardFeePct =
    cardFeeRate !== undefined ? fmtPct(cardFeeRate * 100) : undefined;

  // ===== Calcul Modèle B exact (arrondi au centime à chaque étape) =====
  const exampleReceived = (() => {
    if (
      minAmount === undefined ||
      cardFeeRate === undefined ||
      commissionRate === undefined ||
      rate === undefined
    ) {
      return undefined;
    }
    const amountSent = Math.floor(minAmount * (1 - cardFeeRate) * 100) / 100;
    const commission = Math.round(amountSent * commissionRate * 100) / 100;
    const netAmount = Math.round((amountSent - commission) * 100) / 100;
    return Math.floor(netAmount * rate);
  })();

  // ===== Partenaires & certifications =====
  const paymentBrands: Brand[] = [
    {
      name: 'Visa',
      role: 'Carte',
      src: '/brands/visa.svg',
      width: 82,
      height: 28,
      className: 'h-5 w-auto brightness-0',
    },
    {
      name: 'Mastercard',
      role: 'Carte',
      src: '/brands/mastercard.svg',
      width: 70,
      height: 28,
      className: 'h-7 w-auto',
    },
    {
      name: 'MTN MoMo',
      role: 'Mobile Money',
      src: '/brands/mtn-momo.svg',
      width: 36,
      height: 36,
      className: 'h-full w-full',
      badgeClassName: 'h-9 w-9 rounded-xl bg-[#ffcb05] p-1.5',
    },
    {
      name: 'Moov Money',
      role: 'Mobile Money',
      src: '/brands/moov-africa.png',
      width: 104,
      height: 36,
      className: 'h-5 w-auto',
      badgeClassName: 'h-9 rounded-xl bg-[#111111] px-3 py-1.5',
    },
    {
      name: 'CinetPay',
      role: 'Compensation',
      src: '/brands/cinetpay.svg',
      width: 108,
      height: 24,
      className: 'h-5 w-auto',
      badgeClassName: 'h-9 rounded-xl bg-[#111111] px-3 py-1.5',
    },
    {
      name: 'PCI DSS',
      role: 'Conformité',
      src: '/brands/pci-dss.svg',
      width: 168,
      height: 48,
      className: 'h-8 w-auto',
    },
    {
      name: '3D Secure',
      role: 'Sécurité',
      src: '/brands/3d-secure.svg',
      width: 168,
      height: 48,
      className: 'h-8 w-auto',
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
      desc: "Votre opération est vérifiée, signée et liée à une référence unique, du débit carte jusqu'à la confirmation opérateur.",
      proof: 'Visa · Mastercard · 3D Secure',
    },
    {
      icon: CheckCircle2,
      label: 'Taux verrouillé',
      title: "Montant exact garanti à l'arrivée",
      desc: "Le taux de change et les frais sont figés avant validation. Le montant affiché sur le bordereau est celui reçu au Bénin.",
      proof:
        rate !== undefined && displayCommissionPct !== undefined
          ? `${fmtXof(rate)} XOF/€ · Service ${displayCommissionPct} %`
          : 'Taux affiché avant validation',
    },
  ];

  const routeSteps = [
    {
      stage: 'Départ · Europe',
      title: 'Montant et bénéficiaire',
      desc:
        minAmount !== undefined
          ? `Saisissez votre budget (min. ${fmtEur(minAmount)} €), choisissez votre destinataire et son opérateur Mobile Money.`
          : 'Saisissez votre budget, choisissez votre destinataire et son opérateur Mobile Money.',
      duration: '~20 secondes',
    },
    {
      stage: 'Compensation',
      title: 'Règlement sécurisé par carte',
      desc: 'Validez par Visa ou Mastercard avec authentification forte 3D Secure. Le taux est verrouillé à cet instant.',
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
      a: "Vous pouvez livrer directement sur MTN MoMo et Moov Money. Le bénéficiaire n'a besoin d'aucun compte bancaire , un simple numéro de téléphone suffit.",
    },
    {
      q: 'Comment sont calculés les frais et le taux de change ?',
      a:
        displayCardFeePct !== undefined &&
        displayCommissionPct !== undefined &&
        rate !== undefined
          ? `Le montant saisi correspond au total débité sur votre carte. Il inclut les frais de carte (${displayCardFeePct} %) et les frais de service BENELYO (${displayCommissionPct} %). Le taux de change est verrouillé à ${fmtXof(rate)} XOF/€ au moment de la validation , aucun frais caché à l'arrivée.`
          : 'Les frais de carte, les frais de service et le taux de change verrouillé sont récupérés en direct et affichés avant toute validation.',
    },
    {
      q: 'Quel est le montant minimum et le délai de réception ?',
      a:
        minAmount !== undefined && exampleReceived !== undefined
          ? `Le total minimum par transfert est de ${fmtEur(minAmount)} €, soit ${fmtXof(exampleReceived)} XOF reçus par le bénéficiaire. Une fois le paiement validé en 3D Secure, les fonds arrivent en moyenne en 45 secondes.`
          : 'Le montant minimum et le montant exact reçu sont affichés dans le simulateur avant validation. Une fois le paiement validé en 3D Secure, les fonds arrivent en moyenne en 45 secondes.',
    },
    {
      q: 'Quelles cartes bancaires sont acceptées ?',
      a: 'Toutes les cartes Visa et Mastercard émises en Europe et compatibles 3D Secure. Les paiements sont traités par un prestataire certifié PCI DSS Niveau 1 , vos données bancaires ne transitent jamais par nos serveurs.',
    },
    {
      q: 'Mes données bancaires sont-elles sécurisées ?',
      a: "Oui. Les paiements par carte sont traités par un prestataire certifié PCI DSS Niveau 1, avec authentification forte 3D Secure (obligatoire pour les transactions en Europe). BENELYO n'a jamais accès à votre numéro complet de carte.",
    },
    {
      q: 'Que se passe-t-il si le bénéficiaire ne reçoit pas les fonds ?',
      a: 'Si le décaissement échoue (numéro invalide, opérateur indisponible), le montant vous est automatiquement remboursé sur votre carte sous 3 à 5 jours ouvrés. Vous êtes notifié par email à chaque étape.',
    },
    {
      q: 'Comment vérifier mon identité (KYC) ?',
      a: "Conformément à la réglementation LCB-FT, une vérification d'identité est requise avant votre premier transfert. Elle se fait dans votre espace en quelques minutes : pièce d'identité (recto/verso), selfie, puis validation sous 24 h par notre équipe.",
    },
    {
      q: "Puis-je envoyer vers d'autres pays que le Bénin ?",
      a: "Pour l'instant, le corridor France → Bénin est le seul couvert. D'autres destinations africaines (Côte d'Ivoire, Sénégal, Togo) sont à l'étude et seront annoncées prochainement.",
    },
  ];

  const fadeUp = (delay = 0) => ({
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: prefersReducedMotion ? 0 : 0.65,
      delay,
      ease: EASE_EDITORIAL,
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-x-clip bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-60" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative mx-auto max-w-screen-2xl px-5 pb-20 pt-10 sm:px-6 md:pb-24 md:pt-14 lg:px-8 lg:pb-28 lg:pt-16 xl:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 xl:gap-16">
            <div>
              <motion.h1
                {...fadeUp(0.06)}
                className="max-w-[680px] text-[40px] font-semibold leading-[1.01] tracking-[-0.04em] sm:text-[54px] md:text-[62px] lg:text-[64px] xl:text-[74px]"
              >
                <span className="block">
                  {minAmount !== undefined ? (
                    `${fmtEur(minAmount)} €`
                  ) : isLoading ? (
                    <InlineShimmer width="w-28" height="h-11" />
                  ) : (
                    '—'
                  )}{' '}
                  quittent
                </span>
                <span className="block text-muted-2">Paris.</span>
                <span className="block text-accent">
                  {exampleReceived !== undefined ? (
                    `${fmtXof(exampleReceived)} XOF`
                  ) : isLoading ? (
                    <InlineShimmer width="w-48" height="h-11" />
                  ) : (
                    '—'
                  )}{' '}
                  arrivent.
                </span>
              </motion.h1>

              <motion.p
                {...fadeUp(0.14)}
                className="mt-6 max-w-[500px] text-[15px] leading-relaxed text-muted md:text-[16px]"
              >
                Une ligne directe dessinée pour aller droit au portefeuille.
                Payez par carte en Europe, livrez sur{' '}
                <span className="font-medium text-foreground">MTN MoMo</span> ou{' '}
                <span className="font-medium text-foreground">Moov Money</span>.
              </motion.p>

              <motion.div
                {...fadeUp(0.22)}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link
                  href="/dashboard"
                  className={buttonVariants({ size: 'lg', className: 'group min-w-48 rounded-xl' })}
                >
                  Ouvrir un transfert
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'rounded-xl' })}
                >
                  Voir mes transferts
                </Link>
              </motion.div>

              <motion.div
                {...fadeUp(0.3)}
                className="mt-10 grid max-w-[520px] grid-cols-3 rounded-2xl border border-border bg-background/90 shadow-[0_2px_12px_-6px_rgba(17,17,17,0.06)]"
              >
                {[
                  {
                    label: 'Frais service',
                    value: displayCommissionPct,
                    unit: '%',
                  },
                  {
                    label: 'Taux',
                    value: rate !== undefined ? fmtXof(rate) : undefined,
                    unit: 'XOF/€',
                  },
                  {
                    label: 'Délai moyen',
                    value: '45',
                    unit: 'sec',
                  },
                ].map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`px-3.5 py-4 sm:px-5 ${
                      index > 0 ? 'border-l border-border' : ''
                    }`}
                  >
                    <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 sm:text-[10px]">
                      {stat.label}
                    </p>
                    <p className="font-mono text-[18px] font-bold leading-none tracking-tight tabular-nums text-foreground sm:text-[22px] xl:text-[24px]">
                      {stat.value !== undefined ? (
                        stat.value
                      ) : isLoading ? (
                        <InlineShimmer width="w-12" height="h-5" />
                      ) : (
                        '—'
                      )}
                      <span className="ml-1 text-[10px] font-medium text-muted-2 sm:text-[11px]">
                        {stat.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 24, scale: 0.985 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.75,
                delay: 0.14,
                ease: EASE_EDITORIAL,
              }}
              className="relative mx-auto w-full max-w-[460px] lg:max-w-none"
            >
              <TransferReceipt />
            </motion.div>
          </div>
        </section>

        {/* ===== CARROUSEL PARTENAIRES & CONFORMITÉ ===== */}
        <section
          aria-label="Partenaires et certifications"
          className="relative overflow-hidden border-y border-border bg-surface-1/60 py-10 sm:py-12"
        >
          <div className="mx-auto mb-7 max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-muted-2">
              Cartes internationales · Mobile Money · Conformité bancaire
            </p>
          </div>

          {prefersReducedMotion ? (
            <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center justify-center gap-4">
                {paymentBrands.map((brand) => (
                  <BrandCard key={brand.name} brand={brand} />
                ))}
              </div>
            </div>
          ) : (
            <div
              className="relative overflow-hidden py-1"
              style={{
                maskImage:
                  'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
              }}
            >
              <div className="animate-marquee flex w-max items-center gap-4 pr-4 hover:[animation-play-state:paused]">
                {paymentBrands.map((brand) => (
                  <BrandCard key={`a-${brand.name}`} brand={brand} />
                ))}
                <div className="flex items-center gap-4" aria-hidden="true">
                  {paymentBrands.map((brand) => (
                    <BrandCard key={`b-${brand.name}`} brand={brand} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ===== SIMULATEUR + GARANTIES ===== */}
        <section
          id="features"
          className="relative mx-auto max-w-screen-2xl px-5 py-20 sm:px-6 md:py-24 lg:px-8 lg:py-28 xl:px-10"
        >
          <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-start xl:gap-16">
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Le corridor
              </p>
              <h2 className="max-w-md text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[42px] lg:text-[48px]">
                Une ligne directe. Sans détour coûteux.
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
                Simulez votre envoi avant même d&apos;ouvrir un compte. Chaque
                euro envoyé est converti au taux verrouillé, sans retenue
                surprise à l&apos;arrivée.
              </p>
              <Simulator />
            </div>

            <div className="flex flex-col gap-4 lg:pt-12">
              {guarantees.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.label}
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : index * 0.08,
                      ease: EASE_EDITORIAL,
                    }}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    className="group rounded-2xl border border-border bg-background p-6 shadow-[0_4px_24px_-12px_rgba(17,17,17,0.06)] transition-all duration-200 hover:border-accent/40 sm:p-8"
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

                    <h3 className="text-[21px] font-semibold leading-snug tracking-[-0.02em] sm:text-[25px]">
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
        <section
          id="how"
          className="relative border-t border-border bg-surface-1/60 py-20 md:py-24 lg:py-28"
        >
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end lg:mb-14">
              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Du départ à l&apos;arrivée
                </p>
                <h2 className="max-w-2xl text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[42px] lg:text-[48px]">
                  Trois gestes. Une arrivée certaine.
                </h2>
              </div>
              <p className="max-w-sm text-[14px] leading-relaxed text-muted">
                Un parcours linéaire de la saisie à la réception, sans étape
                cachée ni conversion surprise.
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
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }
                    }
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
                      <div className="mb-7 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                          {step.stage}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-accent">
                          {step.duration}
                        </span>
                      </div>
                      <h3 className="text-[19px] font-semibold tracking-[-0.02em] sm:text-[20px]">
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
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Questions fréquentes
                </p>
                <h2 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px] lg:text-[42px]">
                  Tout est clair avant l&apos;envoi.
                </h2>
                <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted">
                  Une question qui n&apos;est pas listée ?{' '}
                  <a
                    href="mailto:support@benelyo.com"
                    className="text-accent hover:underline"
                  >
                    Contactez notre support
                  </a>
                  .
                </p>
              </div>

              <div className="divide-y divide-border rounded-2xl border border-border bg-surface-1/40">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="px-5 py-4.5 sm:px-6 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${idx}`}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left font-medium text-foreground"
                      >
                        <span className="text-[15px] sm:text-[16px]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-accent' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={`faq-panel-${idx}`}
                            role="region"
                            initial={
                              prefersReducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, height: 0 }
                            }
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, height: 0 }
                            }
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.25,
                              ease: EASE_EDITORIAL,
                            }}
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

        {/* ===== CTA FINAL ===== */}
        <section
          id="pricing"
          className="relative mx-auto max-w-screen-2xl px-5 pb-20 pt-4 sm:px-6 lg:px-8 xl:px-10"
        >
          <motion.div
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }
            }
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className="relative overflow-hidden rounded-3xl bg-[#111111] px-6 py-12 text-white sm:px-10 md:px-14 md:py-16"
          >
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
                  Prochaine étape
                </p>
                <h2 className="text-[32px] font-semibold leading-[1.04] tracking-[-0.04em] sm:text-[44px] lg:text-[54px]">
                  Envoyez. Recevez.
                  <br />
                  Fermez la boucle.
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-zinc-400">
                  {minAmount !== undefined
                    ? `${fmtEur(minAmount)} € minimum. `
                    : ''}
                  Aucun frais d&apos;adhésion. Vous ne payez que le transfert,
                  avec un tarif annoncé avant validation.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link
                  href="/register"
                  className={buttonVariants({ size: 'lg', className: 'group rounded-xl' })}
                >
                  Créer mon compte
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="#how"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'rounded-xl border-white/15 bg-white/10 text-white hover:bg-white/15',
                  })}
                >
                  Revoir les étapes
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ===== FOOTER ===== */}
        <footer className="border-t border-border bg-surface-1/50 py-12">
          <div className="mx-auto flex max-w-screen-2xl flex-col justify-between gap-8 px-5 sm:px-6 md:flex-row md:items-center lg:px-8 xl:px-10">
            <div>
              <Link
                href="/"
                className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
                  BENELYO
                </span>
                <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
              </Link>
              <p className="mt-1.5 text-[13px] text-muted">
                Corridor France — Bénin · Paiement par carte, livraison Mobile
                Money.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-[13px] text-muted">
              <Link href="#features" className="hover:text-foreground">
                Simulateur
              </Link>
              <Link href="/pricing" className="hover:text-foreground">
                Tarifs
              </Link>
              <Link href="#how" className="hover:text-foreground">
                Étapes
              </Link>
              <Link href="/login" className="hover:text-foreground">
                Connexion
              </Link>
              <Link href="/register" className="hover:text-foreground">
                Ouvrir un compte
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}