'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { AdminCharts } from '@/components/admin/AdminCharts';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type RecentTransaction = {
  id: string;
  reference: string;
  amountEur?: string;
  amountXof: string;
  status: string;
  createdAt?: string;
  user: { firstName: string; lastName: string };
  beneficiary: { firstName: string; lastName: string };
};

type RecentUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  kycStatus: string;
  createdAt: string;
};

type Stats = {
  users: { total: number; byKyc: Record<string, number>; pendingKyc: number };
  transactions: {
    total: number;
    success: number;
    failed: number;
    pending: number;
    byStatus: Record<string, number>;
  };
  revenue: {
    volumeEur: string;
    volumeXof: string;
    grossAmountXof: string;
    commissionEur: string;
    cardFeeEur: string;
  };
  recentTransactions: RecentTransaction[];
  recentUsers: RecentUser[];
};

type KpiCard = {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  href?: string;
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

const KYC_META: Record<string, { label: string; className: string }> = {
  NOT_SUBMITTED: { label: 'Non soumis', className: 'bg-surface-2 text-muted' },
  PENDING: { label: 'En attente', className: 'bg-warning/10 text-warning' },
  APPROVED: { label: 'Vérifié', className: 'bg-success/10 text-success' },
  REJECTED: { label: 'Rejeté', className: 'bg-danger/10 text-danger' },
};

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

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export default function AdminDashboard() {
  const prefersReducedMotion = useReducedMotion();

  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data.data as Stats);
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger les statistiques.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement des statistiques…</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 md:px-10 lg:px-12">
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible de charger la vue globale
              </h1>
              <p className="mt-1 text-[14px] text-danger">
                {error || 'Erreur inconnue.'}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fetchStats()}
                className="mt-4"
              >
                Réessayer
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cards: KpiCard[] = [
    {
      label: 'Utilisateurs',
      value: stats.users.total.toLocaleString('fr-FR'),
      sub: `${stats.users.pendingKyc} KYC en attente`,
      icon: Users,
      href: '/admin/users',
    },
    {
      label: 'Transactions',
      value: stats.transactions.total.toLocaleString('fr-FR'),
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

  const recentTransactions = [...stats.recentTransactions]
    .sort((a, b) => {
      if (!a.createdAt || !b.createdAt) return 0;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 5);

  const recentUsers = [...stats.recentUsers]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const hasAlerts = stats.transactions.failed > 0 || stats.users.pendingKyc > 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
              Administration
            </p>
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-foreground sm:text-[32px]">
              Vue globale
            </h1>
            <p className="mt-1.5 text-[14px] text-muted">
              Indicateurs et activité récente de la plateforme.
            </p>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            className="self-start sm:self-auto"
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Actualiser
          </Button>
        </header>

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="space-y-6 lg:space-y-8"
        >
          {/* Alertes prioritaires */}
          {hasAlerts && (
            <div className="grid gap-3 md:grid-cols-2">
              {stats.transactions.failed > 0 && (
                <Link
                  href="/admin/transactions?status=FAILED"
                  className="group flex items-center gap-3.5 rounded-2xl border border-danger/25 bg-danger/5 p-4 transition-colors hover:bg-danger/10"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                    <AlertCircle className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-foreground">
                      {stats.transactions.failed} transaction
                      {stats.transactions.failed > 1 ? 's' : ''} échouée
                      {stats.transactions.failed > 1 ? 's' : ''}
                    </p>
                    <p className="text-[12px] text-muted">À vérifier et rembourser si besoin</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-danger transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}

              {stats.users.pendingKyc > 0 && (
                <Link
                  href="/admin/kyc"
                  className="group flex items-center gap-3.5 rounded-2xl border border-warning/25 bg-warning/5 p-4 transition-colors hover:bg-warning/10"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning/10 text-warning">
                    <Clock className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-foreground">
                      {stats.users.pendingKyc} KYC en attente
                    </p>
                    <p className="text-[12px] text-muted">Dossiers prêts à valider</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-warning transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>
          )}

          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              const inner = (
                <div className="group flex h-full flex-col justify-between rounded-3xl border border-border bg-background p-5 transition-colors hover:border-border-strong sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-muted">
                      {card.label}
                    </span>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-1 text-muted transition-colors group-hover:text-accent">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[24px] font-bold tabular-nums tracking-tight text-foreground sm:text-[26px]">
                      {card.value}
                    </p>
                    <p className="mt-1.5 text-[12px] text-muted-2">{card.sub}</p>
                  </div>
                </div>
              );

              return card.href ? (
                <Link key={card.label} href={card.href} className="block h-full">
                  {inner}
                </Link>
              ) : (
                <div key={card.label} className="h-full">
                  {inner}
                </div>
              );
            })}
          </div>

          {/* Graphiques */}
          <AdminCharts />

          {/* Activité récente */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Transactions récentes */}
            <section className="overflow-hidden rounded-3xl border border-border bg-background">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
                <h2 className="text-[15px] font-semibold text-foreground">
                  Transactions récentes
                </h2>
                <Link
                  href="/admin/transactions"
                  className="shrink-0 text-[13px] font-medium text-accent transition-opacity hover:opacity-80"
                >
                  Tout voir →
                </Link>
              </div>

              <div className="divide-y divide-border">
                {recentTransactions.length === 0 ? (
                  <div className="px-5 py-10 text-center text-[13px] text-muted">
                    Aucune transaction récente.
                  </div>
                ) : (
                  recentTransactions.map((tx) => {
                    const statusMeta = STATUS_META[tx.status] ?? {
                      label: tx.status,
                      className: 'bg-surface-2 text-muted',
                    };
                    return (
                      <Link
                        key={tx.id}
                        href={`/admin/transactions/${tx.id}`}
                        className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {tx.user.firstName} {tx.user.lastName}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-muted-2">
                            #{tx.reference.slice(0, 8)} → {tx.beneficiary.firstName}{' '}
                            {tx.beneficiary.lastName}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[13px] font-semibold tabular-nums text-foreground">
                            {fmtXof(tx.amountXof)} XOF
                          </p>
                          <span
                            className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>

            {/* Nouveaux utilisateurs */}
            <section className="overflow-hidden rounded-3xl border border-border bg-background">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
                <h2 className="text-[15px] font-semibold text-foreground">
                  Nouveaux utilisateurs
                </h2>
                <Link
                  href="/admin/users"
                  className="shrink-0 text-[13px] font-medium text-accent transition-opacity hover:opacity-80"
                >
                  Tout voir →
                </Link>
              </div>

              <div className="divide-y divide-border">
                {recentUsers.length === 0 ? (
                  <div className="px-5 py-10 text-center text-[13px] text-muted">
                    Aucun utilisateur récent.
                  </div>
                ) : (
                  recentUsers.map((u) => {
                    const initials =
                      `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() ||
                      'U';
                    const kycMeta = KYC_META[u.kycStatus] ?? {
                      label: u.kycStatus,
                      className: 'bg-surface-2 text-muted',
                    };
                    return (
                      <Link
                        key={u.id}
                        href={`/admin/users/${u.id}`}
                        className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-[11px] font-semibold text-foreground"
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-foreground">
                              {u.firstName} {u.lastName}
                            </p>
                            <p className="truncate text-[11px] text-muted-2">
                              {u.email}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[11px] text-muted-2">
                            {fmtDate(u.createdAt)}
                          </p>
                          <span
                            className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${kycMeta.className}`}
                          >
                            {kycMeta.label}
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}