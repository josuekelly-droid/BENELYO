'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Loader2,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Shield,
  Lock,
  Unlock,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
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
  kycSubmittedAt: string | null;
  dateOfBirth: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  country: string | null;
  lockedUntil: string | null;
  failedLoginAttempts: number;
  createdAt: string;
  updatedAt: string;
  kycDocuments: {
    id: string;
    type: string;
    status: string;
    rejectionReason: string | null;
    mimeType: string;
    sizeBytes: number;
    createdAt: string;
  }[];
  beneficiaries: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    operator: string;
  }[];
  transactions: {
    id: string;
    reference: string;
    amountEur: string;
    amountXof: string;
    status: string;
    createdAt: string;
    beneficiary: {
      firstName: string;
      lastName: string;
      phone: string;
      operator: string;
    };
  }[];
};

const ROLE_OPTIONS = ['USER', 'ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'];

const KYC_COLORS: Record<string, string> = {
  NOT_SUBMITTED: 'text-muted bg-surface-2',
  PENDING: 'text-warning bg-warning/10',
  APPROVED: 'text-success bg-success/10',
  REJECTED: 'text-danger bg-danger/10',
};

const STATUS_COLORS: Record<string, string> = {
  INITIATED: 'text-muted',
  PENDING_PAYMENT: 'text-warning',
  PAYMENT_CONFIRMED: 'text-accent',
  PROCESSING: 'text-accent',
  PAYOUT_IN_PROGRESS: 'text-accent',
  SUCCESS: 'text-success',
  FAILED: 'text-danger',
  REFUND_IN_PROGRESS: 'text-warning',
  REFUNDED: 'text-muted',
  UNDER_REVIEW: 'text-warning',
};

