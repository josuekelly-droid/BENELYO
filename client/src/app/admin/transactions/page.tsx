'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Download,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type Transaction = {
  id: string;
  reference: string;
  amountEur: string;
  amountXof: string;
  totalAmountEur: string;
  status: string;
  createdAt: string;
  user: { email: string; firstName: string; lastName: string };
  beneficiary: { firstName: string; lastName: string; phone: string; operator: string };
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  INITIATED: { label: 'Initiée', className: 'bg-surface-2 text-muted' },
  PENDING_PAYMENT: { label: 'Attente paiement', className: 'bg-warning/10 text-warning' },
  PAYMENT_CONFIRMED: { label: 'Paiement reçu', className: 'bg-accent/10 text-accent' },
  PROCESSING: { label: 'En traitement', className: 'bg-accent/10 text-accent' },
  PAYOUT_IN_PROGRESS: { label: 'Décaissement', className: 'bg-accent/10 text-accent' },
  SUCCESS: { label: 'Livrée', className: 'bg-success/10 text-success' },
  FAILED: { label: 'Échouée', className: 'bg-danger/10 text-danger' },
  REFUND_IN_PROGRESS: { label: 'Remboursement', className: 'bg-warning/10 text-warning' },
  REFUNDED: { label: 'Remboursée', className: 'bg-surface-2 text-muted' },
  UNDER_REVIEW: { label: 'En vérification', className: 'bg-warning/10 text-warning' },
};

