'use client';

import { useState } from 'react';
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
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
  return Number.isInteger(r) ? r.toString() : r.toFixed(1);
};

const EXAMPLES = [50, 100, 500];
const EXAMPLE_MIN = 50;

export default function PricingPage() {
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // ===== Valeurs dynamiques =====
  const rate = settings?.exchangeRate ?? 650;
  const commissionRate = settings?.commissionRate ?? 0.055;
  const cardFeeRate = settings?.cardFeeRate ?? 0.035;
  const commissionPct = commissionRate * 100;
  const cardFeePct = cardFeeRate * 100;

  // ===== Modèle B : calculs depuis le TOTAL =====
  const compute = (total: number) => {
    const amountSent = Math.floor(total * (1 - cardFeeRate) * 100) / 100;
    const cardFee = Math.round((total - amountSent) * 100) / 100;
    const commission = Math.round(amountSent * commissionRate * 100) / 100;
    const net = Math.round((amountSent - commission) * 100) / 100;
    const received = Math.floor(net * rate);
    return { total, amountSent, cardFee, commission, net, received };
  };

  const heroExample = compute(EXAMPLE_MIN);
  const examples = EXAMPLES.map(compute);

  // ===== Fees (plus de champ num) =====
  const fees = [
    {
      icon: CreditCard,
      label: 'Frais carte bancaire',
      rate: `${fmtPct(cardFeePct)} %`,
      desc: "Prélevé par le réseau bancaire pour chaque paiement par carte. Ce n'est pas notre rémunération — nous ne touchons rien dessus.",
      bullets: [
        'Interchange Visa / Mastercard',
        'Authentification 3D Secure v2',
        'Conformité PCI DSS Niveau 1',
        'Coût de conversion EUR → XOF',
      ],
    },
    {
      icon: TrendingUp,
      label: 'Frais de service BENELYO',
      rate: `${fmtPct(commissionPct)} %`,
      desc: "Notre rémunération, sur le montant envoyé. Elle couvre l'infrastructure, le support, la conformité et les frais de décaissement Mobile Money.",
      bullets: [
        'Serveurs, base de données, Redis',
        'Support client 7j/7 (< 24 h)',
        'Conformité LCB-FT et RGPD',
        'Frais opérateurs Mobile Money (1,8-2 %)',
        'Notre marge — environ 1,5-2 %',
      ],
    },
    {
      icon: Lock,
      label: 'Taux de change',
      rate: `${fmtXof(rate)} XOF/€`,
      desc: "Taux garanti, figé au moment de la validation. Il ne change pas pendant la transaction — ce que vous voyez est ce que le bénéficiaire reçoit.",
      bullets: [
        'Verrouillé pour chaque transaction',
        'Aucun autre frais après validation',
        'Inclut une marge de lissage FX',
        'Disponible dans l’historique',
      ],
    },
  ];

  const faqs = [
    {
      q: 'Pourquoi y a-t-il deux frais (carte + service) ?',
      a: `Le premier (${fmtPct(cardFeePct)} %) couvre le coût brut du réseau bancaire — Visa, Mastercard, 3D Secure, PCI DSS. Nous ne le touchons pas : il est versé aux intermédiaires. Le second (${fmtPct(commissionPct)} %) est notre rémunération : infrastructure, support, conformité LCB-FT, frais de décaissement Mobile Money et marge. C'est ce qui nous permet de rester opérationnels et joignables.`,
    },
    {
      q: 'Comment le montant est-il calculé concrètement ?',
      a: `Vous saisissez le montant total débité sur votre carte (ex. 100 €). Nous retirons d'abord les frais carte (${fmtPct(cardFeePct)} %) pour obtenir le montant envoyé. Sur ce montant, nous prélevons les frais de service (${fmtPct(commissionPct)} %) pour obtenir le net converti. Le net est enfin multiplié par le taux verrouillé (${fmtXof(rate)} XOF/€), arrondi à l'unité inférieure — ce qui protège le bénéficiaire.`,
    },
    {
      q: 'Les frais changent-ils selon le montant envoyé ?',
      a: "Non. Les deux taux sont des pourcentages fixes, appliqués de façon strictement proportionnelle. Un transfert de 50 € supporte le même pourcentage qu'un transfert de 3 000 €. Aucun palier, aucun tarif dégressif caché, aucune surprise à l'augmentation.",
    },
    {
      q: 'Comment le taux de change est-il fixé ?',
      a: `Le taux est fixé à ${fmtXof(rate)} XOF/€ et ne change pas d'une transaction à l'autre. Il intègre une marge de lissage qui couvre la volatilité quotidienne des marchés et le coût de compensation. Cette marge est constante et disclosed avant validation — elle n'augmente pas en cas de tension sur les marchés.`,
    },
    {
      q: 'Y a-t-il des frais cachés ?',
      a: "Non. Trois frais au total, tous affichés dans le simulateur et dans l'écran de confirmation avant paiement. Ni frais d'ouverture de compte, ni frais mensuels, ni frais de retrait, ni frais sur réception (le bénéficiaire reçoit exactement ce qui est annoncé). Si un transfert échoue, le remboursement est intégral — nous ne conservons rien.",
    },
    {
      q: 'Que se passe-t-il si le transfert échoue ?',
      a: "Si le décaissement Mobile Money échoue (numéro invalide, opérateur indisponible, plafond atteint), le montant total débité — frais carte et frais de service inclus — vous est remboursé intégralement sur votre carte sous 3 à 5 jours ouvrés. Vous êtes notifié par email à chaque étape.",
    },
    {
      q: 'Puis-je recevoir un justificatif pour mes frais ?',
      a: "Oui. Chaque transaction dispose d'un reçu téléchargeable en PDF depuis votre espace, avec la ventilation complète : montant envoyé, frais carte, frais de service, taux appliqué et montant reçu. Ce reçu mentionne la référence unique de l'opération et la date/heure exacte.",
    },
    {
      q: 'Ces frais sont-ils compétitifs ?',
      a: `Pour un transfert de 100 €, le coût total est d'environ ${fmtPct(cardFeePct + commissionPct)} % du montant (tout compris, tout affiché). Les virements bancaires traditionnels facturent souvent 20-30 € fixes + 2-4 % de marge FX cachée, avec 3-5 jours de délai et un taux non verrouillé. Notre modèle est transparent, instantané, et sans surprise.`,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-70" />
        <Header />

        {/* ===== HERO ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 pb-24 pt-12 lg:pb-32 lg:pt-20">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:items-center">
            <div>
              <motion.p
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface-1 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-accent"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Tarifs · Documentation complète
              </motion.p>

              <motion.h1
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
                className="max-w-[680px] text-[42px] font-semibold leading-[1.0] tracking-[-0.04em] md:text-[62px] lg:text-[74px]"
              >
                <span className="block">Tarifs</span>
                <span className="block text-muted-2">transparents.</span>
                <span className="block text-accent">Zéro surprise.</span>
              </motion.h1>

              <motion.p
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
                className="mt-7 max-w-[520px] text-[16px] leading-relaxed text-muted"
              >
                Trois frais. Tous affichés avant la validation. Aucun ajout
                caché, aucune conversion surprise, aucun frais après coup.
              </motion.p>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.24, ease: EASE }}
                className="mt-12 grid max-w-[560px] grid-cols-3 rounded-2xl border border-border bg-surface-1/80"
              >
                {[
                  { label: 'Frais carte', value: fmtPct(cardFeePct), unit: '%' },
                  { label: 'Frais service', value: fmtPct(commissionPct), unit: '%' },
                  { label: 'Taux garanti', value: fmtXof(rate), unit: 'XOF/€' },
                ].map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`px-4 py-4 md:px-5 ${
                      index > 0 ? 'border-l border-border' : ''
                    }`}
                  >
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                      {stat.label}
                    </p>
                    <p className="font-mono text-[20px] font-bold leading-none tracking-tight text-foreground md:text-[24px]">
                      {stat.value}
                      <span className="ml-1 text-[11px] font-medium text-muted-2">
                        {stat.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.32, ease: EASE }}
                className="mt-10 flex flex-col gap-3 sm:flex-row"
              >
                <Link href="/register">
                  <Button size="lg" className="group min-w-48 rounded-xl">
                    Créer mon compte
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="/#features">
                  <Button variant="secondary" size="lg" className="rounded-xl">
                    Voir le simulateur
                  </Button>
                </Link>
              </motion.div>
            </div>

            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.2, ease: EASE }}
              className="relative"
            >
              <div className="rounded-2xl border border-border bg-surface-1 p-6 md:p-7 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)]">
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                    Exemple · {fmtEur(heroExample.total)} €
                  </span>
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
                    {fmtXof(heroExample.received)} XOF reçus
                  </span>
                </div>

                <div className="space-y-2.5 font-mono text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-muted">Vous payez</span>
                    <span className="font-semibold tabular-nums">
                      {fmtEur(heroExample.total)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      − Frais carte ({fmtPct(cardFeePct)} %)
                    </span>
                    <span className="tabular-nums text-muted">
                      {fmtEur(heroExample.cardFee)} €
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2.5">
                    <span className="text-foreground font-medium">
                      Montant envoyé
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {fmtEur(heroExample.amountSent)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      − Frais service ({fmtPct(commissionPct)} %)
                    </span>
                    <span className="tabular-nums text-muted">
                      {fmtEur(heroExample.commission)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Net converti</span>
                    <span className="tabular-nums text-foreground">
                      {fmtEur(heroExample.net)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">× Taux verrouillé</span>
                    <span className="tabular-nums text-muted">
                      {fmtXof(rate)} XOF/€
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-accent/20 bg-accent/5 px-4 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                    Bénéficiaire reçoit
                  </span>
                  <span className="font-mono text-[22px] font-bold tabular-nums text-accent">
                    {fmtXof(heroExample.received)}{' '}
                    <span className="text-[13px]">XOF</span>
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===== FEE STRUCTURE — CENTRÉE ===== */}
        <section className="relative border-t border-border bg-surface-1/70 py-28 lg:py-36">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="mx-auto mb-16 max-w-2xl text-center">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Structure des frais
              </p>
              <h2 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                Trois frais. Chacun justifié.
              </h2>
              <p className="mt-6 text-[15px] leading-relaxed text-muted">
                Aucun frais caché. Aucun frais variable. Aucun frais
                d&apos;adhésion. Voici exactement ce que vous payez et ce que
                cela couvre.
              </p>
            </div>

            <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-3">
              {fees.map((fee, i) => {
                const Icon = fee.icon;
                return (
                  <motion.article
                    key={fee.label}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.55, delay: i * 0.08, ease: EASE }}
                    className="group rounded-2xl border border-border bg-background p-7 transition-colors hover:border-accent/40 md:p-8"
                  >
                    <div className="mb-7 flex items-start justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-1 text-accent">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[26px] font-bold tabular-nums tracking-tight text-foreground">
                        {fee.rate}
                      </span>
                    </div>

                    <h3 className="text-[20px] font-semibold tracking-[-0.02em]">
                      {fee.label}
                    </h3>
                    <p className="mt-3 text-[14px] leading-relaxed text-muted">
                      {fee.desc}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t border-dashed border-border pt-6 text-[13px] text-muted">
                      {fee.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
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

        {/* ===== EXAMPLES — gauche/droite ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 py-28 lg:py-36">
          <div className="mb-16 max-w-2xl">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Exemples concrets
            </p>
            <h2 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
              Trois montants, trois calculs.
            </h2>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">
              Pour chaque montant, la ventilation complète — du débit carte
              jusqu&apos;à la réception Mobile Money.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {examples.map((ex, i) => (
              <motion.div
                key={ex.total}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: i * 0.08, ease: EASE }}
                className="rounded-2xl border border-border bg-background p-7 md:p-8"
              >
                <div className="mb-6 flex items-baseline justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                    Transfert {fmtEur(ex.total)} €
                  </p>
                </div>

                <div className="space-y-3 font-mono text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-muted">Montant envoyé</span>
                    <span className="tabular-nums text-foreground">
                      {fmtEur(ex.amountSent)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Frais carte</span>
                    <span className="tabular-nums text-muted">
                      {fmtEur(ex.cardFee)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Frais service</span>
                    <span className="tabular-nums text-muted">
                      {fmtEur(ex.commission)} €
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-border pt-3">
                    <span className="text-muted">Total débité</span>
                    <span className="tabular-nums font-semibold text-foreground">
                      {fmtEur(ex.total)} €
                    </span>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                    Bénéficiaire reçoit
                  </p>
                  <p className="mt-1.5 font-mono text-[22px] font-bold leading-none tracking-tight text-accent tabular-nums">
                    {fmtXof(ex.received)}{' '}
                    <span className="text-[13px]">XOF</span>
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ===== WHY THESE FEES — gauche/droite ===== */}
        <section className="relative border-t border-border bg-surface-1/70 py-28 lg:py-36">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="mb-16 max-w-2xl">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Pourquoi ces frais
              </p>
              <h2 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                Ce que nous prélevons.
                <br />
                Ce que nous ne prélevons pas.
              </h2>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: EASE }}
                className="rounded-2xl border border-border bg-background p-7 md:p-9"
              >
                <div className="mb-6 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    Ce que nous prélevons
                  </p>
                </div>
                <ul className="space-y-5 text-[14px] leading-relaxed text-muted">
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">
                        Frais carte · {fmtPct(cardFeePct)} %
                      </strong>{' '}
                      — coût brut du réseau Visa/Mastercard. Interchange,
                      scheme fee, 3D Secure, PCI DSS. Nous ne touchons rien
                      dessus.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">
                        Frais service · {fmtPct(commissionPct)} %
                      </strong>{' '}
                      — notre rémunération. Couvre infrastructure, support,
                      conformité LCB-FT, frais opérateurs Mobile Money (1,8-2 %),
                      et marge nette d&apos;environ 1,5-2 %.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>
                      <strong className="text-foreground">
                        Marge de lissage FX
                      </strong>{' '}
                      — intégrée au taux {fmtXof(rate)} XOF/€. Couvre la
                      volatilité des marchés et les coûts de compensation.
                    </span>
                  </li>
                </ul>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
                className="rounded-2xl border border-border bg-background p-7 md:p-9"
              >
                <div className="mb-6 flex items-center gap-2.5">
                  <XCircle className="h-4 w-4 text-muted-2" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    Ce que nous ne prélevons pas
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
                    'Frais de change additionnels après validation',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <XCircle className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-2" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ===== COMPARISON — gauche/droite ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 py-28 lg:py-36">
          <div className="mb-16 max-w-2xl">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Comparé aux alternatives
            </p>
            <h2 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
              Transparence, pas promesse.
            </h2>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">
              Nous ne prétendons pas être les moins chers. Nous prétendons que
              vous savez exactement ce que vous payez — avant de payer.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-background">
            <div className="grid grid-cols-[1.4fr_1fr_1fr] border-b border-border bg-surface-1 px-6 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
              <span>Critère</span>
              <span>BENELYO</span>
              <span className="hidden md:block">Virement bancaire</span>
              <span className="md:hidden">Banque</span>
            </div>

            {[
              {
                critere: 'Frais affichés avant paiement',
                benelyo: '✓ Tous',
                benelyoOk: true,
                banque: '✗ Découverts à la fin',
                banqueOk: false,
              },
              {
                critere: 'Taux verrouillé',
                benelyo: `✓ ${fmtXof(rate)} XOF/€`,
                benelyoOk: true,
                banque: '✗ Variable',
                banqueOk: false,
              },
              {
                critere: 'Frais cachés',
                benelyo: '✓ Zéro',
                benelyoOk: true,
                banque: '✗ Marge FX, commissions',
                banqueOk: false,
              },
              {
                critere: 'Délai de réception',
                benelyo: '45 secondes',
                benelyoOk: true,
                banque: '3 à 5 jours ouvrés',
                banqueOk: false,
              },
              {
                critere: 'Suivi temps réel',
                benelyo: '✓ Chaque étape',
                benelyoOk: true,
                banque: '✗ Opaque',
                banqueOk: false,
              },
              {
                critere: 'Reçu détaillé PDF',
                benelyo: '✓ Téléchargeable',
                benelyoOk: true,
                banque: '✗ Sur demande',
                banqueOk: false,
              },
            ].map((row, i) => (
              <div
                key={row.critere}
                className={`grid grid-cols-[1.4fr_1fr_1fr] items-center gap-4 px-6 py-5 text-[13px] md:grid-cols-[1.4fr_1fr_1fr_1fr] ${
                  i > 0 ? 'border-t border-border' : ''
                }`}
              >
                <span className="text-muted">{row.critere}</span>
                <span
                  className={`font-mono text-[12px] ${
                    row.benelyoOk ? 'text-success' : 'text-muted-2'
                  }`}
                >
                  {row.benelyo}
                </span>
                <span
                  className={`font-mono text-[12px] ${
                    row.banqueOk ? 'text-success' : 'text-muted-2'
                  }`}
                >
                  {row.banque}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ===== WHAT FEES COVER — gauche/droite ===== */}
        <section className="relative border-t border-border bg-surface-1/70 py-28 lg:py-36">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="mb-16 max-w-2xl">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                À quoi servent concrètement les {fmtPct(commissionPct)} %
              </p>
              <h2 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] md:text-[50px]">
                Derrière chaque frais, un coût réel.
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Server,
                  title: 'Infrastructure',
                  desc: 'Serveurs, base PostgreSQL, cache Redis, monitoring 24/7. Nécessaires pour traiter chaque transfert en quelques secondes avec 99 %+ de succès.',
                },
                {
                  icon: LifeBuoy,
                  title: 'Support client',
                  desc: 'Une question, un incident, un transfert bloqué ? Notre équipe répond en moins de 24 h, 7j/7, par email et dans votre espace.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Conformité',
                  desc: 'Vérification KYC, LCB-FT, RGPD, conservation légale des données. Obligatoire pour opérer légalement dans le transfert de fonds.',
                },
                {
                  icon: Users,
                  title: 'Décaissement Mobile Money',
                  desc: 'MTN et Moov prélèvent leurs propres frais (1,8-2 %) sur chaque envoi vers le Bénin. Nous les absorbons dans le 5,5 %.',
                },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}
                    className="rounded-2xl border border-border bg-background p-7"
                  >
                    <span className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-1 text-accent">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-[16px] font-semibold tracking-[-0.01em]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== FAQ — gauche/droite ===== */}
        <section className="relative border-t border-border bg-background py-28 lg:py-36">
          <div className="container mx-auto max-w-screen-2xl px-6">
            <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
              <div>
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Questions fréquentes
                </p>
                <h2 className="text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] md:text-[42px]">
                  Tout est clair avant l&apos;envoi.
                </h2>
                <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-muted">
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
                    <div key={item.q} className="px-6 py-6">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`pricing-faq-${idx}`}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left font-medium text-foreground"
                      >
                        <span className="text-[15px] md:text-[16px]">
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
                            id={`pricing-faq-${idx}`}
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
                              ease: EASE,
                            }}
                            className="overflow-hidden"
                          >
                            <p className="pt-4 text-[14px] leading-relaxed text-muted">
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

        {/* ===== CTA — CENTRÉE ===== */}
        <section className="relative container mx-auto max-w-screen-2xl px-6 py-24 lg:py-32">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="relative overflow-hidden rounded-3xl bg-[#111111] px-7 py-16 text-white md:px-14 md:py-24"
          >
            <div className="relative mx-auto max-w-3xl text-center">
              <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
                Prochaine étape
              </p>
              <h2 className="text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] md:text-[56px]">
                Vous connaissez les frais.
                <br />
                Il reste à envoyer.
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-zinc-400">
                Simulez votre transfert en 5 secondes, ouvrez un compte
                gratuitement, et payez uniquement quand vous transférez.
              </p>

              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/register">
                  <Button size="lg" className="group rounded-xl">
                    Créer mon compte
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link href="/#features">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="rounded-xl border-white/15 bg-white/10 text-white hover:bg-white/15"
                  >
                    Voir le simulateur
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ===== FOOTER (placeholder homepage — à swap quand tu fournis ton code) ===== */}
        <footer className="border-t border-border bg-surface-1/50 py-14">
          <div className="container mx-auto flex max-w-screen-2xl flex-col justify-between gap-8 px-6 md:flex-row md:items-center">
            <div>
              <Link
                href="/"
                className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
                  BENELYO
                </span>
                <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
              </Link>
              <p className="mt-2 text-[13px] text-muted">
                Corridor France — Bénin · Paiement par carte, livraison Mobile
                Money.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-[13px] text-muted">
              <Link href="/#features" className="hover:text-foreground">
                Simulateur
              </Link>
              <Link href="/pricing" className="hover:text-foreground">
                Tarifs
              </Link>
              <Link href="/#how" className="hover:text-foreground">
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