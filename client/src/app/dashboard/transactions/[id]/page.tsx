'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Printer,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type Status =
  | 'INITIATED'
  | 'PENDING_PAYMENT'
  | 'PAYMENT_CONFIRMED'
  | 'PROCESSING'
  | 'PAYOUT_IN_PROGRESS'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUND_IN_PROGRESS'
  | 'REFUNDED'
  | 'UNDER_REVIEW';

type Transaction = {
  id: string;
  reference: string;
  amountEur: string;
  commissionEur: string;
  netAmountEur: string;
  amountXof: string;
  exchangeRate: string;
  cardFeeRate: string;
  cardFeeEur: string;
  totalAmountEur: string;
  grossAmountXof: string;
  status: Status;
  fedapayTransactionId: string | null;
  fedapayPayoutId: string | null;
  createdAt: string;
  updatedAt: string;
  beneficiary: {
    firstName: string;
    lastName: string;
    phone: string;
    operator: 'MTN' | 'MOOV';
  };
};

type StatusMeta = {
  label: string;
  color: string;
  bg: string;
  border: string;
  icon: LucideIcon;
  desc: string;
};

const STATUS_MAP: Record<Status, StatusMeta> = {
  INITIATED: {
    label: 'Initié',
    color: 'text-muted',
    bg: 'bg-surface-2',
    border: 'border-border',
    icon: Clock,
    desc: 'Transaction créée.',
  },
  PENDING_PAYMENT: {
    label: 'En attente de paiement',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: Clock,
    desc: 'En attente de confirmation de votre paiement.',
  },
  PAYMENT_CONFIRMED: {
    label: 'Paiement reçu',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: CheckCircle2,
    desc: 'Paiement validé. Le décaissement est en cours.',
  },
  PROCESSING: {
    label: 'En traitement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: Clock,
    desc: 'Traitement en cours.',
  },
  PAYOUT_IN_PROGRESS: {
    label: 'Décaissement en cours',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: Clock,
    desc: 'Fonds en route vers le bénéficiaire.',
  },
  SUCCESS: {
    label: 'Transfert livré',
    color: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/25',
    icon: CheckCircle2,
    desc: 'Le bénéficiaire a reçu les fonds.',
  },
  FAILED: {
    label: 'Échoué',
    color: 'text-danger',
    bg: 'bg-danger/10',
    border: 'border-danger/25',
    icon: AlertCircle,
    desc: 'La transaction a échoué. Remboursement prévu.',
  },
  REFUND_IN_PROGRESS: {
    label: 'Remboursement en cours',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: Clock,
    desc: 'Le remboursement est en cours de traitement.',
  },
  REFUNDED: {
    label: 'Remboursé',
    color: 'text-muted',
    bg: 'bg-surface-2',
    border: 'border-border',
    icon: CheckCircle2,
    desc: 'Le montant a été remboursé sur votre carte.',
  },
  UNDER_REVIEW: {
    label: 'En vérification',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: AlertCircle,
    desc: 'Transaction en cours de vérification.',
  },
};

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtEur = (n: string | number) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0,00';
};

