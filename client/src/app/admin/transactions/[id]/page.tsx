'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCcw,
  User as UserIcon,
  Wallet,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type TransactionDetail = {
  id: string;
  reference: string;
  amountEur: string;
  totalAmountEur: string;
  cardFeeEur: string;
  commissionEur: string;
  netAmountEur: string;
  exchangeRate: string;
  amountXof: string;
  grossAmountXof: string;
  status: string;
  refundReason: string | null;
  refundedAt: string | null;
  refundedBy: string | null;
  fedapayTransactionId: string | null;
  fedapayPayoutId: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  beneficiary: {
    firstName: string;
    lastName: string;
    phone: string;
    operator: string;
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

type Feedback = {
  tone: 'success' | 'error';
  message: string;
} | null;

const STATUS_MAP: Record<string, StatusMeta> = {
  INITIATED: {
    label: 'Initiée',
    color: 'text-muted',
    bg: 'bg-surface-2',
    border: 'border-border',
    icon: Clock,
    desc: 'Transaction créée, paiement non encore initié.',
  },
  PENDING_PAYMENT: {
    label: 'En attente paiement',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: Clock,
    desc: 'En attente de confirmation du paiement par le client.',
  },
  PAYMENT_CONFIRMED: {
    label: 'Paiement reçu',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: CheckCircle2,
    desc: 'Paiement validé, décaissement en cours.',
  },
  PROCESSING: {
    label: 'En traitement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: Clock,
    desc: 'Traitement en cours.',
  },
  PAYOUT_INPROGRESS: {
    label: 'Décaissement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
    icon: Clock,
    desc: 'Fonds en route vers le bénéficiaire.',
  },
  SUCCESS: {
    label: 'Livrée',
    color: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/25',
    icon: CheckCircle2,
    desc: 'Le bénéficiaire a reçu les fonds.',
  },
  FAILED: {
    label: 'Échouée',
    color: 'text-danger',
    bg: 'bg-danger/10',
    border: 'border-danger/25',
    icon: XCircle,
    desc: 'Transaction échouée. Remboursement à effectuer.',
  },
  REFUND_IN_PROGRESS: {
    label: 'Remboursement en cours',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: RefreshCcw,
    desc: 'Remboursement déclenché par l’administration.',
  },
  REFUNDED: {
    label: 'Remboursée',
    color: 'text-muted',
    bg: 'bg-surface-2',
    border: 'border-border',
    icon: CheckCircle2,
    desc: 'Montant remboursé au client.',
  },
  UNDER_REVIEW: {
    label: 'En vérification',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: AlertCircle,
    desc: 'Transaction en cours de vérification manuelle.',
  },
};

const REFUNDABLE = [
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PAYOUT_IN_PROGRESS',
  'FAILED',
  'UNDER_REVIEW',
];

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const response = (err as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string' && response.data.message.trim()) {
      return response.data.message;
    }
  }
  return fallback;
};

const fmtEur = (n?: string | number | null) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0,00';
};

const fmtXof = (n?: string | number | null) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

