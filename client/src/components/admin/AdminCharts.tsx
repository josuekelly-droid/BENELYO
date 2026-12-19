'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AlertCircle, RefreshCw, TrendingUp, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const AreaChart = dynamic(() => import('recharts').then((m) => m.AreaChart), { ssr: false });
const Area = dynamic(() => import('recharts').then((m) => m.Area), { ssr: false });
const XAxis = dynamic(() => import('recharts').then((m) => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then((m) => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then((m) => m.CartesianGrid), {
  ssr: false,
});
const Tooltip = dynamic(() => import('recharts').then((m) => m.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(
  () => import('recharts').then((m) => m.ResponsiveContainer),
  { ssr: false }
);
const PieChart = dynamic(() => import('recharts').then((m) => m.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then((m) => m.Pie), { ssr: false });
const Cell = dynamic(() => import('recharts').then((m) => m.Cell), { ssr: false });

type DailyPoint = {
  date: string;
  eur: number;
  xof: number;
  count: number;
  commission: number;
};

type ChartData = {
  dailyVolume: DailyPoint[];
  byOperator: { MTN: number; MOOV: number };
  byStatus: Record<string, number>;
};

type CustomTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: DailyPoint }>;
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  SUCCESS: { label: 'Livrées', color: '#10b981' },
  PENDING_PAYMENT: { label: 'En attente', color: '#f59e0b' },
  PAYMENT_CONFIRMED: { label: 'Payées', color: '#5266eb' },
  PROCESSING: { label: 'En traitement', color: '#5266eb' },
  PAYOUT_IN_PROGRESS: { label: 'Décaissement', color: '#5266eb' },
  UNDER_REVIEW: { label: 'En vérification', color: '#f59e0b' },
  FAILED: { label: 'Échouées', color: '#ef4444' },
  REFUND_IN_PROGRESS: { label: 'Remboursement', color: '#f59e0b' },
  REFUNDED: { label: 'Remboursées', color: '#71717a' },
};

const fmtEur = (n: number, decimals = 0) =>
  n.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const fmtXof = (n: number) => Math.round(n).toLocaleString('fr-FR');

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-2xl border border-border bg-background px-3.5 py-2.5 shadow-lg">
      <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
        {new Date(p.date).toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'short',
        })}
      </p>
      <p className="font-mono text-[16px] font-bold tabular-nums text-foreground">
        {fmtEur(p.eur, 2)} €
      </p>
      <p className="font-mono text-[11px] tabular-nums text-muted">
        → {fmtXof(p.xof)} XOF
      </p>
      <p className="mt-1 font-mono text-[10px] font-medium text-accent">
        {p.count} transfert{p.count > 1 ? 's' : ''} · {fmtEur(p.commission, 2)} € marge
      </p>
    </div>
  );
}