const STATUS_OPTIONS = [
  'SUCCESS',
  'PENDING_PAYMENT',
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PAYOUT_IN_PROGRESS',
  'UNDER_REVIEW',
  'FAILED',
  'REFUND_IN_PROGRESS',
  'REFUNDED',
  'INITIATED',
] as const;

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const response = (err as { response?: { data?: { message?: unknown }; status?: number } })
      .response;
    if (response?.status === 404) {
      return 'Routes admin introuvables côté serveur.';
    }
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

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function AdminTransactionsContent() {
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const userIdParam = searchParams.get('userId') || '';

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [exporting, setExporting] = useState(false);

  const fetchTx = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const params: Record<string, string> = {};
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;
        if (userIdParam) params.userId = userIdParam;

        const { data } = await api.get('/admin/transactions', { params });
        setTransactions(Array.isArray(data.data) ? (data.data as Transaction[]) : []);
      } catch (err) {
        setError(getErrorMessage(err, 'Erreur lors du chargement des transactions.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, statusFilter, userIdParam]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTx();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchTx]);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const response = await api.get('/admin/transactions/export.csv', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `benelyo-transactions-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(getErrorMessage(err, "Erreur lors de l'export CSV."));
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = Boolean(search.trim() || statusFilter);

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
                Transactions
              </h1>
              {!loading && !error && (
                <span className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-muted">
                  {transactions.length}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[14px] text-muted">
              Suivi de l’ensemble des transferts France → Bénin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchTx(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              Actualiser
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExport}
              disabled={exporting || transactions.length === 0}
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Export…
                </>
              ) : (
                <>
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Export CSV
                </>
              )}
            </Button>
          </div>
        </header>

        {/* Erreur export CSV */}
        <AnimatePresence>
          {exportError && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[13px] text-danger"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{exportError}</span>
              </div>
              <button
                type="button"
                onClick={() => setExportError(null)}
                aria-label="Fermer l'alerte"
                className="rounded-lg p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bannière filtre utilisateur */}
        {userIdParam && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent/5 px-4 py-3">
            <p className="text-[13px] text-foreground">
              <span className="mr-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                Filtre actif
              </span>
              Utilisateur{' '}
              <Link
                href={`/admin/users/${userIdParam}`}
                className="font-mono font-medium underline decoration-accent/40 underline-offset-2 hover:text-accent"
              >
                {userIdParam.slice(0, 8)}
              </Link>
            </p>
            <Link
              href="/admin/transactions"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent transition-opacity hover:opacity-80"
            >
              <X className="h-3.5 w-3.5" />
              Retirer le filtre
            </Link>
          </div>
        )}

        {/* Barre de filtres */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
            <input
              type="search"
              aria-label="Rechercher une transaction"
              placeholder="Référence, e-mail ou bénéficiaire…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-9 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-2 focus:border-accent"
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

          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-11 rounded-xl border border-border bg-background px-3.5 text-[13px] text-foreground outline-none transition-colors focus:border-accent sm:w-56"
          >
            <option value="">Tous les statuts</option>
            {STATUS_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {STATUS_META[code]?.label ?? code}
              </option>
            ))}
          </select>
        </div>

        {/* Contenu */}
        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-accent" />
            <p className="text-[13px] text-muted">Chargement des transactions…</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <p className="text-[15px] font-semibold text-foreground">
                  Impossible de charger les transactions
                </p>
                <p className="mt-1 text-[13px] text-danger">{error}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchTx()}
                  className="mt-4"
                >
                  Réessayer
                </Button>
              </div>
            </div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-3xl border border-border bg-background px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-foreground">
              Aucune transaction trouvée
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {hasFilters
                ? 'Essayez d’élargir votre recherche ou de retirer les filtres.'
                : 'Les nouvelles opérations apparaîtront ici.'}
            </p>
            {hasFilters && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                }}
                className="mt-4"
              >
                Réinitialiser les filtres
              </Button>
            )}
          </div>
        ) : (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
            className="overflow-hidden rounded-3xl border border-border bg-background"
          >
            {/* En-tête de table (lg+) */}
            <div className="hidden border-b border-border bg-surface-1 px-6 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-2 lg:grid lg:grid-cols-[0.9fr_1.6fr_1fr_1fr_0.9fr]">
              <span>Référence</span>
              <span>Expéditeur → Bénéficiaire</span>
              <span>Montant</span>
              <span>Statut</span>
              <span className="text-right">Date</span>
            </div>

            <div className="divide-y divide-border">
              {transactions.map((tx) => {
                const statusMeta = STATUS_META[tx.status] ?? {
                  label: tx.status,
                  className: 'bg-surface-2 text-muted',
                };
                return (
                  <Link
                    key={tx.id}
                    href={`/admin/transactions/${tx.id}`}
                    className="group grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6 lg:grid-cols-[0.9fr_1.6fr_1fr_1fr_0.9fr] lg:items-center"
                  >
                    {/* Référence + statut mobile */}
                    <div className="flex items-center justify-between gap-2 lg:block">
                      <p className="font-mono text-[13px] font-medium text-foreground">
                        #{tx.reference.slice(0, 8)}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold lg:hidden ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Acteurs */}
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {tx.user.firstName} {tx.user.lastName}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-muted-2">
                        → {tx.beneficiary.firstName} {tx.beneficiary.lastName} (
                        {tx.beneficiary.operator})
                      </p>
                    </div>

                    {/* Montants + date mobile */}
                    <div className="flex items-baseline justify-between gap-2 lg:block">
                      <div>
                        <p className="font-mono text-[13px] font-semibold tabular-nums text-foreground">
                          {fmtEur(tx.totalAmountEur)} €
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-muted-2">
                          {fmtXof(tx.amountXof)} XOF
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-muted-2 lg:hidden">
                        {fmtDate(tx.createdAt)}
                      </span>
                    </div>

                    {/* Statut desktop */}
                    <div className="hidden lg:block">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Date + flèche desktop */}
                    <div className="hidden items-center justify-end gap-2 lg:flex">
                      <span className="font-mono text-[12px] text-muted-2">
                        {fmtDate(tx.createdAt)}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-2 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </MotionConfig>
  );
}

export default function AdminTransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[420px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-accent" />
        </div>
      }
    >
      <AdminTransactionsContent />
    </Suspense>
  );
}