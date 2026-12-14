'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';

const EASE = [0.22, 1, 0.36, 1] as const;

type Stats = {
  totalTransfers: number;
  totalSentEur: string;
  totalReceivedXof: string;
  beneficiariesCount: number;
  pendingTransfers: number;
  recentTransactions: any[];
};

type User = {
  firstName: string;
  kycStatus: string;
};

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  INITIATED: { label: 'Initié', color: 'text-muted', icon: Clock },
  PENDING_PAYMENT: { label: 'En attente paiement', color: 'text-warning', icon: Clock },
  PAYMENT_CONFIRMED: { label: 'Paiement reçu', color: 'text-accent', icon: CheckCircle2 },
  PROCESSING: { label: 'En cours', color: 'text-accent', icon: Clock },
  PAYOUT_IN_PROGRESS: { label: 'Décaissement', color: 'text-accent', icon: Clock },
  SUCCESS: { label: 'Livré', color: 'text-success', icon: CheckCircle2 },
  FAILED: { label: 'Échoué', color: 'text-danger', icon: AlertCircle },
  REFUND_IN_PROGRESS: { label: 'Remboursement', color: 'text-warning', icon: Clock },
  REFUNDED: { label: 'Remboursé', color: 'text-muted', icon: CheckCircle2 },
  UNDER_REVIEW: { label: 'Vérification', color: 'text-warning', icon: AlertCircle },
};

export default function DashboardPage() {
  const prefersReducedMotion = useReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/auth/me'),
    ])
      .then(([statsRes, userRes]) => {
        setStats(statsRes.data.data);
        setUser(userRes.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!stats || !user) return null;

  const fmt = (n: string) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-16">
        {/* Header */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-8"
        >
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            Bonjour, {user.firstName}.
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Voici un aperçu de votre activité.
          </p>
        </motion.div>

        {/* KYC banner si pas validé */}
        {user.kycStatus !== 'APPROVED' && (
          <div className="mb-6 rounded-xl border border-warning/30 bg-warning/5 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-[14px] font-medium text-foreground">
                Complétez votre vérification KYC
              </p>
              <p className="text-[13px] text-muted mt-0.5">
                Vous ne pouvez pas encore effectuer de transferts.
              </p>
            </div>
            <Link href="/kyc">
              <Button size="sm" className="rounded-lg">Compléter</Button>
            </Link>
          </div>
        )}

        {/* Stats cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          {[
            {
              label: 'Transferts réussis',
              value: stats.totalTransfers.toString(),
              sub: `${stats.pendingTransfers} en cours`,
              icon: Send,
            },
            {
              label: 'Total envoyé',
              value: `${fmt(stats.totalSentEur)} €`,
              sub: 'cumul historique',
              icon: ArrowUpRight,
            },
            {
              label: 'Total reçu par bénéficiaires',
              value: `${fmt(stats.totalReceivedXof)} XOF`,
              sub: 'cumul historique',
              icon: ArrowDownLeft,
            },
            {
              label: 'Bénéficiaires',
              value: stats.beneficiariesCount.toString(),
              sub: 'enregistrés',
              icon: Users,
            },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 * i, ease: EASE }}
              className="rounded-2xl border border-border bg-surface-1 p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <stat.icon className="h-4 w-4 text-muted-2" />
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  {stat.label}
                </p>
              </div>
              <p className="font-mono text-[22px] font-bold tabular-nums tracking-tight">
                {stat.value}
              </p>
              <p className="mt-1 text-[12px] text-muted-2">{stat.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* ✅ Charts temps réel — AJOUTÉ ICI */}
        <DashboardCharts />

        {/* Actions rapides */}
        <div className="grid gap-3 md:grid-cols-2 mb-8">
          <Link href="/dashboard/transfer">
            <Button
              size="lg"
              className="w-full rounded-xl justify-between"
              disabled={user.kycStatus !== 'APPROVED'}
            >
              <span className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Nouveau transfert
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/dashboard/beneficiaries">
            <Button variant="secondary" size="lg" className="w-full rounded-xl justify-between">
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Gérer les bénéficiaires
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Transactions récentes */}
        <div className="rounded-2xl border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border p-5">
            <h2 className="text-[16px] font-semibold">Transactions récentes</h2>
            <Link href="/dashboard/transactions" className="text-[13px] text-accent hover:underline">
              Tout voir →
            </Link>
          </div>

          {stats.recentTransactions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-[14px] text-muted">Aucune transaction pour le moment.</p>
              <p className="mt-1 text-[12px] text-muted-2">
                Commencez par effectuer votre premier transfert.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {stats.recentTransactions.map((tx) => {
                const status = STATUS_MAP[tx.status] || STATUS_MAP.INITIATED;
                const StatusIcon = status.icon;
                return (
                  <Link
                    key={tx.id}
                    href={`/dashboard/transactions/${tx.id}`}
                    className="flex items-center justify-between p-4 hover:bg-surface-1 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-2">
                        <Send className="h-4 w-4 text-muted" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium truncate">
                          {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                        </p>
                        <p className="text-[12px] text-muted-2 font-mono">
                          {tx.reference.slice(0, 8)} · {new Date(tx.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className="font-mono text-[14px] font-bold tabular-nums">
                        {fmt(tx.amountXof)} XOF
                      </p>
                      <p className={`text-[11px] font-medium flex items-center gap-1 justify-end ${status.color}`}>
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}