'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Loader2, Shield, Lock, Download, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

type User = {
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
  _count: { transactions: number; beneficiaries: number };
};

const ROLE_COLORS: Record<string, string> = {
  USER: 'text-muted bg-surface-2',
  ADMIN: 'text-accent bg-accent/10',
  SUPER_ADMIN: 'text-danger bg-danger/10',
  FINANCIAL_MANAGER: 'text-warning bg-warning/10',
  SUPPORT: 'text-success bg-success/10',
};

const KYC_COLORS: Record<string, string> = {
  NOT_SUBMITTED: 'text-muted',
  PENDING: 'text-warning',
  APPROVED: 'text-success',
  REJECTED: 'text-danger',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (kycFilter) params.kycStatus = kycFilter;
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.data);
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
    const timer = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timer);
  }, [search, roleFilter, kycFilter]);

  const handleExport = async () => {
    setExporting(true);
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
            Utilisateurs
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            {users.length} compte{users.length > 1 ? 's' : ''} sur la plateforme.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleExport}
          disabled={exporting || users.length === 0}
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

      {/* Filtres */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-2" />
          <input
            type="text"
            placeholder="Rechercher (email, nom, téléphone)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-4 text-[13px] outline-none focus:border-accent"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-[13px] outline-none focus:border-accent"
        >
          <option value="">Tous les rôles</option>
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="FINANCIAL_MANAGER">Finance</option>
          <option value="SUPPORT">Support</option>
        </select>
        <select
          value={kycFilter}
          onChange={(e) => setKycFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-[13px] outline-none focus:border-accent"
        >
          <option value="">Tous les KYC</option>
          <option value="NOT_SUBMITTED">Non soumis</option>
          <option value="PENDING">En attente</option>
          <option value="APPROVED">Vérifié</option>
          <option value="REJECTED">Rejeté</option>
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
                Impossible de charger les utilisateurs
              </p>
              <p className="mt-1 text-[13px] text-muted">{error}</p>
            </div>
          </div>
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-1 p-12 text-center">
          <p className="text-[14px] text-muted">Aucun utilisateur trouvé.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-background">
          <div className="hidden border-b border-border bg-surface-1 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-2 md:grid md:grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.5fr]">
            <span>Utilisateur</span>
            <span>Contact</span>
            <span>Rôle</span>
            <span>KYC</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-border">
            {users.map((u) => (
              <div
                key={u.id}
                className="grid grid-cols-1 gap-3 px-5 py-4 hover:bg-surface-1 transition-colors md:grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.5fr] md:items-center"
              >
                <Link href={`/admin/users/${u.id}`} className="min-w-0">
                  <p className="text-[14px] font-medium truncate">
                    {u.firstName} {u.lastName}
                  </p>
                  <p className="text-[11px] text-muted-2 font-mono truncate">
                    {u.id.slice(0, 8)}
                  </p>
                </Link>
                <div className="min-w-0">
                  <p className="text-[12px] text-foreground truncate">{u.email}</p>
                  <p className="text-[11px] text-muted-2">{u.phone}</p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider self-start ${
                    ROLE_COLORS[u.role] ?? ROLE_COLORS.USER
                  }`}
                >
                  {u.role.replace('_', ' ')}
                </span>
                <span
                  className={`text-[11px] font-mono uppercase ${KYC_COLORS[u.kycStatus] ?? 'text-muted'}`}
                >
                  {u.kycStatus === 'APPROVED' ? '✓ Vérifié' :
                   u.kycStatus === 'PENDING' ? '⏳ Attente' :
                   u.kycStatus === 'REJECTED' ? '✗ Rejeté' : '— Non soumis'}
                </span>
                <div className="flex items-center justify-end gap-1.5">
                  {u.lockedUntil && new Date(u.lockedUntil) > new Date() && (
                    <Lock className="h-3.5 w-3.5 text-danger" />
                  )}
                  {u.role === 'SUPER_ADMIN' && (
                    <Shield className="h-3.5 w-3.5 text-danger" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}