const fmtXof = (n: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

const fmtRate = (n: string | number) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
    : '—';
};

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const prefersReducedMotion = useReducedMotion();

  const [tx, setTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const fetchTx = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/transactions/${id}`);
      setTx(res.data.data as Transaction);
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      setError(
        status === 404
          ? 'Cette transaction est introuvable.'
          : 'Impossible de charger les détails de cette transaction.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTx();
  }, [fetchTx]);

  const handleCopyRef = async () => {
    if (!tx) return;
    try {
      await navigator.clipboard.writeText(tx.reference);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Silencieux si l'API clipboard est bloquée
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-4 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement du reçu…</p>
      </div>
    );
  }

  if (error || !tx) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 md:px-10">
        <Link
          href="/dashboard/transactions"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l&apos;historique
        </Link>
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Transaction indisponible
              </h1>
              <p className="mt-1 text-[14px] text-danger">{error || 'Erreur inconnue.'}</p>
              <Button size="sm" variant="secondary" onClick={fetchTx} className="mt-4">
                Réessayer
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const status = STATUS_MAP[tx.status] ?? STATUS_MAP.INITIATED;
  const StatusIcon = status.icon;

  const hasCardFee = Number(tx.cardFeeEur) > 0;
  const commissionPct =
    Number(tx.amountEur) > 0
      ? (Number(tx.commissionEur) / Number(tx.amountEur)) * 100
      : 0;
  const cardFeePct = Number(tx.cardFeeRate) * 100;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 md:px-8 md:py-10 lg:px-10 print:max-w-none print:p-0">
        {/* En-tête */}
        <header className="mb-8 print:hidden">
          <Link
            href="/dashboard/transactions"
            className="mb-5 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à l&apos;historique
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <button
                type="button"
                onClick={handleCopyRef}
                aria-label="Copier la référence du transfert"
                className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-surface-1 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-2 transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <span>Réf #{tx.reference.slice(0, 8)}</span>
                {copiedRef ? (
                  <Check className="h-3 w-3 text-success" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>

              <h1 className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-foreground sm:text-[34px]">
                {fmtXof(tx.amountXof)}{' '}
                <span className="text-[19px] font-medium text-muted sm:text-[22px]">
                  XOF
                </span>
              </h1>
              <p className="mt-1 text-[13px] text-muted sm:text-[14px]">
                envoyés à {tx.beneficiary.firstName} {tx.beneficiary.lastName}
              </p>
              {hasCardFee && (
                <p className="mt-1 font-mono text-[12px] text-muted-2">
                  Payé {fmtEur(tx.totalAmountEur)} € (frais carte inclus)
                </p>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-2 self-start rounded-full border px-4 py-2 text-[13px] font-medium ${status.bg} ${status.color} ${status.border}`}
            >
              <StatusIcon className="h-4 w-4" />
              {status.label}
            </span>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] print:block">
          {/* Reçu papier crème */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
          >
            <div className="overflow-hidden rounded-2xl border border-[#e2ded3] shadow-[0_14px_38px_-24px_rgba(17,17,17,0.22)] print:rounded-none print:shadow-none">
              <div className="h-2.5 bg-[#171813]" />
              <svg
                viewBox="0 0 400 14"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="-mt-px block h-3 w-full bg-[#f3f0e7]"
              >
                <path
                  d="M0 0 L0 7 L7 0 L14 7 L21 0 L28 7 L35 0 L42 7 L49 0 L56 7 L63 0 L70 7 L77 0 L84 7 L91 0 L98 7 L105 0 L112 7 L119 0 L126 7 L133 0 L140 7 L147 0 L154 7 L161 0 L168 7 L175 0 L182 7 L189 0 L196 7 L203 0 L210 7 L217 0 L224 7 L231 0 L238 7 L245 0 L252 7 L259 0 L266 7 L273 0 L280 7 L287 0 L294 7 L301 0 L308 7 L315 0 L322 7 L329 0 L336 7 L343 0 L350 7 L357 0 L364 7 L371 0 L378 7 L385 0 L392 7 L400 0 Z"
                  fill="#f3f0e7"
                />
              </svg>

              <div className="bg-[#f3f0e7] px-5 pb-7 pt-4 text-[#171813] sm:px-7 sm:pb-8">
                <div className="mb-6 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-bold tracking-[0.08em] text-[#171813]">
                      BENELYO
                    </span>
                    <span className="h-2 w-2 rounded-[3px] border border-[#5266eb] bg-[#5266eb]/25" />
                  </div>
                  <div className="text-right font-mono text-[10px] leading-[1.55] text-[#6d6c65]">
                    <div>#{tx.reference.slice(0, 8)}</div>
                    <div>{fmtDateTime(tx.createdAt)}</div>
                  </div>
                </div>

                <div className="my-4 border-t border-dashed border-[#bbb8ae]" />

                {/* Détail du transfert (valeurs enregistrées en base) */}
                <div className="space-y-2.5 font-mono text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6d6c65]">Montant envoyé</span>
                    <span className="font-semibold tabular-nums">
                      {fmtEur(tx.amountEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6d6c65]">
                      Frais de service
                      {commissionPct > 0 && ` (${fmtPct(commissionPct)} %)`}
                    </span>
                    <span className="font-semibold tabular-nums">
                      − {fmtEur(tx.commissionEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6d6c65]">Montant converti</span>
                    <span className="font-semibold tabular-nums">
                      {fmtEur(tx.netAmountEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6d6c65]">Taux appliqué</span>
                    <span className="font-semibold tabular-nums">
                      {fmtRate(tx.exchangeRate)} XOF/€
                    </span>
                  </div>
                </div>

                {hasCardFee && (
                  <>
                    <div className="my-4 border-t border-dashed border-[#bbb8ae]" />
                    <div className="space-y-2 font-mono text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#6d6c65]">
                          Frais carte bancaire
                          {cardFeePct > 0 && ` (${fmtPct(cardFeePct)} %)`}
                        </span>
                        <span className="font-semibold tabular-nums">
                          + {fmtEur(tx.cardFeeEur)} €
                        </span>
                      </div>
                      <div className="mt-2 flex justify-between gap-2 border-t border-[#ddd9ce] pt-2.5">
                        <span className="font-bold text-[#171813]">Total payé</span>
                        <span className="text-[13px] font-bold tabular-nums text-[#171813]">
                          {fmtEur(tx.totalAmountEur)} €
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div className="my-4 border-t border-dashed border-[#bbb8ae]" />

                {/* Bénéficiaire + montant reçu (empilé proprement sur mobile étroit) */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1 font-mono text-[11px] leading-[1.6] text-[#6d6c65]">
                    <div className="flex gap-2.5">
                      <span className="w-20 shrink-0">Bénéficiaire</span>
                      <span className="font-semibold text-[#171813]">
                        {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                      </span>
                    </div>
                    <div className="flex gap-2.5">
                      <span className="w-20 shrink-0">Numéro</span>
                      <span className="text-[#171813]">{tx.beneficiary.phone}</span>
                    </div>
                    <div className="flex gap-2.5">
                      <span className="w-20 shrink-0">Opérateur</span>
                      <span className="font-semibold text-[#171813]">
                        {tx.beneficiary.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-dashed border-[#ddd9ce] pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
                    <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                      Reçu
                    </p>
                    <p className="font-mono text-[26px] font-black leading-none tracking-[-0.04em] tabular-nums">
                      {fmtXof(tx.amountXof)}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                      XOF
                    </p>
                  </div>
                </div>

                <div className="my-4 border-t border-dashed border-[#bbb8ae]" />

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#6d6c65]">
                  <span>BENELYO · FR → BJ</span>
                  <span>Carte → Mobile Money</span>
                </div>
              </div>
            </div>

            <div className="mt-4 print:hidden">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="mr-2 h-4 w-4" />
                Imprimer / PDF
              </Button>
            </div>
          </motion.div>

          {/* Colonne droite : Statut & historique */}
          <div className="space-y-4 print:hidden">
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-muted-2" />
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-2">
                  Statut du transfert
                </p>
              </div>
              <p className={`text-[15px] font-semibold ${status.color}`}>
                {status.label}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {status.desc}
              </p>
            </section>

            <section className="rounded-3xl border border-border bg-background p-5 sm:p-6">
              <p className="mb-4 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-2">
                Historique
              </p>
              <div className="space-y-3.5 text-[13px]">
                <div className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                  <div>
                    <p className="font-medium text-foreground">Transaction créée</p>
                    <p className="font-mono text-[11px] text-muted-2">
                      {fmtDateTime(tx.createdAt)}
                    </p>
                  </div>
                </div>

                {tx.fedapayTransactionId && (
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        Paiement par carte initié
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-2">
                        Réf : {tx.fedapayTransactionId.slice(0, 20)}
                      </p>
                    </div>
                  </div>
                )}

                {tx.fedapayPayoutId && (
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        Décaissement Mobile Money
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-2">
                        Réf : {tx.fedapayPayoutId.slice(0, 20)}
                      </p>
                    </div>
                  </div>
                )}

                {tx.status === 'SUCCESS' && (
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                    <div>
                      <p className="font-medium text-foreground">
                        Fonds reçus par le bénéficiaire
                      </p>
                      <p className="font-mono text-[11px] text-muted-2">
                        {fmtDateTime(tx.updatedAt)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-surface-1 p-5">
              <p className="text-[13px] text-muted">
                Un problème avec ce transfert ?{' '}
                <a
                  href="mailto:benelyo.sa@gmail.com"
                  className="font-medium text-accent hover:underline"
                >
                  Contacter le support
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}