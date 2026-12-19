'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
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

function InlineShimmer({
  width = 'w-14',
  height = 'h-5',
}: {
  width?: string;
  height?: string;
}) {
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
      accentClass: 'bg-[#f4f6ff] text-accent border-accent/15',
    },
    {
      icon: ShieldCheck,
      label: 'Paiement traçable',
      title: 'Chaque étape est horodatée',
      desc: "Votre opération est vérifiée, signée et liée à une référence unique, du débit carte jusqu'à la confirmation opérateur.",
      proof: 'Visa · Mastercard · 3D Secure',
      accentClass: 'bg-surface-1 text-foreground border-border',
    },
    {
      icon: CheckCircle2,
      label: 'Taux verrouillé',
      title: "Montant exact garanti à l'arrivée",
      desc: 'Le taux de change et les frais sont figés avant validation. Le montant affiché sur le bordereau est celui reçu au Bénin.',
      proof:
        rate !== undefined && displayCommissionPct !== undefined
          ? `${fmtXof(rate)} XOF/€ · Service ${displayCommissionPct} %`
          : 'Taux affiché avant validation',
      accentClass: 'bg-success/10 text-success border-success/20',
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
      duration: '~20 sec',
    },
    {
      stage: 'Compensation',
      title: 'Règlement sécurisé par carte',
      desc: 'Validez par Visa ou Mastercard avec authentification forte 3D Secure. Le taux est verrouillé à cet instant.',
      duration: '~45 sec',
    },
    {
      stage: 'Arrivée · Bénin',
      title: 'Crédit instantané en XOF',
      desc: 'Le portefeuille MTN MoMo ou Moov Money est crédité avec reçu horodaté et confirmation immédiate.',
      duration: '~30 sec',
    },
  ];

  const faqs = [
    {
      q: 'Quels opérateurs Mobile Money sont pris en charge au Bénin ?',
      a: "Vous pouvez livrer directement sur MTN MoMo et Moov Money. Le bénéficiaire n'a besoin d'aucun compte bancaire, un simple numéro de téléphone suffit.",
    },
    {
      q: 'Comment sont calculés les frais et le taux de change ?',
      a:
        displayCardFeePct !== undefined &&
        displayCommissionPct !== undefined &&
        rate !== undefined
          ? `Le montant saisi correspond au total débité sur votre carte. Il inclut les frais de carte (${displayCardFeePct} %) et les frais de service BENELYO (${displayCommissionPct} %). Le taux de change est verrouillé à ${fmtXof(rate)} XOF/€ au moment de la validation, sans frais cachés à l'arrivée.`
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
      a: 'Toutes les cartes Visa et Mastercard émises en Europe et compatibles 3D Secure. Les paiements sont traités par un prestataire certifié PCI DSS Niveau 1, vos données bancaires ne transitent jamais par nos serveurs.',
    },
    {
      q: 'Mes données bancaires sont-elles sécurisées ?',
      a: "Oui. Les paiements par carte sont traités par un prestataire certifié PCI DSS Niveau 1, avec authentification forte 3D Secure (obligatoire pour les transactions en Europe). BENELYO n'a jamais accès à votre numéro complet de carte.",
    },
    {
      q: 'Que se passe-t-il si le bénéficiaire ne reçoit pas les fonds ?',
      a: 'Si le décaissement échoue (numéro invalide, opérateur indisponible), le montant vous est automatiquement remboursé sur votre carte sous 3 à 5 jours ouvrés. Vous êtes notifié par e-mail à chaque étape.',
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
      <main
        id="top"
        className="relative min-h-screen overflow-x-clip bg-background text-foreground"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] route-grid opacity-60" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative mx-auto max-w-screen-2xl px-5 pb-20 pt-10 sm:px-6 md:pb-24 md:pt-14 lg:px-8 lg:pb-28 lg:pt-16 xl:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 xl:gap-16">
            <div>
              {/* Badge d'annonce pilule */}
              <motion.div {...fadeUp(0)} className="mb-6">
                <Link
                  href="#features"
                  className="group inline-flex items-center gap-2.5 rounded-full border border-border bg-background/90 px-3.5 py-1.5 text-[12px] font-medium text-muted shadow-[0_2px_10px_-6px_rgba(17,17,17,0.08)] transition-colors hover:border-border-strong hover:text-foreground"
                >
                  {/* <span className="h-1.5 w-1.5 rounded-full bg-accent" /> */}
                  <span>Corridor Europe → Bénin</span>
                  <span className="text-border-strong">|</span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    Simuler
                    <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </motion.div>

              <motion.h1
                {...fadeUp(0.06)}
                className="max-w-[680px] text-[40px] font-semibold leading-[0.99] tracking-[-0.045em] sm:text-[54px] md:text-[62px] lg:text-[64px] xl:text-[74px]"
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
                Une ligne directe dessinée pour aller droit au portefeuille. Payez
                par carte en Europe, livrez sur{' '}
                <span className="font-medium text-foreground">MTN MoMo</span> ou{' '}
                <span className="font-medium text-foreground">Moov Money</span>.
              </motion.p>

              <motion.div
                {...fadeUp(0.22)}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link
                  href="/dashboard/transfer"
                  className={buttonVariants({
                    size: 'lg',
                    className: 'group min-w-48 rounded-xl',
                  })}
                >
                  Ouvrir un transfert
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="#features"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'rounded-xl',
                  })}
                >
                  Simuler un envoi
                </Link>
              </motion.div>

              <motion.div
                {...fadeUp(0.3)}
                className="mt-10 grid max-w-[520px] grid-cols-3 rounded-2xl border border-border bg-background/90 shadow-[0_2px_14px_-8px_rgba(17,17,17,0.08)]"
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

        {/* ===== SIMULATEUR + GARANTIES (BENTO ÉDITORIAL) ===== */}
        <section
          id="features"
          className="relative mx-auto max-w-screen-2xl px-5 py-20 sm:px-6 md:py-24 lg:px-8 lg:py-28 xl:px-10"
        >
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Le corridor
            </p>
            <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[42px] lg:text-[48px]">
              <span className="text-foreground">Une ligne directe.</span>{' '}
              <span className="text-muted-2">Sans détour coûteux.</span>
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
              Simulez votre envoi avant même d&apos;ouvrir un compte. Chaque euro
              envoyé est converti au taux verrouillé, sans retenue surprise à
              l&apos;arrivée.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start xl:gap-12">
            <div>
              <Simulator />
            </div>

            <div className="flex flex-col gap-4">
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
                    className="group rounded-3xl border border-border bg-background p-6 shadow-[0_6px_28px_-16px_rgba(17,17,17,0.08)] transition-all duration-200 hover:border-border-strong sm:p-8"
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${item.accentClass}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                          {item.label}
                        </span>
                      </div>
                      <span className="rounded-full border border-border bg-surface-1 px-3 py-1 font-mono text-[11px] font-medium text-foreground">
                        {item.proof}
                      </span>
                    </div>

                    <h3 className="text-[20px] font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-[23px]">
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

        {/* ===== HOW IT WORKS — RUPTURE INDIGO PLEIN CADRE ===== */}
        <section
          id="how"
          className="relative overflow-hidden bg-accent py-20 text-white md:py-24 lg:py-28"
        >
          {/* Grille fine subtile façon section MCP */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end lg:mb-14">
              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-white/75">
                  Du départ à l&apos;arrivée
                </p>
                <h2 className="max-w-2xl text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-[42px] lg:text-[48px]">
                  Trois gestes.{' '}
                  <span className="text-white/70">Une arrivée certaine.</span>
                </h2>
              </div>
              <p className="max-w-sm text-[14px] leading-relaxed text-white/80">
                Un parcours linéaire de la saisie à la réception, sans étape
                cachée ni conversion surprise.
              </p>
            </div>

            <div className="relative grid gap-4 md:grid-cols-3 lg:gap-5">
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
                    delay: prefersReducedMotion ? 0 : index * 0.08,
                    ease: EASE_EDITORIAL,
                  }}
                  className="flex flex-col justify-between rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm transition-colors duration-200 hover:bg-white/[0.14] md:p-8"
                >
                  <div>
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        {step.stage}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-white/85">
                        {step.duration}
                      </span>
                    </div>
                    <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-white sm:text-[22px]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-white/80">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="relative bg-background py-20 lg:py-24">
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Questions fréquentes
                </p>
                <h2 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px] lg:text-[42px]">
                  <span className="text-foreground">Tout est clair</span>{' '}
                  <span className="text-muted-2">avant l&apos;envoi.</span>
                </h2>
                <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted">
                  Une question qui n&apos;est pas listée ?{' '}
                  <a
                    href="mailto:support@benelyo.com"
                    className="font-medium text-accent hover:underline"
                  >
                    Contactez notre support
                  </a>
                  .
                </p>
              </div>

              <div className="divide-y divide-border rounded-3xl border border-border bg-surface-1/40">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="px-5 py-4 sm:px-6 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${idx}`}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left font-medium text-foreground"
                      >
                        <span className="text-[15px] sm:text-[16px]">{item.q}</span>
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
          className="relative mx-auto max-w-screen-2xl px-5 pb-20 pt-2 sm:px-6 lg:px-8 xl:px-10"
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
                  <span className="text-zinc-400">Fermez la boucle.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-zinc-400">
                  {minAmount !== undefined ? `${fmtEur(minAmount)} € minimum. ` : ''}
                  Aucun frais d&apos;adhésion. Vous ne payez que le transfert, avec
                  un tarif annoncé avant validation.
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
                  href="/pricing"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className:
                      'rounded-xl border-white/15 bg-white/10 text-white hover:bg-white/15',
                  })}
                >
                  Voir les tarifs
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ===== FOOTER SOMBRE STRUCTURÉ ===== */}
        <footer className="bg-[#0b0c10] py-14 text-zinc-400">
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
              <div>
                <Link
                  href="/"
                  className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="text-[15px] font-bold tracking-[0.08em] text-white">
                    BENELYO
                  </span>
                  <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/40 transition-transform duration-200 group-hover:rotate-45" />
                </Link>
                <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-zinc-400">
                  Corridor Europe → Bénin. Paiement sécurisé par carte, réception
                  instantanée sur MTN MoMo et Moov Money.
                </p>
                <a
                  href="mailto:benelyo.sa@gmail.com"
                  className="mt-4 inline-block font-mono text-[12px] text-zinc-300 transition-colors hover:text-white"
                >
                  benelyo.sa@gmail.com
                </a>
              </div>

              <div>
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Produit
                </p>
                <ul className="space-y-2.5 text-[13px]">
                  <li>
                    <Link href="#features" className="transition-colors hover:text-white">
                      Simulateur
                    </Link>
                  </li>
                  <li>
                    <Link href="/pricing" className="transition-colors hover:text-white">
                      Tarifs
                    </Link>
                  </li>
                  <li>
                    <Link href="#how" className="transition-colors hover:text-white">
                      Comment ça marche
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Compte
                </p>
                <ul className="space-y-2.5 text-[13px]">
                  <li>
                    <Link href="/login" className="transition-colors hover:text-white">
                      Se connecter
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="transition-colors hover:text-white">
                      Créer un compte
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard" className="transition-colors hover:text-white">
                      Tableau de bord
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Légal
                </p>
                <ul className="space-y-2.5 text-[13px]">
                  <li>
                    <Link href="/terms" className="transition-colors hover:text-white">
                      Conditions générales
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="transition-colors hover:text-white">
                      Confidentialité
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-zinc-500 sm:flex-row sm:items-center">
              <p>© {new Date().getFullYear()} BENELYO. Tous droits réservés.</p>
              <a
                href="#top"
                className="inline-flex items-center gap-1 text-zinc-400 transition-colors hover:text-white"
              >
                Haut de page
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}