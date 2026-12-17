'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

const EASE = [0.22, 1, 0.36, 1] as const;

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
  // ✅ nouveaux champs (gross-up frais carte)
  cardFeeRate: string;
  cardFeeEur: string;
  totalAmountEur: string;
  grossAmountXof: string;
  status: Status;
  createdAt: string;
  beneficiary: {
    firstName: string;
    lastName: string;
    phone: string;
    operator: 'MTN' | 'MOOV';
  };
};

const STATUS_MAP: Record<Status, { label: string; color: string; bg: string; icon: any }> = {
  INITIATED: { label: 'Initié', color: 'text-muted', bg: 'bg-surface-2', icon: Clock },
  PENDING_PAYMENT: { label: 'En attente paiement', color: 'text-warning', bg: 'bg-warning/10', icon: Clock },
  PAYMENT_CONFIRMED: { label: 'Paiement reçu', color: 'text-accent', bg: 'bg-accent/10', icon: CheckCircle2 },
  PROCESSING: { label: 'En cours', color: 'text-accent', bg: 'bg-accent/10', icon: Clock },
  PAYOUT_IN_PROGRESS: { label: 'Décaissement', color: 'text-accent', bg: 'bg-accent/10', icon: Clock },
  SUCCESS: { label: 'Livré', color: 'text-success', bg: 'bg-success/10', icon: CheckCircle2 },
  FAILED: { label: 'Échoué', color: 'text-danger', bg: 'bg-danger/10', icon: AlertCircle },
  REFUND_IN_PROGRESS: { label: 'Remboursement', color: 'text-warning', bg: 'bg-warning/10', icon: Clock },
  REFUNDED: { label: 'Remboursé', color: 'text-muted', bg: 'bg-surface-2', icon: CheckCircle2 },
  UNDER_REVIEW: { label: 'Vérification', color: 'text-warning', bg: 'bg-warning/10', icon: AlertCircle },
};

const FILTERS = [
  { key: 'all', label: 'Toutes' },
  { key: 'SUCCESS', label: 'Livrées' },
  { key: 'PENDING_PAYMENT', label: 'En attente' },
  { key: 'FAILED', label: 'Échouées' },
] as const;

export default function TransactionsPage() {
  const prefersReducedMotion = useReducedMotion();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/transactions')
      .then((res) => setTransactions(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let result = transactions;
    if (filter !== 'all') {
      result = result.filter((t) => t.status === filter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.reference.toLowerCase().includes(q) ||
          t.beneficiary.firstName.toLowerCase().includes(q) ||
          t.beneficiary.lastName.toLowerCase().includes(q) ||
          t.beneficiary.phone.includes(q)
      );
    }
    return result;
  }, [transactions, filter, search]);

  const fmt = (n: string) =>
    Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-16">
        <div className="mb-8">
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            Historique
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Retrouvez toutes vos transactions.
          </p>
        </div>

        {/* Filtres + recherche */}
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  filter === f.key
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-border bg-background text-muted hover:border-border-strong'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-2" />
            <input
              type="text"
              placeholder="Rechercher (référence, bénéficiaire)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-4 text-[13px] outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Liste */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface-1 p-12 text-center">
            <p className="text-[14px] text-muted">
              {transactions.length === 0
                ? 'Aucune transaction pour le moment.'
                : 'Aucun résultat pour ce filtre.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-background">
            {/* Header desktop */}
            <div className="hidden border-b border-border bg-surface-1 px-5 py-3 text-[11px] font-mono uppercase tracking-[0.1em] text-muted-2 md:grid md:grid-cols-[1.5fr_1fr_1fr_auto] md:gap-4">
              <span>Bénéficiaire</span>
              <span>Payé</span>
              <span>Reçu</span>
              <span className="text-right">Statut</span>
            </div>

            <div className="divide-y divide-border">
              {filtered.map((tx, i) => {
                const status = STATUS_MAP[tx.status];
                const StatusIcon = status.icon;
                const hasCardFee = Number(tx.cardFeeEur) > 0;

                return (
                  <motion.div
                    key={tx.id}
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.03, ease: EASE }}
                  >
                    <Link
                      href={`/dashboard/transactions/${tx.id}`}
                      className="grid grid-cols-1 gap-2 px-5 py-4 hover:bg-surface-1 transition-colors md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-center md:gap-4"
                    >
                      <div>
                        <p className="text-[14px] font-medium text-foreground">
                          {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                        </p>
                        <p className="text-[12px] text-muted-2 font-mono">
                          {tx.reference.slice(0, 8)} ·{' '}
                          {new Date(tx.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>

                      {/* ✅ Colonne "Payé" — total débité (frais inclus) */}
                      <div className="md:text-left">
                        <p className="font-mono text-[14px] font-semibold tabular-nums text-foreground">
                          {fmt(hasCardFee ? tx.totalAmountEur : tx.amountEur)} €
                        </p>
                        {hasCardFee && (
                          <p className="hidden md:block text-[10px] text-muted-2 font-mono mt-0.5">
                            dont {fmt(tx.amountEur)} € envoyés
                          </p>
                        )}
                        <p className="text-[11px] text-muted-2 md:hidden mt-0.5">
                          → {fmt(tx.amountXof)} XOF
                        </p>
                      </div>

                      <div className="hidden md:block">
                        <p className="font-mono text-[13px] tabular-nums text-muted">
                          {fmt(tx.amountXof)} XOF
                        </p>
                      </div>

                      <div className="flex items-center justify-between md:justify-end md:gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full ${status.bg} ${status.color} px-2.5 py-1 text-[11px] font-medium`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </span>
                        <ArrowRight className="hidden h-4 w-4 text-muted-2 md:block" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}