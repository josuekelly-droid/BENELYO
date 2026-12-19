'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Send,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button, buttonVariants } from '@/components/ui/Button';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type RecentTransaction = {
  id: string;
  reference: string;
  amountXof: string;
  status: string;
  createdAt: string;
  beneficiary: {
    firstName: string;
    lastName: string;
  };
};

type Stats = {
  totalTransfers: number;
  totalSentEur: string;
  totalReceivedXof: string;
  beneficiariesCount: number;
  pendingTransfers: number;
  recentTransactions: RecentTransaction[];
};

type UserSummary = {
  firstName: string;
  kycStatus: string;
};

type StatusMeta = {
  label: string;
  color: string;
  bg: string;
  icon: LucideIcon;
};

const STATUS_MAP: Record<string, StatusMeta> = {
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

export default function DashboardPage() {
  const prefersReducedMotion = useReducedMotion();

  const [stats, setStats] = useState<Stats | null>(null);
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [statsRes, userRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/auth/me'),
      ]);
      setStats(statsRes.data.data as Stats);
      setUser(userRes.data.data as UserSummary);
    } catch {
      setError('Impossible de charger votre tableau de bord.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement de votre espace…</p>
      </div>
    );
  }

  if (error || !stats || !user) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 md:px-10 lg:px-12">
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible de charger votre tableau de bord
              </h1>
              <p className="mt-1 text-[13px] text-danger">
                {error || 'Erreur inconnue.'}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fetchData()}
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

  const isKycApproved = user.kycStatus === 'APPROVED';

  const kpiCards = [
    {
      label: 'Transferts réussis',
      value: stats.totalTransfers.toLocaleString('fr-FR'),
      sub: `${stats.pendingTransfers} en cours`,
      icon: Send,
    },
    {
      label: 'Total envoyé',
      value: `${fmtEur(stats.totalSentEur)} €`,
      sub: 'Cumul historique',
      icon: ArrowUpRight,
    },
    {
      label: 'Total reçu',
      value: `${fmtXof(stats.totalReceivedXof)} XOF`,
      sub: 'Cumul bénéficiaires',
      icon: ArrowDownLeft,
    },
    {
      label: 'Bénéficiaires',
      value: stats.beneficiariesCount.toLocaleString('fr-FR'),
      sub: 'Enregistrés',
      icon: Users,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <motion.header
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-foreground sm:text-[32px]">
              Bonjour, {user.firstName}.
            </h1>
            <p className="mt-1.5 text-[14px] text-muted">
              Voici un aperçu de votre activité.
            </p>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="self-start sm:self-auto"
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Actualiser
          </Button>
        </motion.header>

        {/* Bannière KYC */}
        {!isKycApproved && (
          <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-warning/25 bg-warning/5 p-5 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="text-[14px] font-semibold text-foreground">
                  Complétez votre vérification KYC
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  Vous ne pouvez pas encore effectuer de transferts tant que votre identité
                  n’est pas vérifiée.
                </p>
              </div>
            </div>
            <Link
              href="/kyc"
              className={buttonVariants({
                size: 'sm',
                className: 'self-start sm:self-auto shrink-0',
              })}
            >
              Compléter
            </Link>
          </div>
        )}

        {/* KPIs */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(i * 0.04, 0.16),
                  ease: EASE_EDITORIAL,
                }}
                className="flex flex-col justify-between rounded-3xl border border-border bg-background p-5 sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-muted">{stat.label}</p>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-1 text-muted">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div>
                  <p className="font-mono text-[22px] font-bold tabular-nums tracking-tight text-foreground">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[12px] text-muted-2">{stat.sub}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Graphiques */}
        <DashboardCharts />

        {/* Actions rapides */}
        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          {isKycApproved ? (
            <Link
              href="/dashboard/transfer"
              className={buttonVariants({
                size: 'lg',
                className: 'w-full justify-between',
              })}
            >
              <span className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Nouveau transfert
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Button
              size="lg"
              disabled
              className="w-full justify-between"
            >
              <span className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Nouveau transfert (KYC requis)
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          <Link
            href="/dashboard/beneficiaries"
            className={buttonVariants({
              variant: 'secondary',
              size: 'lg',
              className: 'w-full justify-between',
            })}
          >
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Gérer les bénéficiaires
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Transactions récentes */}
        <section className="overflow-hidden rounded-3xl border border-border bg-background">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
            <h2 className="text-[15px] font-semibold text-foreground">
              Transactions récentes
            </h2>
            <Link
              href="/dashboard/transactions"
              className="shrink-0 text-[13px] font-medium text-accent transition-opacity hover:opacity-80"
            >
              Tout voir →
            </Link>
          </div>

          {stats.recentTransactions.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-[14px] font-medium text-foreground">
                Aucune transaction pour le moment
              </p>
              <p className="mt-1 text-[13px] text-muted">
                Commencez par effectuer votre premier transfert vers le Bénin.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {stats.recentTransactions.map((tx) => {
                const status = STATUS_MAP[tx.status] ?? STATUS_MAP.INITIATED;
                const StatusIcon = status.icon;
                return (
                  <Link
                    key={tx.id}
                    href={`/dashboard/transactions/${tx.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surface-1 text-muted">
                        <Send className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                        </p>
                        <p className="mt-0.5 font-mono text-[12px] text-muted-2">
                          #{tx.reference.slice(0, 8)} · {fmtDate(tx.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-[14px] font-semibold tabular-nums text-foreground">
                        {fmtXof(tx.amountXof)} XOF
                      </p>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.bg} ${status.color}`}
                      >
                        <StatusIcon className="h-3 w-3 shrink-0" />
                        {status.label}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}