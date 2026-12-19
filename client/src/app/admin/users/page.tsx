'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Download,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type AdminUserRow = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isVerified: boolean;
  kycStatus: string;
  lockedUntil: string | null;
  createdAt: string;
  _count?: { transactions: number; beneficiaries: number };
};

const ROLE_META: Record<string, { label: string; className: string }> = {
  USER: { label: 'Utilisateur', className: 'bg-surface-2 text-muted' },
  ADMIN: { label: 'Admin', className: 'bg-accent/10 text-accent' },
  SUPER_ADMIN: { label: 'Super admin', className: 'bg-danger/10 text-danger' },
  FINANCIAL_MANAGER: { label: 'Finance', className: 'bg-warning/10 text-warning' },
  SUPPORT: { label: 'Support', className: 'bg-success/10 text-success' },
};

const KYC_META: Record<string, { label: string; className: string }> = {
  NOT_SUBMITTED: { label: 'Non soumis', className: 'bg-surface-2 text-muted' },
  PENDING: { label: 'En attente', className: 'bg-warning/10 text-warning' },
  APPROVED: { label: 'Vérifié', className: 'bg-success/10 text-success' },
  REJECTED: { label: 'Rejeté', className: 'bg-danger/10 text-danger' },
};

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

export default function AdminUsersPage() {
  const prefersReducedMotion = useReducedMotion();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchUsers = useCallback(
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
        if (roleFilter) params.role = roleFilter;
        if (kycFilter) params.kycStatus = kycFilter;
        const { data } = await api.get('/admin/users', { params });
        setUsers(Array.isArray(data.data) ? (data.data as AdminUserRow[]) : []);
      } catch (err) {
        setError(getErrorMessage(err, 'Erreur lors du chargement des utilisateurs.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, roleFilter, kycFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const response = await api.get('/admin/users/export.csv', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `benelyo-users-${new Date().toISOString().slice(0, 10)}.csv`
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

  const hasFilters = Boolean(search.trim() || roleFilter || kycFilter);

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
                Utilisateurs
              </h1>
              {!loading && !error && (
                <span className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-muted">
                  {users.length}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[14px] text-muted">
              Comptes inscrits, statuts KYC, rôles et activité sur la plateforme.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchUsers(true)}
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
              disabled={exporting || users.length === 0}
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

        {/* Barre de filtres */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
            <input
              type="search"
              aria-label="Rechercher un utilisateur"
              placeholder="E-mail, nom ou téléphone…"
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

          <div className="grid grid-cols-2 gap-3 sm:flex sm:shrink-0">
            <select
              aria-label="Filtrer par rôle"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3.5 text-[13px] text-foreground outline-none transition-colors focus:border-accent sm:w-40"
            >
              <option value="">Tous les rôles</option>
              <option value="USER">Utilisateur</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super admin</option>
              <option value="FINANCIAL_MANAGER">Finance</option>
              <option value="SUPPORT">Support</option>
            </select>

            <select
              aria-label="Filtrer par statut KYC"
              value={kycFilter}
              onChange={(e) => setKycFilter(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3.5 text-[13px] text-foreground outline-none transition-colors focus:border-accent sm:w-40"
            >
              <option value="">Tous les KYC</option>
              <option value="NOT_SUBMITTED">Non soumis</option>
              <option value="PENDING">En attente</option>
              <option value="APPROVED">Vérifié</option>
              <option value="REJECTED">Rejeté</option>
            </select>
          </div>
        </div>

        {/* Contenu */}
        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-accent" />
            <p className="text-[13px] text-muted">Chargement des utilisateurs…</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <p className="text-[15px] font-semibold text-foreground">
                  Impossible de charger les utilisateurs
                </p>
                <p className="mt-1 text-[13px] text-danger">{error}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchUsers()}
                  className="mt-4"
                >
                  Réessayer
                </Button>
              </div>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-3xl border border-border bg-background px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-foreground">
              Aucun utilisateur trouvé
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {hasFilters
                ? 'Essayez de modifier votre recherche ou vos filtres.'
                : 'Les nouveaux comptes apparaîtront ici.'}
            </p>
            {hasFilters && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('');
                  setKycFilter('');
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
            <div className="hidden border-b border-border bg-surface-1 px-6 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-2 lg:grid lg:grid-cols-[1.5fr_1.3fr_0.8fr_0.8fr_0.6fr]">
              <span>Utilisateur</span>
              <span>Contact</span>
              <span>Rôle</span>
              <span>KYC</span>
              <span className="text-right">État</span>
            </div>

            <div className="divide-y divide-border">
              {users.map((u) => {
                const initials =
                  `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
                const roleMeta = ROLE_META[u.role] ?? ROLE_META.USER;
                const kycMeta = KYC_META[u.kycStatus] ?? {
                  label: u.kycStatus,
                  className: 'bg-surface-2 text-muted',
                };
                const isLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());
                const txCount = u._count?.transactions ?? 0;

                return (
                  <Link
                    key={u.id}
                    href={`/admin/users/${u.id}`}
                    className="group grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-surface-1 sm:px-6 lg:grid-cols-[1.5fr_1.3fr_0.8fr_0.8fr_0.6fr] lg:items-center"
                  >
                    {/* Identité */}
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-[12px] font-semibold text-foreground"
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          {u.firstName} {u.lastName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-2">
                          #{u.id.slice(0, 8)}
                          {txCount > 0 ? ` · ${txCount} tx` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Contact */}
                    <div className="min-w-0 pl-12 lg:pl-0">
                      <p className="truncate text-[13px] text-foreground">{u.email}</p>
                      <p className="font-mono text-[11px] text-muted-2">{u.phone || '—'}</p>
                    </div>

                    {/* Rôle + KYC mobile */}
                    <div className="flex flex-wrap items-center gap-2 pl-12 lg:hidden">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${roleMeta.className}`}
                      >
                        {roleMeta.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${kycMeta.className}`}
                      >
                        KYC · {kycMeta.label}
                      </span>
                      {isLocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-semibold text-danger">
                          <Lock className="h-3 w-3" />
                          Verrouillé
                        </span>
                      )}
                    </div>

                    {/* Rôle desktop */}
                    <div className="hidden lg:block">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${roleMeta.className}`}
                      >
                        {roleMeta.label}
                      </span>
                    </div>

                    {/* KYC desktop */}
                    <div className="hidden lg:block">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${kycMeta.className}`}
                      >
                        {kycMeta.label}
                      </span>
                    </div>

                    {/* État + flèche desktop */}
                    <div className="hidden items-center justify-end gap-2 lg:flex">
                      {isLocked && (
                        <Lock
                          className="h-3.5 w-3.5 text-danger"
                          aria-label="Compte verrouillé"
                        />
                      )}
                      {u.role === 'SUPER_ADMIN' && (
                        <Shield
                          className="h-3.5 w-3.5 text-danger"
                          aria-label="Super administrateur"
                        />
                      )}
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