const fmtXof = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newRole, setNewRole] = useState('');

  const fetchUser = () => {
    setLoading(true);
    api
      .get(`/admin/users/${id}`)
      .then((res) => {
        setUser(res.data.data);
        setNewRole(res.data.data.role);
        setError(null);
      })
      .catch((err) => {
        setError(
          err.response?.status === 404
            ? 'Utilisateur introuvable'
            : err.response?.data?.message || 'Erreur de chargement'
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUser();
  }, [id]);

  const handleChangeRole = async () => {
    if (!user || newRole === user.role) return;
    if (!confirm(`Changer le rôle de ${user.email} vers ${newRole} ?`)) return;
    setSaving(true);
    try {
      await api.patch(`/admin/users/${id}/role`, { role: newRole });
      fetchUser();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (lock: boolean) => {
    if (!confirm(lock ? 'Verrouiller ce compte indéfiniment ?' : 'Déverrouiller ce compte ?')) return;
    setSaving(true);
    try {
      await api.patch(`/admin/users/${id}/lock`, { lock });
      fetchUser();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const viewDocument = async (docId: string) => {
    try {
      const response = await api.get(`/kyc/admin/${docId}/file`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      window.open(url, '_blank');
    } catch {
      alert('Impossible d\'ouvrir le document');
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="px-6 py-10 md:px-10 lg:px-14 max-w-5xl mx-auto">
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Retour aux utilisateurs
        </Link>
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-danger">
          <AlertCircle className="h-5 w-5 mb-2" />
          <p className="text-[14px]">{error || 'Erreur'}</p>
        </div>
      </div>
    );
  }

  const isLocked = user.lockedUntil && new Date(user.lockedUntil) > new Date();

  return (
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14 max-w-5xl mx-auto">
      <Link
        href="/admin/users"
        className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux utilisateurs
      </Link>

      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            {user.firstName} {user.lastName}
          </h1>
          <p className="mt-1 text-[14px] text-muted font-mono">{user.email}</p>
          <p className="mt-1 text-[11px] text-muted-2 font-mono">ID: {user.id}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${
              KYC_COLORS[user.kycStatus] ?? 'text-muted bg-surface-2'
            }`}
          >
            KYC · {user.kycStatus}
          </span>
          <span className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            {user.role.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* Infos personnelles */}
        <div className="rounded-2xl border border-border bg-background p-6">
          <div className="mb-5 flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-muted-2" />
            <h2 className="text-[15px] font-semibold">Informations personnelles</h2>
          </div>
          <dl className="space-y-3 text-[13px]">
            <div className="flex items-center gap-2 text-muted">
              <Mail className="h-3.5 w-3.5" />
              <span className="text-foreground">{user.email}</span>
              {user.isVerified ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-warning" />
              )}
            </div>
            <div className="flex items-center gap-2 text-muted">
              <Phone className="h-3.5 w-3.5" />
              <span className="text-foreground font-mono">{user.phone}</span>
            </div>
            {user.dateOfBirth && (
              <div className="flex items-start gap-2 text-muted">
                <Clock className="h-3.5 w-3.5 mt-0.5" />
                <span className="text-foreground">
                  Né(e) le {new Date(user.dateOfBirth).toLocaleDateString('fr-FR')}
                </span>
              </div>
            )}
            {user.address && (
              <div className="flex items-start gap-2 text-muted">
                <MapPin className="h-3.5 w-3.5 mt-0.5" />
                <span className="text-foreground">
                  {user.address}, {user.postalCode} {user.city}, {user.country}
                </span>
              </div>
            )}
            <div className="border-t border-border pt-3 text-[12px] text-muted-2 space-y-0.5">
              <p>Inscrit le {new Date(user.createdAt).toLocaleString('fr-FR')}</p>
              <p>Mise à jour : {new Date(user.updatedAt).toLocaleString('fr-FR')}</p>
            </div>
          </dl>
        </div>

        {/* Actions admin */}
        <div className="rounded-2xl border border-border bg-background p-6">
          <div className="mb-5 flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-2" />
            <h2 className="text-[15px] font-semibold">Actions administrateur</h2>
          </div>

          <div className="space-y-5">
            {/* Rôle */}
            <div>
              <label className="mb-2 block text-[12px] font-medium text-muted">
                Rôle
              </label>
              <div className="flex gap-2">
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  disabled={saving}
                  className="flex-1 h-10 rounded-lg border border-border bg-background px-3 text-[13px] outline-none focus:border-accent"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r.replace('_', ' ')}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  onClick={handleChangeRole}
                  disabled={saving || newRole === user.role}
                >
                  Appliquer
                </Button>
              </div>
              <p className="mt-1.5 text-[11px] text-muted-2">
                Seul un SUPER_ADMIN peut modifier les rôles.
              </p>
            </div>

            {/* Verrouillage */}
            <div>
              <p className="mb-2 text-[12px] font-medium text-muted">
                Verrouillage du compte
              </p>
              {isLocked ? (
                <div className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-[12px] text-danger mb-2">
                  Compte verrouillé jusqu&apos;au{' '}
                  {new Date(user.lockedUntil!).toLocaleString('fr-FR')}
                </div>
              ) : (
                <p className="text-[12px] text-muted-2 mb-2">
                  {user.failedLoginAttempts} tentative
                  {user.failedLoginAttempts > 1 ? 's' : ''} échouée
                  {user.failedLoginAttempts > 1 ? 's' : ''}
                </p>
              )}
              <Button
                size="sm"
                variant={isLocked ? 'secondary' : 'ghost'}
                onClick={() => handleToggleLock(!isLocked)}
                disabled={saving}
                className="w-full"
              >
                {isLocked ? (
                  <>
                    <Unlock className="h-3.5 w-3.5 mr-1.5" /> Déverrouiller
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 mr-1.5" /> Verrouiller
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Documents KYC */}
      {user.kycDocuments.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-background p-6">
          <div className="mb-5 flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-2" />
            <h2 className="text-[15px] font-semibold">
              Documents KYC ({user.kycDocuments.length})
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {user.kycDocuments.map((doc) => (
              <button
                key={doc.id}
                onClick={() => viewDocument(doc.id)}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-1 p-4 hover:border-accent/40 transition-colors text-left"
              >
                <div>
                  <p className="text-[13px] font-medium">{doc.type}</p>
                  <p className="text-[11px] text-muted-2 font-mono mt-0.5">
                    {(doc.sizeBytes / 1024).toFixed(0)} KB · {doc.mimeType}
                  </p>
                </div>
                <FileText className="h-4 w-4 text-accent" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bénéficiaires */}
      {user.beneficiaries.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-background p-6">
          <h2 className="mb-5 text-[15px] font-semibold">
            Bénéficiaires ({user.beneficiaries.length})
          </h2>
          <div className="divide-y divide-border">
            {user.beneficiaries.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-[13px] font-medium">
                    {b.firstName} {b.lastName}
                  </p>
                  <p className="text-[11px] text-muted-2 font-mono">{b.phone}</p>
                </div>
                <span className="text-[11px] font-mono uppercase text-muted-2">
                  {b.operator}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transactions */}
      <div className="mt-6 rounded-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="text-[15px] font-semibold">
            Transactions récentes ({user.transactions.length})
          </h2>
          <Link
            href={`/admin/transactions?userId=${user.id}`}
            className="text-[13px] text-accent hover:underline"
          >
            Tout voir →
          </Link>
        </div>
        {user.transactions.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-muted">
            Aucune transaction
          </div>
        ) : (
          <div className="divide-y divide-border">
            {user.transactions.map((tx) => (
              <Link
                key={tx.id}
                href={`/admin/transactions/${tx.id}`}
                className="flex items-center justify-between p-4 hover:bg-surface-1 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-mono text-foreground">
                    {tx.reference.slice(0, 8)}
                  </p>
                  <p className="text-[11px] text-muted-2 truncate">
                    → {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                  </p>
                </div>
                <div className="text-right ml-4 shrink-0">
                  <p className="font-mono text-[13px] font-bold tabular-nums">
                    {fmtXof(tx.amountXof)} XOF
                  </p>
                  <p
                    className={`text-[10px] font-mono uppercase ${
                      STATUS_COLORS[tx.status] ?? 'text-muted'
                    }`}
                  >
                    {tx.status}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}