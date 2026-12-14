'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { RefreshCw, TrendingUp, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

// ✅ Import dynamique pour éviter les problèmes SSR avec Recharts
const AreaChart = dynamic(() => import('recharts').then((m) => m.AreaChart), { ssr: false });
const Area = dynamic(() => import('recharts').then((m) => m.Area), { ssr: false });
const XAxis = dynamic(() => import('recharts').then((m) => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then((m) => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then((m) => m.CartesianGrid), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then((m) => m.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then((m) => m.ResponsiveContainer), { ssr: false });
const PieChart = dynamic(() => import('recharts').then((m) => m.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then((m) => m.Pie), { ssr: false });
const Cell = dynamic(() => import('recharts').then((m) => m.Cell), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;

type DailyPoint = { date: string; eur: number; xof: number; count: number };
type ChartData = {
  dailyVolume: DailyPoint[];
  byOperator: { MTN: number; MOOV: number };
  byStatus: Record<string, number>;
};

// ===== Tooltip custom (DA) =====
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const point: DailyPoint = payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-background px-3.5 py-2.5 shadow-lg">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2 mb-1">
        {new Date(point.date).toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'short',
        })}
      </p>
      <p className="font-mono text-[16px] font-bold tabular-nums text-foreground">
        {point.eur.toLocaleString('fr-FR')} €
      </p>
      <p className="font-mono text-[11px] tabular-nums text-muted">
        → {point.xof.toLocaleString('fr-FR')} XOF
      </p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent">
        {point.count} transfert{point.count > 1 ? 's' : ''}
      </p>
    </div>
  );
}

export function DashboardCharts() {
  const prefersReducedMotion = useReducedMotion();
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const { data: res } = await api.get('/dashboard/chart');
      setData(res.data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('[CHART] Fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ✅ Temps réel : polling 30s + refetch au focus onglet
  useEffect(() => {
    fetchData();

    const interval = setInterval(() => fetchData(), 30000);

    const onFocus = () => {
      if (document.visibilityState === 'visible') fetchData();
    };
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [fetchData]);

  if (loading || !data) {
    return (
      <div className="mb-8 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="h-[320px] rounded-2xl border border-border bg-surface-1 animate-pulse" />
        <div className="h-[320px] rounded-2xl border border-border bg-surface-1 animate-pulse" />
      </div>
    );
  }

  const totalEur30d = data.dailyVolume.reduce((sum, d) => sum + d.eur, 0);
  const totalXof30d = data.dailyVolume.reduce((sum, d) => sum + d.xof, 0);
  const totalCount30d = data.dailyVolume.reduce((sum, d) => sum + d.count, 0);
  const hasData = totalCount30d > 0;

  // Opérateurs pour le donut
  const operatorData = [
    { name: 'MTN MoMo', value: data.byOperator.MTN, color: '#ffcb05' },
    { name: 'Moov Money', value: data.byOperator.MOOV, color: '#5266eb' },
  ].filter((o) => o.value > 0);

  // Statuts
  const statusConfig: Record<string, { label: string; color: string }> = {
    SUCCESS: { label: 'Livrées', color: '#10b981' },
    PENDING_PAYMENT: { label: 'En attente', color: '#f59e0b' },
    PAYMENT_CONFIRMED: { label: 'Payées', color: '#5266eb' },
    PAYOUT_IN_PROGRESS: { label: 'En cours', color: '#5266eb' },
    FAILED: { label: 'Échouées', color: '#ef4444' },
  };

  const statusData = Object.entries(data.byStatus)
    .filter(([key]) => statusConfig[key])
    .map(([key, count]) => ({
      key,
      label: statusConfig[key].label,
      color: statusConfig[key].color,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="mb-8"
      >
        {/* Header section avec badge live */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-4 w-4 text-muted-2" />
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
              Activité · 30 derniers jours
            </h2>
            <div className="flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-success font-semibold">
                Live
              </span>
            </div>
          </div>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-muted-2 hover:text-foreground transition-colors disabled:opacity-50"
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

        {/* Grille charts */}
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          {/* ===== CHART VOLUME (Area) ===== */}
          <div className="rounded-2xl border border-border bg-background p-5">
            {/* Stats inline */}
            <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Volume envoyé
                </p>
                <p className="font-mono text-[24px] font-bold tabular-nums tracking-tight">
                  {totalEur30d.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Reçu au Bénin
                </p>
                <p className="font-mono text-[16px] font-medium tabular-nums text-muted">
                  {totalXof30d.toLocaleString('fr-FR')} XOF
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Transferts
                </p>
                <p className="font-mono text-[16px] font-medium tabular-nums text-muted">
                  {totalCount30d}
                </p>
              </div>
            </div>

            {!hasData ? (
              <div className="flex h-[220px] flex-col items-center justify-center text-center">
                <p className="text-[14px] text-muted">Aucun transfert sur 30 jours.</p>
                <p className="mt-1 text-[12px] text-muted-2">
                  Le graphique apparaîtra après votre premier transfert réussi.
                </p>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.dailyVolume}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="gradientEur" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5266eb" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#5266eb" stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e5e7eb"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="date"
                      tickFormatter={(v) =>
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
                      interval={4}
                    />

                    <YAxis
                      tick={{
                        fontSize: 10,
                        fontFamily: 'var(--font-geist-mono)',
                        fill: '#71717a',
                      }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}€`}
                    />

                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{
                        stroke: '#5266eb',
                        strokeWidth: 1,
                        strokeDasharray: '3 3',
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="eur"
                      stroke="#5266eb"
                      strokeWidth={2}
                      fill="url(#gradientEur)"
                      dot={false}
                      activeDot={{
                        r: 4,
                        fill: '#5266eb',
                        stroke: '#ffffff',
                        strokeWidth: 2,
                      }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* ===== COLONNE DROITE : Donut + Statuts ===== */}
          <div className="flex flex-col gap-4">
            {/* Donut opérateurs */}
            <div className="rounded-2xl border border-border bg-background p-5">
              <div className="mb-3 flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-muted-2" />
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Opérateurs
                </p>
              </div>

              {operatorData.length === 0 ? (
                <div className="flex h-[140px] items-center justify-center">
                  <p className="text-[12px] text-muted-2">Aucune donnée</p>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="h-[140px] w-[140px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={operatorData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={62}
                          strokeWidth={0}
                          paddingAngle={3}
                          isAnimationActive={!prefersReducedMotion}
                        >
                          {operatorData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2.5">
                    {operatorData.map((op) => (
                      <div key={op.name}>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: op.color }}
                          />
                          <span className="text-[12px] text-muted">{op.name}</span>
                        </div>
                        <p className="font-mono text-[16px] font-bold tabular-nums ml-4">
                          {op.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Statuts (barres horizontales) */}
            <div className="flex-1 rounded-2xl border border-border bg-background p-5">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                Statuts
              </p>

              {statusData.length === 0 ? (
                <p className="text-[12px] text-muted-2">Aucune donnée</p>
              ) : (
                <div className="space-y-2.5">
                  {statusData.map((s) => {
                    const total = statusData.reduce((sum, x) => sum + x.count, 0);
                    const pct = total > 0 ? (s.count / total) * 100 : 0;
                    return (
                      <div key={s.key}>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[12px] text-muted">{s.label}</span>
                          <span className="font-mono text-[12px] font-medium tabular-nums">
                            {s.count}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.6,
                              ease: EASE,
                            }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: s.color }}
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
      </motion.div>
    </MotionConfig>
  );
}