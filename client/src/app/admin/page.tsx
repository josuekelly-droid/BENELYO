'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  ArrowLeftRight,
  TrendingUp,
  AlertCircle,
  ShieldCheck,
  Loader2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AdminCharts } from '@/components/admin/AdminCharts';

type Stats = {
  users: { total: number; byKyc: Record<string, number>; pendingKyc: number };
  transactions: { total: number; success: number; failed: number; pending: number; byStatus: Record<string, number> };
  revenue: { volumeEur: string; volumeXof: string; grossAmountXof: string; commissionEur: string; cardFeeEur: string };
  recentTransactions: any[];
  recentUsers: any[];
};

const fmtEur = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0,00';
};
const fmtXof = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((res) => setStats(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const cards = [
    {
      label: 'Utilisateurs',
      value: stats.users.total.toString(),
      sub: `${stats.users.pendingKyc} KYC en attente`,
      icon: Users,
      href: '/admin/users',
    },
    {
      label: 'Transactions',
      value: stats.transactions.total.toString(),
      sub: `${stats.transactions.success} réussies · ${stats.transactions.failed} échouées`,
      icon: ArrowLeftRight,
      href: '/admin/transactions',
    },
    {
      label: 'Volume envoyé (30j+)',
      value: `${fmtEur(stats.revenue.volumeEur)} €`,
      sub: `${fmtXof(stats.revenue.volumeXof)} XOF reçus`,
      icon: TrendingUp,
    },
    {
      label: 'Commissions perçues',
      value: `${fmtEur(stats.revenue.commissionEur)} €`,
      sub: `+ ${fmtEur(stats.revenue.cardFeeEur)} € frais carte`,
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14">
      <div className="mb-10">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          Administration
        </p>
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] md:text-[36px]">
          Vue globale de la plateforme.
        </h1>
        <p className="mt-2 text-[14px] text-muted">
          Statistiques temps réel de toutes les opérations.
        </p>
      </div>

      {/* Alertes */}
      {(stats.transactions.failed > 0 || stats.users.pendingKyc > 0) && (
        <div className="mb-8 grid gap-3 md:grid-cols-2">
          {stats.transactions.failed > 0 && (
            <Link
              href="/admin/transactions?status=FAILED"
              className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 hover:bg-danger/10 transition-colors"
            >
              <AlertCircle className="h-5 w-5 text-danger shrink-0" />
              <div className="flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  {stats.transactions.failed} transaction{stats.transactions.failed > 1 ? 's' : ''} échouée{stats.transactions.failed > 1 ? 's' : ''}
                </p>
                <p className="text-[12px] text-muted">Cliquez pour vérifier</p>
              </div>
              <ArrowRight className="h-4 w-4 text-danger" />
            </Link>
          )}
          {stats.users.pendingKyc > 0 && (
            <Link
              href="/admin/kyc"
              className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 hover:bg-warning/10 transition-colors"
            >
              <Clock className="h-5 w-5 text-warning shrink-0" />
              <div className="flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  {stats.users.pendingKyc} KYC en attente
                </p>
                <p className="text-[12px] text-muted">À valider</p>
              </div>
              <ArrowRight className="h-4 w-4 text-warning" />
            </Link>
          )}
        </div>
      )}

      <AdminCharts />

      {/* Cards stats */}
      <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const content = (
            <div className="rounded-2xl border border-border bg-surface-1 p-6 transition-colors hover:border-border-strong h-full">
              <div className="mb-4 flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-2" />
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  {card.label}
                </p>
              </div>
              <p className="font-mono text-[28px] font-bold tabular-nums tracking-tight">
                {card.value}
              </p>
              <p className="mt-1.5 text-[12px] text-muted-2">{card.sub}</p>
            </div>
          );
          return card.href ? (
            <Link key={card.label} href={card.href}>{content}</Link>
          ) : (
            <div key={card.label}>{content}</div>
          );
        })}
      </div>

      {/* Grid transactions + users récents */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Transactions récentes */}
        <div className="rounded-2xl border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border p-5">
            <h2 className="text-[16px] font-semibold">Transactions récentes</h2>
            <Link href="/admin/transactions" className="text-[13px] text-accent hover:underline">
              Tout voir →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {stats.recentTransactions.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-muted">Aucune transaction</div>
            ) : (
              stats.recentTransactions.map((tx) => (
                <Link
                  key={tx.id}
                  href={`/admin/transactions/${tx.id}`}
                  className="flex items-center justify-between p-4 hover:bg-surface-1 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate">
                      {tx.user.firstName} {tx.user.lastName}
                    </p>
                    <p className="text-[11px] text-muted-2 font-mono truncate">
                      {tx.reference.slice(0, 8)} → {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                    </p>
                  </div>
                  <div className="text-right ml-4 shrink-0">
                    <p className="font-mono text-[13px] font-bold tabular-nums">
                      {fmtXof(tx.amountXof)} XOF
                    </p>
                    <p className="text-[10px] font-mono text-muted-2">{tx.status}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Users récents */}
        <div className="rounded-2xl border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border p-5">
            <h2 className="text-[16px] font-semibold">Nouveaux utilisateurs</h2>
            <Link href="/admin/users" className="text-[13px] text-accent hover:underline">
              Tout voir →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {stats.recentUsers.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-muted">Aucun utilisateur</div>
            ) : (
              stats.recentUsers.map((u) => (
                <Link
                  key={u.id}
                  href={`/admin/users/${u.id}`}
                  className="flex items-center justify-between p-4 hover:bg-surface-1 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate">
                      {u.firstName} {u.lastName}
                    </p>
                    <p className="text-[11px] text-muted-2 truncate">{u.email}</p>
                  </div>
                  <div className="text-right ml-4 shrink-0">
                    <p className="text-[11px] font-mono text-muted-2">
                      {new Date(u.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                    <p className="text-[10px] font-mono text-accent">{u.kycStatus}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}