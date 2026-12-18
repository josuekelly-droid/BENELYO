'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Lock,
  Server,
  LifeBuoy,
  ShieldCheck,
  Users,
  Minus,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { Header } from '@/components/layout/Header';
import { usePublicSettings } from '@/hooks/usePublicSettings';

const EASE = [0.22, 1, 0.36, 1] as const;

const fmtEur = (n: number) =>
  n.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtXof = (n: number) => Math.round(n).toLocaleString('fr-FR');

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

type PricingSettings = {
  exchangeRate: number;
  commissionRate: number;
  cardFeeRate: number;
  minAmount: number;
  maxAmount: number;
};

function hasValidSettings(s: unknown): s is PricingSettings {
  if (!s || typeof s !== 'object') return false;
  const obj = s as Record<string, unknown>;
  return (
    typeof obj.exchangeRate === 'number' &&
    typeof obj.commissionRate === 'number' &&
    typeof obj.cardFeeRate === 'number' &&
    typeof obj.minAmount === 'number' &&
    typeof obj.maxAmount === 'number' &&
    Number.isFinite(obj.exchangeRate) &&
    Number.isFinite(obj.commissionRate) &&
    Number.isFinite(obj.cardFeeRate) &&
    Number.isFinite(obj.minAmount) &&
    Number.isFinite(obj.maxAmount) &&
    obj.minAmount > 0 &&
    obj.maxAmount >= obj.minAmount
  );
}