export function AdminCharts() {
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const { data: res } = await api.get('/admin/chart');
      setData(res.data as ChartData);
      setLastUpdated(new Date());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      fetchData();
    }, 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="h-[340px] animate-pulse rounded-3xl border border-border bg-background/70" />
        <div className="flex flex-col gap-4">
          <div className="h-[175px] animate-pulse rounded-3xl border border-border bg-background/70" />
          <div className="h-[149px] animate-pulse rounded-3xl border border-border bg-background/70" />
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="rounded-3xl border border-border bg-background p-6">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-[13px] text-muted">
            <AlertCircle className="h-4 w-4 shrink-0 text-danger" />
            <span>Impossible de charger les graphiques d’activité.</span>
          </div>
          <Button size="sm" variant="secondary" onClick={() => fetchData(true)}>
            Réessayer
          </Button>
        </div>
      </section>
    );
  }

  if (!data) return null;

  const totalEur30d = data.dailyVolume.reduce((s, d) => s + d.eur, 0);
  const totalXof30d = data.dailyVolume.reduce((s, d) => s + d.xof, 0);
  const totalCount30d = data.dailyVolume.reduce((s, d) => s + d.count, 0);
  const totalCommission30d = data.dailyVolume.reduce((s, d) => s + d.commission, 0);
  const hasData = totalCount30d > 0;

  const operatorTotal = data.byOperator.MTN + data.byOperator.MOOV;
  const operatorData = [
    { name: 'MTN MoMo', value: data.byOperator.MTN, color: '#ffcb05' },
    { name: 'Moov Money', value: data.byOperator.MOOV, color: '#5266eb' },
  ].filter((o) => o.value > 0);

  const statusData = Object.entries(data.byStatus)
    .filter(([k]) => STATUS_CONFIG[k])
    .map(([k, count]) => ({
      key: k,
      label: STATUS_CONFIG[k].label,
      color: STATUS_CONFIG[k].color,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const statusTotal = statusData.reduce((sum, x) => sum + x.count, 0);

  return (
    <section aria-label="Activité de la plateforme sur 30 jours">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="h-4 w-4 text-muted-2" />
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-2">
            Activité · 30 jours
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Live
          </span>
        </div>

        <button
          type="button"
          onClick={() => fetchData(true)}
          disabled={refreshing}
          aria-label="Actualiser les graphiques"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] text-muted-2 transition-colors hover:bg-background hover:text-foreground disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3 w-3', refreshing && 'animate-spin')} />
          {lastUpdated && (
            <span className="font-mono">
              {lastUpdated.toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {/* Courbe de volume */}
        <div className="min-w-0 rounded-3xl border border-border bg-background p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-baseline gap-x-7 gap-y-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                Volume envoyé
              </p>
              <p className="mt-0.5 font-mono text-[24px] font-bold tabular-nums tracking-tight text-foreground">
                {fmtEur(totalEur30d, 0)} €
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                Reçu bénéficiaires
              </p>
              <p className="mt-0.5 font-mono text-[15px] font-medium tabular-nums text-muted">
                {fmtXof(totalXof30d)} XOF
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-2">
                Commissions
              </p>
              <p className="mt-0.5 font-mono text-[15px] font-semibold tabular-nums text-success">
                {fmtEur(totalCommission30d, 2)} €
              </p>
            </div>
          </div>

          {!hasData ? (
            <div className="flex h-[220px] items-center justify-center rounded-2xl bg-surface-1">
              <p className="text-[13px] text-muted">Aucune transaction sur 30 jours.</p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.dailyVolume}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gradientAdmin" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5266eb" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#5266eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v: string) =>
                      new Date(v).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                      })
                    }
                    tick={{
                      fontSize: 10,
                      fontFamily: 'var(--font-geist-mono)',
                      fill: '#71717a',
                    }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={28}
                  />
                  <YAxis
                    tick={{
                      fontSize: 10,
                      fontFamily: 'var(--font-geist-mono)',
                      fill: '#71717a',
                    }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}€`}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{ stroke: '#5266eb', strokeWidth: 1, strokeDasharray: '3 3' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="eur"
                    stroke="#5266eb"
                    strokeWidth={2}
                    fill="url(#gradientAdmin)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#5266eb', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Colonne droite */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Opérateurs */}
          <div className="rounded-3xl border border-border bg-background p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-muted-2" />
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-2">
                Opérateurs
              </p>
            </div>

            {operatorData.length === 0 ? (
              <div className="flex h-[120px] items-center justify-center rounded-2xl bg-surface-1">
                <p className="text-[12px] text-muted-2">Aucune donnée</p>
              </div>
            ) : (
              <div className="flex items-center gap-5">
                <div className="h-[116px] w-[116px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={operatorData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={34}
                        outerRadius={52}
                        strokeWidth={0}
                        paddingAngle={3}
                      >
                        {operatorData.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  {operatorData.map((op) => {
                    const pct =
                      operatorTotal > 0 ? Math.round((op.value / operatorTotal) * 100) : 0;
                    return (
                      <div key={op.name}>
                        <div className="mb-0.5 flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: op.color }}
                          />
                          <span className="truncate text-[12px] text-muted">{op.name}</span>
                        </div>
                        <div className="ml-4 flex items-baseline gap-2">
                          <span className="font-mono text-[16px] font-bold tabular-nums text-foreground">
                            {op.value}
                          </span>
                          <span className="font-mono text-[11px] text-muted-2">{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Statuts */}
          <div className="flex-1 rounded-3xl border border-border bg-background p-5 sm:p-6">
            <p className="mb-3.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-2">
              Répartition des statuts
            </p>

            {statusData.length === 0 ? (
              <p className="text-[12px] text-muted-2">Aucune donnée</p>
            ) : (
              <div className="space-y-3">
                {statusData.map((s) => {
                  const pct = statusTotal > 0 ? (s.count / statusTotal) * 100 : 0;
                  return (
                    <div key={s.key}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] text-muted">{s.label}</span>
                        <span className="font-mono text-[12px] font-medium tabular-nums text-foreground">
                          {s.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: s.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}