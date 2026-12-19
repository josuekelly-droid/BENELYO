'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

type Transaction = {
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

const STATUS_MAP: Record<
  string,
  { label: string; color: string; bg: string; icon: any; desc: string }
> = {
  INITIATED: {
    label: 'Initiée',
    color: 'text-muted',
    bg: 'bg-surface-2',
    icon: Clock,
    desc: 'Transaction créée, paiement non encore initié.',
  },
  PENDING_PAYMENT: {
    label: 'En attente paiement',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: Clock,
    desc: 'En attente de confirmation du paiement par le client.',
  },
  PAYMENT_CONFIRMED: {
    label: 'Paiement reçu',
    color: 'text-accent',
    bg: 'bg-accent/10',
    icon: CheckCircle2,
    desc: 'Paiement validé, décaissement en cours.',
  },
  PROCESSING: {
    label: 'En traitement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    icon: Clock,
    desc: 'Traitement en cours.',
  },
  PAYOUT_IN_PROGRESS: {
    label: 'Décaissement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    icon: Clock,
    desc: 'Fonds en route vers le bénéficiaire.',
  },
  SUCCESS: {
    label: 'Livrée',
    color: 'text-success',
    bg: 'bg-success/10',
    icon: CheckCircle2,
    desc: 'Le bénéficiaire a reçu les fonds.',
  },
  FAILED: {
    label: 'Échouée',
    color: 'text-danger',
    bg: 'bg-danger/10',
    icon: XCircle,
    desc: 'Transaction échouée. Remboursement à effectuer.',
  },
  REFUND_IN_PROGRESS: {
    label: 'Remboursement en cours',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: RefreshCcw,
    desc: 'Remboursement déclenché par admin.',
  },
  REFUNDED: {
    label: 'Remboursée',
    color: 'text-muted',
    bg: 'bg-surface-2',
    icon: CheckCircle2,
    desc: 'Montant remboursé au client.',
  },
  UNDER_REVIEW: {
    label: 'En vérification',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: AlertCircle,
    desc: 'Transaction en cours de vérification.',
  },
};

const REFUNDABLE = [
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PAYOUT_IN_PROGRESS',
  'FAILED',
  'UNDER_REVIEW',
];

const fmtEur = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : '0,00';
};
const fmtXof = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

