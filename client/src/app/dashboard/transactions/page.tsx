'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  X,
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
  createdAt: string;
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
  icon: LucideIcon;
};

const STATUS_MAP: Record<Status, StatusMeta> = {
  INITIATED: { label: 'Initié', color: 'text-muted', bg: 'bg-surface-2', icon: Clock },
  PENDING_PAYMENT: {
    label: 'En attente paiement',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: Clock,
  },
  PAYMENT_CONFIRMED: {
    label: 'Paiement reçu',
    color: 'text-accent',
    bg: 'bg-accent/10',
    icon: CheckCircle2,
  },
  PROCESSING: { label: 'En cours', color: 'text-accent', bg: 'bg-accent/10', icon: Clock },
  PAYOUT_IN_PROGRESS: {
    label: 'Décaissement',
    color: 'text-accent',
    bg: 'bg-accent/10',
    icon: Clock,
  },
  SUCCESS: { label: 'Livré', color: 'text-success', bg: 'bg-success/10', icon: CheckCircle2 },
  FAILED: { label: 'Échoué', color: 'text-danger', bg: 'bg-danger/10', icon: AlertCircle },
  REFUND_IN_PROGRESS: {
    label: 'Remboursement',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: Clock,
  },
  REFUNDED: {
    label: 'Remboursé',
    color: 'text-muted',
    bg: 'bg-surface-2',
    icon: CheckCircle2,
  },
  UNDER_REVIEW: {
    label: 'Vérification',
    color: 'text-warning',
    bg: 'bg-warning/10',
    icon: AlertCircle,
  },
};

const FILTERS = [
  { key: 'all', label: 'Toutes' },
  { key: 'SUCCESS', label: 'Livrées' },
  { key: 'PENDING_PAYMENT', label: 'En attente' },
  { key: 'FAILED', label: 'Échouées' },
] as const;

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

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export default function TransactionsPage() {
  const prefersReducedMotion = useReducedMotion();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const fetchTransactions = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await api.get('/transactions');
      setTransactions(Array.isArray(res.data.data) ? (res.data.data as Transaction[]) : []);
    } catch {
      setError('Impossible de charger votre historique de transactions.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const filtered = useMemo(() => {
    let result = transactions;
    if (filter !== 'all') {
      result = result.filter((t) => t.status === filter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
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

  const hasActiveFilters = filter !== 'all' || Boolean(search.trim());

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement de l’historique…</p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
                Historique
              </h1>
              {!error && (
                <span className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-muted">
                  {filtered.length}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[14px] text-muted">
              Retrouvez et suivez l’ensemble de vos transferts.
            </p>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => fetchTransactions(true)}
            disabled={refreshing}
            className="self-start sm:self-auto"
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Actualiser
          </Button>
        </header>

        {/* Erreur */}
        {error ? (
          <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Erreur de chargement
                </h2>
                <p className="mt-1 text-[13px] text-danger">{error}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchTransactions()}
                  className="mt-4"
                >
                  Réessayer
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filtres + recherche */}
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => {
                  const active = filter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(f.key)}
                      className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                        active
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-border bg-background text-muted hover:border-border-strong hover:text-foreground'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative md:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
                <input
                  type="search"
                  aria-label="Rechercher une transaction"
                  placeholder="Référence, bénéficiaire…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-9 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-2 focus:border-accent"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Effacer la recherche"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-2 hover:bg-surface-1 hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Liste */}
            {filtered.length === 0 ? (
              <div className="rounded-3xl border border-border bg-background px-6 py-14 text-center">
                <p className="text-[15px] font-semibold text-foreground">
                  {transactions.length === 0
                    ? 'Aucune transaction pour le moment'
                    : 'Aucun résultat pour ce filtre'}
                </p>
                <p className="mt-1 text-[13px] text-muted">
                  {transactions.length === 0
                    ? 'Vos prochains transferts apparaîtront ici.'
                    : 'Essayez de modifier votre recherche ou de réinitialiser les filtres.'}
                </p>
                {hasActiveFilters && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFilter('all');
                      setSearch('');
                    }}
                    className="mt-4"
                  >
                    Réinitialiser les filtres
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-hidden rounded-3xl border border-border bg-background">
                {/* En-tête desktop */}
                <div className="hidden border-b border-border bg-surface-1 px-6 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-2 md:grid md:grid-cols-[1.5fr_1fr_1fr_1fr] md:gap-4">
                  <span>Bénéficiaire</span>
                  <span>Payé</span>
                  <span>Reçu</span>
                  <span className="text-right">Statut</span>
                </div>

                <div className="divide-y divide-border">
                  {filtered.map((tx, i) => {
                    const status = STATUS_MAP[tx.status] ?? STATUS_MAP.INITIATED;
                    const StatusIcon = status.icon;
                    const hasCardFee = Number(tx.cardFeeEur) > 0;

                    return (
                      <motion.div
                        key={tx.id}
                        initial={
                          prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.28,
                          delay: Math.min(i * 0.03, 0.2),
                          ease: EASE_EDITORIAL,
                        }}
                      >
                        <Link
                          href={`/dashboard/transactions/${tx.id}`}
                          className="group grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:items-center md:gap-4"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-foreground">
                              {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                            </p>
                            <p className="mt-0.5 font-mono text-[12px] text-muted-2">
                              #{tx.reference.slice(0, 8)} · {fmtDate(tx.createdAt)}
                            </p>
                          </div>

                          <div>
                            <p className="font-mono text-[14px] font-semibold tabular-nums text-foreground">
                              {fmtEur(hasCardFee ? tx.totalAmountEur : tx.amountEur)} €
                            </p>
                            {hasCardFee && (
                              <p className="mt-0.5 hidden font-mono text-[11px] text-muted-2 md:block">
                                dont {fmtEur(tx.amountEur)} € envoyés
                              </p>
                            )}
                            <p className="mt-0.5 font-mono text-[12px] text-muted-2 md:hidden">
                              → {fmtXof(tx.amountXof)} XOF
                            </p>
                          </div>

                          <div className="hidden md:block">
                            <p className="font-mono text-[13px] font-medium tabular-nums text-muted">
                              {fmtXof(tx.amountXof)} XOF
                            </p>
                          </div>

                          <div className="flex items-center justify-between md:justify-end md:gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.bg} ${status.color}`}
                            >
                              <StatusIcon className="h-3 w-3 shrink-0" />
                              {status.label}
                            </span>
                            <ArrowRight className="hidden h-4 w-4 text-muted-2 transition-transform group-hover:translate-x-0.5 group-hover:text-accent md:block" />
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </MotionConfig>
  );
}