const fmtRate = (n?: string | number | null) => {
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

export default function AdminTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const prefersReducedMotion = useReducedMotion();

  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState<string | null>(null);
  const [confirmingRefunded, setConfirmingRefunded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchTx = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/admin/transactions/${id}`);
      setTx(res.data.data as TransactionDetail);
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      setError(
        status === 404
          ? 'Transaction introuvable.'
          : getErrorMessage(err, 'Erreur lors du chargement de la transaction.')
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTx();
  }, [fetchTx]);

  useEffect(() => {
    if (!showRefundModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        setShowRefundModal(false);
        setRefundReason('');
        setRefundError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRefundModal, saving]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({ tone: 'error', message: 'Impossible de copier la référence.' });
    }
  };

  const handleRefund = async () => {
    const trimmed = refundReason.trim();
    if (trimmed.length < 10) {
      setRefundError('Le motif doit contenir au moins 10 caractères.');
      return;
    }
    setSaving(true);
    setRefundError(null);
    setFeedback(null);
    try {
      await api.post(`/admin/transactions/${id}/refund`, { reason: trimmed });
      setShowRefundModal(false);
      setRefundReason('');
      setFeedback({
        tone: 'success',
        message: 'La transaction est désormais marquée « remboursement en cours ».',
      });
      await fetchTx();
    } catch (err) {
      setRefundError(getErrorMessage(err, 'Erreur lors du déclenchement du remboursement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRefunded = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await api.post(`/admin/transactions/${id}/mark-refunded`);
      setConfirmingRefunded(false);
      setFeedback({
        tone: 'success',
        message: 'La transaction a été marquée comme remboursée.',
      });
      await fetchTx();
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getErrorMessage(err, 'Erreur lors de la confirmation du remboursement.'),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement de la transaction…</p>
      </div>
    );
  }

  if (error || !tx) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 md:px-10 lg:px-12">
        <Link
          href="/admin/transactions"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux transactions
        </Link>
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible d’afficher la transaction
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
  const canRefund = REFUNDABLE.includes(tx.status) && tx.status !== 'REFUND_IN_PROGRESS';

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        <Link
          href="/admin/transactions"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux transactions
        </Link>

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="space-y-6"
        >
          {/* En-tête transaction */}
          <header className="rounded-3xl border border-border bg-background p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => handleCopy('ref', tx.reference)}
                  aria-label="Copier la référence complète"
                  className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface-1 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-2 transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <span className="truncate">Réf #{tx.reference.slice(0, 8)}</span>
                  {copiedKey === 'ref' ? (
                    <Check className="h-3 w-3 shrink-0 text-success" />
                  ) : (
                    <Copy className="h-3 w-3 shrink-0" />
                  )}
                </button>

                <h1 className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-foreground sm:text-[34px]">
                  {fmtXof(tx.amountXof)}{' '}
                  <span className="text-[18px] font-medium text-muted sm:text-[22px]">
                    XOF
                  </span>
                </h1>
                <p className="mt-1 text-[13px] text-muted sm:text-[14px]">
                  {fmtEur(tx.totalAmountEur)} € débités · {fmtEur(tx.amountEur)} € envoyés
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold ${status.bg} ${status.color} ${status.border}`}
                >
                  <StatusIcon className="h-3.5 w-3.5" />
                  {status.label}
                </span>
                <p className="max-w-xs text-[12px] text-muted-2 sm:text-right">
                  {status.desc}
                </p>
              </div>
            </div>
          </header>

          {/* Retour d'action */}
          <AnimatePresence>
            {feedback && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] ${
                  feedback.tone === 'success'
                    ? 'border-success/25 bg-success/5 text-success'
                    : 'border-danger/25 bg-danger/5 text-danger'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {feedback.tone === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="Fermer la notification"
                  className="rounded-lg p-0.5 opacity-70 transition-opacity hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Motif remboursement */}
          {tx.refundReason && (
            <div className="rounded-2xl border border-warning/25 bg-warning/5 p-5">
              <p className="text-[13px] font-semibold text-warning">
                Motif du remboursement
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-foreground">
                {tx.refundReason}
              </p>
              {tx.refundedAt && (
                <p className="mt-2 font-mono text-[11px] text-muted-2">
                  Demandé le {fmtDateTime(tx.refundedAt)}
                  {tx.refundedBy && ` · admin ${tx.refundedBy.slice(0, 8)}`}
                </p>
              )}
            </div>
          )}

          {/* Expéditeur & Bénéficiaire */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <h2 className="text-[15px] font-semibold text-foreground">Expéditeur</h2>
                </div>
                <Link
                  href={`/admin/users/${tx.user.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-surface-1 px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Profil
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <p className="text-[15px] font-semibold text-foreground">
                {tx.user.firstName} {tx.user.lastName}
              </p>
              <p className="mt-1 break-all font-mono text-[12px] text-muted">
                {tx.user.email}
              </p>
              <p className="mt-0.5 font-mono text-[12px] text-muted-2">{tx.user.phone}</p>
            </section>

            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Bénéficiaire
                  </h2>
                </div>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[11px] font-medium uppercase text-muted">
                  {tx.beneficiary.operator}
                </span>
              </div>
              <p className="text-[15px] font-semibold text-foreground">
                {tx.beneficiary.firstName} {tx.beneficiary.lastName}
              </p>
              <p className="mt-1 font-mono text-[12px] text-muted">
                {tx.beneficiary.phone}
              </p>
            </section>
          </div>

          {/* Détail financier + Métadonnées */}
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <h2 className="mb-5 text-[15px] font-semibold text-foreground">
                Détail financier
              </h2>
              <div className="space-y-3 font-mono text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Total débité client</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {fmtEur(tx.totalAmountEur)} €
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">− Frais carte</span>
                  <span className="tabular-nums text-muted">
                    {fmtEur(tx.cardFeeEur)} €
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-muted">Montant envoyé</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {fmtEur(tx.amountEur)} €
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">− Frais de service</span>
                  <span className="tabular-nums text-muted">
                    {fmtEur(tx.commissionEur)} €
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Net converti</span>
                  <span className="tabular-nums text-foreground">
                    {fmtEur(tx.netAmountEur)} €
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Taux appliqué</span>
                  <span className="tabular-nums text-muted">
                    1 € = {fmtRate(tx.exchangeRate)} XOF
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-muted">Montant brut XOF</span>
                  <span className="tabular-nums text-muted">
                    {fmtXof(tx.grossAmountXof)} XOF
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-sans text-[14px] font-semibold text-foreground">
                    Reçu bénéficiaire
                  </span>
                  <span className="text-[18px] font-bold tabular-nums text-accent">
                    {fmtXof(tx.amountXof)} XOF
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <h2 className="mb-5 text-[15px] font-semibold text-foreground">
                Métadonnées
              </h2>
              <dl className="space-y-4 font-mono text-[12px]">
                <div>
                  <dt className="text-muted-2">Créée le</dt>
                  <dd className="mt-0.5 text-foreground">{fmtDateTime(tx.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-2">Dernière mise à jour</dt>
                  <dd className="mt-0.5 text-foreground">{fmtDateTime(tx.updatedAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-2">Référence complète</dt>
                  <dd className="mt-0.5 flex items-start justify-between gap-2">
                    <span className="break-all text-foreground">{tx.reference}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('fullRef', tx.reference)}
                      aria-label="Copier la référence"
                      className="shrink-0 rounded-lg p-1 text-muted-2 hover:bg-surface-1 hover:text-foreground"
                    >
                      {copiedKey === 'fullRef' ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </dd>
                </div>
                {tx.fedapayTransactionId && (
                  <div>
                    <dt className="text-muted-2">Passerelle (payin)</dt>
                    <dd className="mt-0.5 flex items-start justify-between gap-2">
                      <span className="break-all text-foreground">
                        {tx.fedapayTransactionId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('payin', tx.fedapayTransactionId!)}
                        aria-label="Copier l'identifiant payin"
                        className="shrink-0 rounded-lg p-1 text-muted-2 hover:bg-surface-1 hover:text-foreground"
                      >
                        {copiedKey === 'payin' ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </dd>
                  </div>
                )}
                {tx.fedapayPayoutId && (
                  <div>
                    <dt className="text-muted-2">Passerelle (payout)</dt>
                    <dd className="mt-0.5 flex items-start justify-between gap-2">
                      <span className="break-all text-foreground">
                        {tx.fedapayPayoutId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('payout', tx.fedapayPayoutId!)}
                        aria-label="Copier l'identifiant payout"
                        className="shrink-0 rounded-lg p-1 text-muted-2 hover:bg-surface-1 hover:text-foreground"
                      >
                        {copiedKey === 'payout' ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          {/* Actions remboursement */}
          {(canRefund || tx.status === 'REFUND_IN_PROGRESS') && (
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] text-muted">
                  {canRefund
                    ? 'Besoin d’intervenir sur cette transaction ?'
                    : 'Une fois le remboursement exécuté chez le prestataire, confirmez-le ci-dessous.'}
                </p>

                <div className="flex flex-wrap gap-2">
                  {canRefund && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setRefundError(null);
                        setShowRefundModal(true);
                      }}
                      disabled={saving}
                    >
                      <RefreshCcw className="mr-2 h-4 w-4" />
                      Déclencher un remboursement
                    </Button>
                  )}

                  {tx.status === 'REFUND_IN_PROGRESS' && !confirmingRefunded && (
                    <Button
                      onClick={() => setConfirmingRefunded(true)}
                      disabled={saving}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Marquer comme remboursée
                    </Button>
                  )}
                </div>
              </div>

              <AnimatePresence>
                {confirmingRefunded && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="mt-4 rounded-2xl border border-success/25 bg-success/5 p-4"
                  >
                    <p className="text-[13px] font-medium text-foreground">
                      Confirmer que le remboursement effectif a bien été envoyé au client ?
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" onClick={handleMarkRefunded} disabled={saving}>
                        {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                        Confirmer
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmingRefunded(false)}
                        disabled={saving}
                      >
                        Annuler
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </motion.div>

        {/* Modale remboursement */}
        <AnimatePresence>
          {showRefundModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!saving) {
                  setShowRefundModal(false);
                  setRefundReason('');
                  setRefundError(null);
                }
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-[2px]"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="refund-modal-title"
                initial={
                  prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 4 }}
                transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-xl"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3
                    id="refund-modal-title"
                    className="text-[18px] font-semibold text-foreground"
                  >
                    Déclencher un remboursement
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRefundModal(false);
                      setRefundReason('');
                      setRefundError(null);
                    }}
                    disabled={saving}
                    aria-label="Fermer la fenêtre"
                    className="rounded-xl p-1 text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mb-4 text-[13px] leading-relaxed text-muted">
                  Le remboursement effectif doit être exécuté depuis le dashboard de la
                  passerelle de paiement. Cette action passe la transaction en «
                  remboursement en cours ».
                </p>

                <label
                  htmlFor="refund-reason-input"
                  className="mb-1.5 block text-[12px] font-medium text-muted"
                >
                  Motif interne
                </label>
                <textarea
                  id="refund-reason-input"
                  value={refundReason}
                  onChange={(e) => {
                    setRefundReason(e.target.value);
                    if (refundError) setRefundError(null);
                  }}
                  maxLength={500}
                  placeholder="Précisez la raison du remboursement (min. 10 caractères)…"
                  rows={4}
                  className="flex w-full resize-none rounded-xl border border-border bg-background px-4 py-2.5 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-2 focus:border-accent"
                />

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-2">
                  <span>
                    {refundReason.trim().length > 0 && refundReason.trim().length < 10
                      ? 'Minimum 10 caractères requis'
                      : '\u00A0'}
                  </span>
                  <span className="font-mono">{refundReason.length}/500</span>
                </div>

                {refundError && (
                  <p className="mt-2 text-[12px] font-medium text-danger">{refundError}</p>
                )}

                <div className="mt-5 flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setShowRefundModal(false);
                      setRefundReason('');
                      setRefundError(null);
                    }}
                    disabled={saving}
                  >
                    Annuler
                  </Button>
                  <Button
                    onClick={handleRefund}
                    disabled={saving || refundReason.trim().length < 10}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Confirmer'
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}