export default function PricingPage() {
  const prefersReducedMotion = useReducedMotion();
  const rawSettings = usePublicSettings();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedInput, setSelectedInput] = useState<string>('');

  const settings = hasValidSettings(rawSettings) ? rawSettings : null;

  // Initialise le champ au montant minimum dès que la base répond
  useEffect(() => {
    if (settings && selectedInput === '') {
      setSelectedInput(String(settings.minAmount));
    }
  }, [settings, selectedInput]);

  // Presets dynamiques calculés à partir de [minAmount, maxAmount]
  const exampleAmounts = useMemo(() => {
    if (!settings) return [];
    const { minAmount, maxAmount } = settings;
    const candidates = [
      minAmount,
      Math.min(maxAmount, Math.round(minAmount * 2)),
      Math.min(maxAmount, Math.round(minAmount * 10)),
    ];
    return Array.from(new Set(candidates)).sort((a, b) => a - b);
  }, [settings]);

  // ===== État de chargement (aucune valeur inventée / en dur) =====
  if (!settings) {
    return (
      <main className="relative min-h-screen bg-background text-foreground">
        <Header />
        <div className="mx-auto flex min-h-[70vh] max-w-screen-2xl flex-col items-center justify-center px-6 text-center">
          {rawSettings === null ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-accent" />
              <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">
                Chargement de la grille tarifaire en cours…
              </p>
            </>
          ) : (
            <div className="max-w-md rounded-2xl border border-danger/30 bg-danger/5 p-6">
              <AlertCircle className="mx-auto mb-3 h-6 w-6 text-danger" />
              <p className="text-[14px] font-medium text-foreground">
                Les tarifs ne sont pas disponibles pour le moment.
              </p>
              <p className="mt-1 text-[13px] text-muted">
                Veuillez actualiser la page dans quelques instants.
              </p>
            </div>
          )}
        </div>
      </main>
    );
  }

  // ===== Données 100 % issues de la base =====
  const { exchangeRate: rate, commissionRate, cardFeeRate, minAmount, maxAmount } = settings;
  const commissionPct = commissionRate * 100;
  const cardFeePct = cardFeeRate * 100;

  const compute = (total: number) => {
    const clamped = Math.min(maxAmount, Math.max(minAmount, total));
    const amountSent = Math.floor(clamped * (1 - cardFeeRate) * 100) / 100;
    const cardFee = Math.round((clamped - amountSent) * 100) / 100;
    const commission = Math.round(amountSent * commissionRate * 100) / 100;
    const net = Math.round((amountSent - commission) * 100) / 100;
    const received = Math.floor(net * rate);
    return { total: clamped, amountSent, cardFee, commission, net, received };
  };

  const parsedInput = Number.parseFloat(selectedInput.replace(',', '.'));
  const isOutOfBounds =
    Number.isFinite(parsedInput) && (parsedInput < minAmount || parsedInput > maxAmount);
  const activeTotal = Number.isFinite(parsedInput) ? parsedInput : minAmount;
  const heroExample = compute(activeTotal);
  const examples = exampleAmounts.map(compute);

  const fees = [
    {
      icon: CreditCard,
      tag: 'Réseau bancaire',
      label: 'Frais carte bancaire',
      rate: `${fmtPct(cardFeePct)} %`,
      desc: "Prélevé par le réseau bancaire pour chaque paiement par carte. Ce n'est pas notre rémunération — nous ne touchons rien dessus.",
      bullets: [
        'Interchange Visa / Mastercard',
        'Authentification 3D Secure v2',
        'Conformité PCI DSS Niveau 1',
        'Traitement sécurisé FedaPay',
      ],
    },
    {
      icon: TrendingUp,
      tag: 'Rémunération',
      label: 'Frais de service BENELYO',
      rate: `${fmtPct(commissionPct)} %`,
      desc: "Notre rémunération, sur le montant envoyé. Elle couvre l'infrastructure, le support, la conformité et les frais de décaissement Mobile Money.",
      bullets: [
        'Serveurs, base de données, Redis',
        'Support client 7j/7 (< 24 h)',
        'Conformité LCB-FT et RGPD',
        'Frais opérateurs Mobile Money',
      ],
    },
    {
      icon: Lock,
      tag: 'Change garanti',
      label: 'Taux de change',
      rate: `${fmtXof(rate)} XOF/€`,
      desc: 'Taux garanti, figé au moment de la validation. Il ne change pas pendant la transaction — ce que vous voyez est ce que le bénéficiaire reçoit.',
      bullets: [
        'Verrouillé pour chaque transaction',
        'Aucun autre frais après validation',
        'Inclut une marge de lissage FX',
        'Traçable dans votre historique',
      ],
    },
  ];

  const comparisonRows = [
    {
      critere: 'Frais affichés avant paiement',
      benelyo: 'Tous affichés',
      banque: 'Découverts à la fin',
    },
    {
      critere: 'Taux verrouillé',
      benelyo: `${fmtXof(rate)} XOF/€`,
      banque: 'Variable',
    },
    {
      critere: 'Frais cachés',
      benelyo: 'Zéro',
      banque: 'Marge FX et commissions',
    },
    {
      critere: 'Montants autorisés',
      benelyo: `${fmtEur(minAmount)} € – ${fmtEur(maxAmount)} €`,
      banque: 'Seuils variables',
    },
    {
      critere: 'Suivi en temps réel',
      benelyo: 'Chaque étape',
      banque: 'Opaque',
    },
    {
      critere: 'Reçu détaillé PDF',
      benelyo: 'Téléchargeable',
      banque: 'Sur demande',
    },
  ];

  const faqs = [
    {
      q: 'Pourquoi y a-t-il deux frais (carte + service) ?',
      a: `Le premier (${fmtPct(cardFeePct)} %) couvre le coût brut du réseau bancaire — Visa, Mastercard, 3D Secure, PCI DSS. Nous ne le touchons pas. Le second (${fmtPct(commissionPct)} %) est notre rémunération : infrastructure, support, conformité LCB-FT et frais de décaissement Mobile Money.`,
    },
    {
      q: 'Comment le montant est-il calculé concrètement ?',
      a: `Vous saisissez le montant total débité sur votre carte (entre ${fmtEur(minAmount)} € et ${fmtEur(maxAmount)} €). Nous retirons d'abord les frais carte (${fmtPct(cardFeePct)} %) pour obtenir le montant envoyé. Sur ce montant, nous prélevons les frais de service (${fmtPct(commissionPct)} %) pour obtenir le net converti, multiplié ensuite par le taux verrouillé (${fmtXof(rate)} XOF/€).`,
    },
    {
      q: 'Les frais changent-ils selon le montant envoyé ?',
      a: `Non. Les deux taux sont des pourcentages fixes, appliqués de façon strictement proportionnelle entre ${fmtEur(minAmount)} € et ${fmtEur(maxAmount)} €. Aucun palier ni tarif dégressif caché.`,
    },
    {
      q: 'Comment le taux de change est-il fixé ?',
      a: `Le taux actuel est de ${fmtXof(rate)} XOF/€ et reste figé pour toute transaction validée. Il intègre une marge de lissage qui couvre la volatilité quotidienne et la compensation.`,
    },
    {
      q: 'Y a-t-il des frais cachés ?',
      a: "Non. Trois lignes au total, toutes affichées avant paiement. Ni frais d'ouverture de compte, ni frais mensuels, ni frais de réception. Si un transfert échoue, le remboursement est intégral.",
    },
    {
      q: 'Que se passe-t-il si le transfert échoue ?',
      a: 'Si le décaissement Mobile Money échoue (numéro invalide, opérateur indisponible, plafond atteint), le montant total débité — frais carte et frais de service inclus — vous est remboursé intégralement sur votre carte.',
    },
    {
      q: 'Puis-je recevoir un justificatif pour mes frais ?',
      a: "Oui. Chaque transaction dispose d'un reçu téléchargeable en PDF depuis votre espace, avec la ventilation complète : montant envoyé, frais carte, frais de service, taux appliqué et montant reçu.",
    },
    {
      q: 'Quel est le coût total tout compris ?',
      a: `Le total cumulé des taux carte (${fmtPct(cardFeePct)} %) et service (${fmtPct(commissionPct)} %) est d'environ ${fmtPct(cardFeePct + commissionPct)} %, intégralement affiché avant confirmation.`,
    },
  ];

  const fadeUp = (delay = 0) => ({
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: prefersReducedMotion ? 0 : 0.65, delay, ease: EASE },
  });

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-x-clip bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-60" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative mx-auto max-w-screen-2xl px-5 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-14 lg:px-8 lg:pt-20 xl:px-10">
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 xl:gap-16">
            <div>
              <motion.div
                {...fadeUp(0)}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface-1 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Grille tarifaire · En direct
              </motion.div>

              <motion.h1
                {...fadeUp(0.06)}
                className="max-w-[660px] text-[40px] font-semibold leading-[1.01] tracking-[-0.04em] sm:text-[52px] md:text-[62px] lg:text-[64px] xl:text-[74px]"
              >
                <span className="block">Tarifs</span>
                <span className="block text-muted-2">transparents.</span>
                <span className="block text-accent">Zéro surprise.</span>
              </motion.h1>

              <motion.p
                {...fadeUp(0.14)}
                className="mt-6 max-w-[500px] text-[15px] leading-relaxed text-muted md:text-[16px]"
              >
                Trois frais. Tous détaillés avant validation. Envoyez entre{' '}
                <span className="font-medium text-foreground">{fmtEur(minAmount)} €</span> et{' '}
                <span className="font-medium text-foreground">{fmtEur(maxAmount)} €</span> vers
                le Bénin, sans frais à la réception.
              </motion.p>

              {/* Métriques clés */}
              <motion.div
                {...fadeUp(0.22)}
                className="mt-9 grid max-w-[540px] grid-cols-3 rounded-2xl border border-border bg-background/90 shadow-[0_2px_12px_-6px_rgba(17,17,17,0.06)]"
              >
                {[
                  { label: 'Frais carte', value: fmtPct(cardFeePct), unit: '%' },
                  { label: 'Frais service', value: fmtPct(commissionPct), unit: '%' },
                  { label: 'Taux garanti', value: fmtXof(rate), unit: 'XOF/€' },
                ].map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`px-3.5 py-4 sm:px-5 ${index > 0 ? 'border-l border-border' : ''}`}
                  >
                    <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 sm:text-[10px]">
                      {stat.label}
                    </p>
                    <p className="font-mono text-[18px] font-bold leading-none tracking-tight tabular-nums text-foreground sm:text-[22px] xl:text-[24px]">
                      {stat.value}
                      <span className="ml-1 text-[10px] font-medium text-muted-2 sm:text-[11px]">
                        {stat.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </motion.div>

              <motion.div
                {...fadeUp(0.3)}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link
                  href="/register"
                  className={buttonVariants({ size: 'lg', className: 'group min-w-48 rounded-xl' })}
                >
                  Créer mon compte
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/#features"
                  className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'rounded-xl' })}
                >
                  Ouvrir le simulateur
                </Link>
              </motion.div>
            </div>

            {/* Bordereau tarifaire interactif */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.16, ease: EASE }}
              className="mx-auto w-full max-w-[500px] lg:max-w-none"
            >
              <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-[0_18px_48px_-20px_rgba(17,17,17,0.12)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-1/80 px-5 py-4 sm:px-6">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    Ventilation en direct
                  </span>
                  <div className="flex items-center gap-1.5">
                    {exampleAmounts.map((preset) => {
                      const isActive = heroExample.total === preset && !isOutOfBounds;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSelectedInput(String(preset))}
                          className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                            isActive
                              ? 'bg-foreground text-background'
                              : 'border border-border bg-background text-muted hover:text-foreground'
                          }`}
                        >
                          {preset} €
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 sm:p-6 md:p-7">
                  <div className="mb-5">
                    <label
                      htmlFor="pricing-total-input"
                      className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2"
                    >
                      Total débité ({fmtEur(minAmount)} € – {fmtEur(maxAmount)} €)
                    </label>
                    <div
                      className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 transition-colors ${
                        isOutOfBounds
                          ? 'border-danger/60 bg-danger/5'
                          : 'border-border bg-surface-1/50 focus-within:border-accent focus-within:bg-background'
                      }`}
                    >
                      <input
                        id="pricing-total-input"
                        type="number"
                        min={minAmount}
                        max={maxAmount}
                        step={1}
                        value={selectedInput}
                        onChange={(e) => setSelectedInput(e.target.value)}
                        className="w-full bg-transparent font-mono text-[22px] font-bold tracking-tight tabular-nums text-foreground outline-none sm:text-[24px]"
                      />
                      <span className="ml-3 rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-semibold text-foreground">
                        EUR
                      </span>
                    </div>
                    {isOutOfBounds && (
                      <p className="mt-1.5 text-[12px] text-danger">
                        Le montant doit être compris entre {fmtEur(minAmount)} € et{' '}
                        {fmtEur(maxAmount)} €.
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 font-mono text-[12px] sm:text-[13px]">
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted">Frais carte ({fmtPct(cardFeePct)} %)</span>
                      <span className="mb-1 flex-1 border-b border-dotted border-border-strong" />
                      <span className="tabular-nums text-muted">− {fmtEur(heroExample.cardFee)} €</span>
                    </div>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-medium text-foreground">Montant envoyé</span>
                      <span className="mb-1 flex-1 border-b border-dotted border-border-strong" />
                      <span className="font-semibold tabular-nums text-foreground">
                        {fmtEur(heroExample.amountSent)} €
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted">Frais service ({fmtPct(commissionPct)} %)</span>
                      <span className="mb-1 flex-1 border-b border-dotted border-border-strong" />
                      <span className="tabular-nums text-muted">− {fmtEur(heroExample.commission)} €</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted">Net converti</span>
                      <span className="mb-1 flex-1 border-b border-dotted border-border-strong" />
                      <span className="tabular-nums text-foreground">{fmtEur(heroExample.net)} €</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted">Taux appliqué</span>
                      <span className="mb-1 flex-1 border-b border-dotted border-border-strong" />
                      <span className="tabular-nums text-muted">× {fmtXof(rate)} XOF/€</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-accent/20 bg-accent/[0.06] px-4 py-4 sm:px-5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                        Reçu au Bénin
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-2">
                        MTN MoMo ou Moov Money
                      </p>
                    </div>
                    <p className="font-mono text-[24px] font-bold leading-none tracking-tight tabular-nums text-accent sm:text-[28px]">
                      {fmtXof(heroExample.received)} <span className="text-[13px] font-semibold">XOF</span>
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===== STRUCTURE DES FRAIS ===== */}
        <section className="relative border-t border-border bg-surface-1/60 py-20 lg:py-28">
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="mb-12 flex flex-col justify-between gap-6 lg:mb-16 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Structure des frais
                </p>
                <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[40px] lg:text-[48px]">
                  Trois lignes. Chacune justifiée.
                </h2>
              </div>
              <p className="max-w-md text-[14px] leading-relaxed text-muted md:text-[15px]">
                Aucun frais d&apos;adhésion, aucun palier variable. Voici exactement ce que vous
                payez et ce que chaque poste finance.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {fees.map((fee, i) => {
                const Icon = fee.icon;
                return (
                  <motion.article
                    key={fee.label}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
                    className={`flex flex-col rounded-2xl border border-border bg-background p-6 transition-colors hover:border-border-strong sm:p-7 ${
                      i === 2 ? 'md:col-span-2 lg:col-span-1' : ''
                    }`}
                  >
                    <div className="mb-6 flex items-start justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-1 text-accent">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="text-right">
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-2">
                          {fee.tag}
                        </p>
                        <p className="mt-0.5 font-mono text-[22px] font-bold leading-none tabular-nums tracking-tight text-foreground sm:text-[25px]">
                          {fee.rate}
                        </p>
                      </div>
                    </div>

                    <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-foreground">
                      {fee.label}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                      {fee.desc}
                    </p>

                    <ul className="mt-6 flex-1 space-y-2.5 border-t border-dashed border-border pt-5 text-[13px] text-muted">
                      {fee.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== EXEMPLES CONCRETS ===== */}
        <section className="relative mx-auto max-w-screen-2xl px-5 py-20 sm:px-6 lg:px-8 lg:py-28 xl:px-10">
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Exemples chiffrés
            </p>
            <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[40px] lg:text-[48px]">
              Calculs basés sur nos tarifs actuels.
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
              La ventilation complète — du débit carte jusqu&apos;à la réception sur le portefeuille
              Mobile Money.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
            {examples.map((ex, i) => (
              <motion.div
                key={ex.total}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
                className="flex flex-col justify-between rounded-2xl border border-border bg-background p-6 shadow-[0_2px_12px_-6px_rgba(17,17,17,0.05)] sm:p-7"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between border-b border-dashed border-border pb-4">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                      Débit carte
                    </span>
                    <span className="font-mono text-[18px] font-bold tabular-nums text-foreground">
                      {fmtEur(ex.total)} €
                    </span>
                  </div>

                  <div className="space-y-2.5 font-mono text-[12px]">
                    <div className="flex justify-between">
                      <span className="text-muted">Frais carte</span>
                      <span className="tabular-nums text-muted">− {fmtEur(ex.cardFee)} €</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Montant envoyé</span>
                      <span className="tabular-nums text-foreground">{fmtEur(ex.amountSent)} €</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Frais service</span>
                      <span className="tabular-nums text-muted">− {fmtEur(ex.commission)} €</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-baseline justify-between rounded-xl border border-accent/20 bg-accent/[0.05] px-4 py-3.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Reçu
                  </span>
                  <span className="font-mono text-[20px] font-bold leading-none tabular-nums text-accent sm:text-[22px]">
                    {fmtXof(ex.received)} <span className="text-[12px]">XOF</span>
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ===== CE QUE NOUS PRÉLEVONS / NE PRÉLEVONS PAS ===== */}
        <section className="relative border-t border-border bg-surface-1/60 py-20 lg:py-28">
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="mb-12 max-w-2xl">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Politique tarifaire
              </p>
              <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[40px] lg:text-[48px]">
                Ce que nous prélevons.
                <br />
                Ce que nous ne prélevons pas.
              </h2>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="rounded-2xl border border-border bg-background p-6 sm:p-8"
              >
                <div className="mb-6 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
                    Facturé en toute transparence
                  </p>
                </div>
                <ul className="space-y-5 text-[14px] leading-relaxed text-muted">
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">
                        Frais carte · {fmtPct(cardFeePct)} %
                      </strong>{' '}
                      — coût brut du réseau Visa/Mastercard (interchange, 3D Secure, PCI DSS).
                      Nous ne touchons aucune marge dessus.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">
                        Frais service · {fmtPct(commissionPct)} %
                      </strong>{' '}
                      — notre rémunération : infrastructure, support 7j/7, conformité LCB-FT et
                      frais opérateurs Mobile Money.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">Marge de lissage FX</strong> — intégrée
                      au taux {fmtXof(rate)} XOF/€ pour couvrir la volatilité quotidienne et la
                      compensation.
                    </span>
                  </li>
                </ul>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: 0.06, ease: EASE }}
                className="rounded-2xl border border-border bg-background p-6 sm:p-8"
              >
                <div className="mb-6 flex items-center gap-2.5">
                  <XCircle className="h-4 w-4 text-muted-2" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
                    Jamais facturé
                  </p>
                </div>
                <ul className="space-y-3.5 text-[14px] leading-relaxed text-muted">
                  {[
                    "Frais d'ouverture de compte",
                    'Frais mensuels de tenue',
                    'Frais sur réception pour le bénéficiaire',
                    'Frais de retrait Mobile Money',
                    'Frais de rejet ou de remboursement',
                    'Marge cachée sur le taux de change',
                    'Frais additionnels après validation',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Minus className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-2" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ===== TABLEAU COMPARATIF ===== */}
        <section className="relative mx-auto max-w-screen-2xl px-5 py-20 sm:px-6 lg:px-8 lg:py-28 xl:px-10">
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Comparatif
            </p>
            <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[40px] lg:text-[48px]">
              Transparence, pas promesse.
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
              Nous ne prétendons pas être les moins chers. Nous garantissons que vous savez
              exactement ce que vous payez avant de valider.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-background">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Critère
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold text-foreground sm:px-6">
                    BENELYO
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Virement bancaire
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px] sm:text-[14px]">
                {comparisonRows.map((row) => (
                  <tr key={row.critere} className="transition-colors hover:bg-surface-1/40">
                    <td className="px-5 py-4 text-muted sm:px-6">{row.critere}</td>
                    <td className="px-5 py-4 sm:px-6">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-success">
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        {row.benelyo}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-[12px] text-muted-2 sm:px-6">
                      {row.banque}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== AFFECTATION DES FRAIS DE SERVICE ===== */}
        <section className="relative border-t border-border bg-surface-1/60 py-20 lg:py-28">
          <div className="mx-auto max-w-screen-2xl px-5 sm:px-6 lg:px-8 xl:px-10">
            <div className="mb-12 max-w-2xl">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Affectation des {fmtPct(commissionPct)} %
              </p>
              <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[40px] lg:text-[48px]">
                Derrière chaque frais, un coût réel.
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Server,
                  title: 'Infrastructure',
                  desc: 'Serveurs, base PostgreSQL, cache Redis et supervision continue pour traiter chaque transfert en quelques secondes.',
                },
                {
                  icon: LifeBuoy,
                  title: 'Support client',
                  desc: 'Une question ou un blocage ? Notre équipe répond en moins de 24 h, 7j/7, par email et depuis votre espace.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Conformité',
                  desc: 'Vérification KYC, LCB-FT, RGPD et conservation légale des justificatifs indispensables à l’activité.',
                },
                {
                  icon: Users,
                  title: 'Décaissement opérateur',
                  desc: `MTN et Moov prélèvent leurs propres frais sur chaque envoi vers le Bénin. Ils sont inclus dans les ${fmtPct(commissionPct)} %.`,
                },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}
                    className="rounded-2xl border border-border bg-background p-6"
                  >
                    <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-1 text-accent">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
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
                <h2 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]">
                  Tout est clair avant l&apos;envoi.
                </h2>
              </div>

              <div className="divide-y divide-border rounded-2xl border border-border bg-surface-1/40">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="px-5 py-4.5 sm:px-6 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left font-medium text-foreground"
                      >
                        <span className="text-[15px]">{item.q}</span>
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
                            transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: EASE }}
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
        <section className="relative mx-auto max-w-screen-2xl px-5 pb-20 pt-4 sm:px-6 lg:px-8 xl:px-10">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="overflow-hidden rounded-3xl bg-[#111111] px-6 py-12 text-white sm:px-10 md:px-14 md:py-16"
          >
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
                  Prochaine étape
                </p>
                <h2 className="text-[32px] font-semibold leading-[1.04] tracking-[-0.04em] sm:text-[44px] lg:text-[52px]">
                  Vous connaissez le prix.
                  <br />
                  Lancez votre transfert.
                </h2>
                <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-zinc-400">
                  {fmtEur(minAmount)} € minimum · {fmtEur(maxAmount)} € maximum. Aucun frais
                  d&apos;adhésion. Vous ne payez que l&apos;opération validée.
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
                  href="/#how"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'rounded-xl border-white/15 bg-white/10 text-white hover:bg-white/15',
                  })}
                >
                  Voir le parcours
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ===== FOOTER ===== */}
        <footer className="border-t border-border bg-surface-1/50 py-10">
          <div className="mx-auto flex max-w-screen-2xl flex-col justify-between gap-6 px-5 sm:px-6 md:flex-row md:items-center lg:px-8 xl:px-10">
            <div>
              <span className="text-[14px] font-bold tracking-[0.08em] text-foreground">
                BENELYO
              </span>
              <p className="mt-1 text-[13px] text-muted">
                Corridor France — Bénin · Paiement par carte, livraison Mobile Money.
              </p>
            </div>
            <div className="flex flex-wrap gap-5 text-[13px] text-muted">
              <Link href="/" className="hover:text-foreground">Accueil</Link>
              <Link href="/#features" className="hover:text-foreground">Simulateur</Link>
              <Link href="/#how" className="hover:text-foreground">Étapes</Link>
              <Link href="/login" className="hover:text-foreground">Connexion</Link>
            </div>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}