export default function AdminTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [tx, setTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTx = () => {
    setLoading(true);
    api
      .get(`/admin/transactions/${id}`)
      .then((res) => {
        setTx(res.data.data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err.response?.status === 404
            ? 'Transaction introuvable'
            : err.response?.data?.message || 'Erreur de chargement'
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTx();
  }, [id]);

  const handleRefund = async () => {
    if (refundReason.length < 10) {
      alert('Motif trop court (min. 10 caractères)');
      return;
    }
    setSaving(true);
    try {
      await api.post(`/admin/transactions/${id}/refund`, {
        reason: refundReason,
      });
      setShowRefundModal(false);
      setRefundReason('');
      fetchTx();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRefunded = async () => {
    if (!confirm('Confirmer que le remboursement a bien été effectué ?')) return;
    setSaving(true);
    try {
      await api.post(`/admin/transactions/${id}/mark-refunded`);
      fetchTx();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error || !tx) {
    return (
      <div className="px-6 py-10 md:px-10 lg:px-14 max-w-5xl mx-auto">
        <Link
          href="/admin/transactions"
          className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Retour aux transactions
        </Link>
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-danger">
          <AlertCircle className="h-5 w-5 mb-2" />
          <p className="text-[14px]">{error || 'Erreur'}</p>
        </div>
      </div>
    );
  }

  const status = STATUS_MAP[tx.status] ?? STATUS_MAP.INITIATED;
  const StatusIcon = status.icon;
  const canRefund =
    REFUNDABLE.includes(tx.status) && tx.status !== 'REFUND_IN_PROGRESS';

  return (
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14 max-w-5xl mx-auto">
      <Link
        href="/admin/transactions"
        className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux transactions
      </Link>

      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2 mb-1">
            Référence #{tx.reference.slice(0, 8)}
          </p>
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            {fmtXof(tx.amountXof)}{' '}
            <span className="text-[20px] text-muted">XOF</span>
          </h1>
          <p className="text-[13px] text-muted mt-1">
            {fmtEur(tx.totalAmountEur)} € débités · {fmtEur(tx.amountEur)} €
            envoyés
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${status.bg} ${status.color} px-4 py-2 text-[13px] font-medium self-start`}
        >
          <StatusIcon className="h-4 w-4" />
          {status.label}
        </span>
      </div>

      {/* Bandeau refund si applicable */}
      {tx.refundReason && (
        <div className="mb-6 rounded-xl border border-warning/30 bg-warning/5 p-4">
          <p className="text-[13px] font-medium text-warning">
            Motif du remboursement
          </p>
          <p className="mt-1 text-[13px] text-muted">{tx.refundReason}</p>
          {tx.refundedAt && (
            <p className="mt-2 text-[11px] font-mono text-muted-2">
              Demandé le {new Date(tx.refundedAt).toLocaleString('fr-FR')}
              {tx.refundedBy && ` par admin ${tx.refundedBy.slice(0, 8)}`}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* Utilisateur */}
        <div className="rounded-2xl border border-border bg-background p-6">
          <div className="mb-4 flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-muted-2" />
            <h2 className="text-[15px] font-semibold">Expéditeur</h2>
          </div>
          <Link
            href={`/admin/users/${tx.user.id}`}
            className="block rounded-lg p-3 -m-3 hover:bg-surface-1 transition-colors"
          >
            <p className="text-[14px] font-medium">
              {tx.user.firstName} {tx.user.lastName}
            </p>
            <p className="text-[12px] text-muted-2 font-mono mt-0.5">
              {tx.user.email}
            </p>
            <p className="text-[12px] text-muted-2 font-mono">{tx.user.phone}</p>
          </Link>
        </div>

        {/* Bénéficiaire */}
        <div className="rounded-2xl border border-border bg-background p-6">
          <div className="mb-4 flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-2" />
            <h2 className="text-[15px] font-semibold">Bénéficiaire</h2>
          </div>
          <p className="text-[14px] font-medium">
            {tx.beneficiary.firstName} {tx.beneficiary.lastName}
          </p>
          <p className="text-[12px] text-muted-2 font-mono mt-0.5">
            {tx.beneficiary.phone}
          </p>
          <p className="text-[12px] text-muted-2 font-mono mt-1 uppercase">
            {tx.beneficiary.operator}
          </p>
        </div>
      </div>

      {/* Détail financier */}
      <div className="mt-6 rounded-2xl border border-border bg-background p-6">
        <h2 className="mb-5 text-[15px] font-semibold">Détail financier</h2>
        <div className="space-y-2.5 font-mono text-[12px]">
          <div className="flex justify-between">
            <span className="text-muted">Total débité client</span>
            <span className="font-semibold tabular-nums">
              {fmtEur(tx.totalAmountEur)} €
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">− Frais carte</span>
            <span className="tabular-nums text-muted">
              {fmtEur(tx.cardFeeEur)} €
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-2.5">
            <span className="text-muted">Montant envoyé</span>
            <span className="font-semibold tabular-nums">
              {fmtEur(tx.amountEur)} €
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">− Frais service BENELYO</span>
            <span className="tabular-nums text-muted">
              {fmtEur(tx.commissionEur)} €
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Net converti</span>
            <span className="tabular-nums">{fmtEur(tx.netAmountEur)} €</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Taux appliqué</span>
            <span className="tabular-nums text-muted">
              {fmtXof(tx.exchangeRate)} XOF/€
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-2.5">
            <span className="text-muted">Montant brut XOF</span>
            <span className="tabular-nums text-muted">
              {fmtXof(tx.grossAmountXof)} XOF
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-foreground font-medium">
              Reçu bénéficiaire
            </span>
            <span className="font-bold tabular-nums text-accent">
              {fmtXof(tx.amountXof)} XOF
            </span>
          </div>
        </div>
      </div>

      {/* Métadonnées */}
      <div className="mt-6 rounded-2xl border border-border bg-background p-6">
        <h2 className="mb-5 text-[15px] font-semibold">Métadonnées</h2>
        <dl className="grid gap-3 text-[12px] font-mono md:grid-cols-2">
          <div>
            <dt className="text-muted-2">Créée le</dt>
            <dd className="text-foreground mt-0.5">
              {new Date(tx.createdAt).toLocaleString('fr-FR')}
            </dd>
          </div>
          <div>
            <dt className="text-muted-2">Mise à jour</dt>
            <dd className="text-foreground mt-0.5">
              {new Date(tx.updatedAt).toLocaleString('fr-FR')}
            </dd>
          </div>
          {tx.fedapayTransactionId && (
            <div className="md:col-span-2">
              <dt className="text-muted-2">Ref passerelle (payin)</dt>
              <dd className="text-foreground mt-0.5 break-all">
                {tx.fedapayTransactionId}
              </dd>
            </div>
          )}
          {tx.fedapayPayoutId && (
            <div className="md:col-span-2">
              <dt className="text-muted-2">Ref passerelle (payout)</dt>
              <dd className="text-foreground mt-0.5 break-all">
                {tx.fedapayPayoutId}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        {canRefund && (
          <Button
            variant="secondary"
            onClick={() => setShowRefundModal(true)}
            disabled={saving}
            className="rounded-xl"
          >
            <RefreshCcw className="h-4 w-4 mr-2" />
            Déclencher un remboursement
          </Button>
        )}
        {tx.status === 'REFUND_IN_PROGRESS' && (
          <Button
            onClick={handleMarkRefunded}
            disabled={saving}
            className="rounded-xl"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Marquer comme remboursée
          </Button>
        )}
      </div>

      {/* Modal refund */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[18px] font-semibold">
                Déclencher un remboursement
              </h3>
              <button
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundReason('');
                }}
                className="text-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[13px] text-muted mb-4 leading-relaxed">
              Le remboursement effectif doit être fait manuellement depuis le
              dashboard de la passerelle de paiement. Cette action marque la
              transaction comme « remboursement en cours ».
            </p>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Motif du remboursement (visible en interne, min. 10 caractères)..."
              rows={4}
              className="flex w-full rounded-xl border border-border bg-background px-4 py-2.5 text-[13px] outline-none focus:border-accent resize-none"
            />
            <p className="mt-1.5 text-[11px] text-muted-2">
              {refundReason.length}/500 caractères
              {refundReason.length > 0 && refundReason.length < 10 && (
                <span className="text-danger ml-2">
                  (minimum 10 caractères requis)
                </span>
              )}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundReason('');
                }}
                disabled={saving}
              >
                Annuler
              </Button>
              <Button
                onClick={handleRefund}
                disabled={saving || refundReason.length < 10}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Confirmer'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}