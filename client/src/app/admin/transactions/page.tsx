'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Loader2, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';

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

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchTx = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/admin/transactions', { params });
      setTransactions(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchTx, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  return (
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14">
      <div className="mb-8">
        <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
          Transactions
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          Toutes les opérations de la plateforme.
        </p>
      </div>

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