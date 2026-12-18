'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Loader2, ArrowRight, Download, AlertCircle, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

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

const STATUS_COLORS: Record<string, string> = {
  INITIATED: 'text-muted bg-surface-2',
  PENDING_PAYMENT: 'text-warning bg-warning/10',
  PAYMENT_CONFIRMED: 'text-accent bg-accent/10',
  PROCESSING: 'text-accent bg-accent/10',
  PAYOUT_IN_PROGRESS: 'text-accent bg-accent/10',
  SUCCESS: 'text-success bg-success/10',
  FAILED: 'text-danger bg-danger/10',
  REFUND_IN_PROGRESS: 'text-warning bg-warning/10',
  REFUNDED: 'text-muted bg-surface-2',
  UNDER_REVIEW: 'text-warning bg-warning/10',
};

const fmtEur = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00';
};
const fmtXof = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

// ✅ Composant interne (nécessite Suspense pour useSearchParams en Next 15+)
function AdminTransactionsContent() {
  const searchParams = useSearchParams();
  const userIdParam = searchParams.get('userId') || '';

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [exporting, setExporting] = useState(false);

  const fetchTx = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (userIdParam) params.userId = userIdParam;

      const { data } = await api.get('/admin/transactions', { params });
      setTransactions(data.data);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.status === 404
          ? 'Routes admin introuvables côté serveur.'
          : err.response?.data?.message || 'Erreur de chargement'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchTx, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, userIdParam]);

  const handleExport = async () => {
    setExporting(true);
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
      console.error('[EXPORT CSV]', err);
      alert('Erreur lors de l\'export CSV');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            Transactions
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Toutes les opérations de la plateforme.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleExport}
          disabled={exporting || transactions.length === 0}
          className="rounded-lg"
        >
          {exporting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              Export…
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Export CSV
            </>
          )}
        </Button>
      </div>

      {/* Bannière filtre utilisateur (si ?userId= dans l'URL) */}
      {userIdParam && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
          <p className="text-[13px] text-foreground">
            <span className="font-mono text-[11px] uppercase tracking-wider text-accent mr-2">Filtre actif</span>
            Transactions de l&apos;utilisateur <span className="font-mono">{userIdParam.slice(0, 8)}</span>
          </p>
          <Link
            href="/admin/transactions"
            className="inline-flex items-center gap-1.5 text-[12px] text-accent hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Retirer le filtre
          </Link>
        </div>
      )}

      {/* Filtres */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-2" />
          <input
            type="text"
            placeholder="Rechercher (référence, email, bénéficiaire)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-4 text-[13px] outline-none focus:border-accent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-[13px] outline-none focus:border-accent"
        >
          <option value="">Tous les statuts</option>
          <option value="SUCCESS">Succès</option>
          <option value="PENDING_PAYMENT">En attente paiement</option>
          <option value="PAYMENT_CONFIRMED">Paiement confirmé</option>
          <option value="PAYOUT_IN_PROGRESS">Décaissement</option>
          <option value="FAILED">Échoué</option>
          <option value="REFUND_IN_PROGRESS">Remboursement en cours</option>
          <option value="REFUNDED">Remboursé</option>
        </select>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-medium text-danger">
                Impossible de charger les transactions
              </p>
              <p className="mt-1 text-[13px] text-muted">{error}</p>
            </div>
          </div>
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-1 p-12 text-center">
          <p className="text-[14px] text-muted">Aucune transaction trouvée.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-background">
          <div className="hidden border-b border-border bg-surface-1 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-2 md:grid md:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
            <span>Référence</span>
            <span>Utilisateur → Bénéficiaire</span>
            <span>Montant</span>
            <span>Statut</span>
            <span className="text-right">Date</span>
          </div>
          <div className="divide-y divide-border">
            {transactions.map((tx) => (
              <Link
                key={tx.id}
                href={`/admin/transactions/${tx.id}`}
                className="grid grid-cols-1 gap-2 px-5 py-4 hover:bg-surface-1 transition-colors md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-center"
              >
                <p className="font-mono text-[12px] text-foreground truncate">
                  {tx.reference.slice(0, 8)}
                </p>
                <div className="min-w-0">
                  <p className="text-[12px] truncate text-foreground">
                    {tx.user.firstName} {tx.user.lastName}
                  </p>
                  <p className="text-[10px] text-muted-2 truncate">
                    → {tx.beneficiary.firstName} {tx.beneficiary.lastName} ({tx.beneficiary.operator})
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[13px] font-semibold tabular-nums text-foreground">
                    {fmtEur(tx.totalAmountEur)} €
                  </p>
                  <p className="font-mono text-[10px] text-muted-2 tabular-nums">
                    {fmtXof(tx.amountXof)} XOF
                  </p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider self-start ${
                    STATUS_COLORS[tx.status] ?? STATUS_COLORS.INITIATED
                  }`}
                >
                  {tx.status}
                </span>
                <div className="flex items-center gap-2 text-right">
                  <span className="font-mono text-[11px] text-muted-2">
                    {new Date(tx.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                  <ArrowRight className="hidden h-4 w-4 text-muted-2 md:block" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ✅ Wrapper Suspense (obligatoire pour useSearchParams en Next 15+)
export default function AdminTransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      }
    >
      <AdminTransactionsContent />
    </Suspense>
  );
}