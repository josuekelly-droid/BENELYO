'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  Unlock,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type KycDocument = {
  id: string;
  type: string;
  status: string;
  rejectionReason: string | null;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

type Beneficiary = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  operator: string;
};

type TransactionItem = {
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
};

type AdminUserDetail = {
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
  kycDocuments: KycDocument[];
  beneficiaries: Beneficiary[];
  transactions: TransactionItem[];
};

type PendingAction =
  | { type: 'role'; role: string }
  | { type: 'lock'; lock: boolean }
  | null;

type Feedback = {
  tone: 'success' | 'error';
  message: string;
} | null;

const ROLE_OPTIONS = ['USER', 'ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'] as const;

const ROLE_LABELS: Record<string, string> = {
  USER: 'Utilisateur',
  ADMIN: 'Administrateur',
  SUPER_ADMIN: 'Super admin',
  FINANCIAL_MANAGER: 'Responsable finance',
  SUPPORT: 'Support',
};

const KYC_BADGE: Record<string, { label: string; className: string }> = {
  NOT_SUBMITTED: {
    label: 'Non soumis',
    className: 'bg-surface-2 text-muted border-border',
  },
  PENDING: {
    label: 'En attente',
    className: 'bg-warning/10 text-warning border-warning/25',
  },
  APPROVED: {
    label: 'Vérifié',
    className: 'bg-success/10 text-success border-success/25',
  },
  REJECTED: {
    label: 'Rejeté',
    className: 'bg-danger/10 text-danger border-danger/25',
  },
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  INITIATED: { label: 'Initiée', className: 'bg-surface-2 text-muted' },
  PENDING_PAYMENT: { label: 'Paiement en attente', className: 'bg-warning/10 text-warning' },
  PAYMENT_CONFIRMED: { label: 'Paiement confirmé', className: 'bg-accent/10 text-accent' },
  PROCESSING: { label: 'En cours', className: 'bg-accent/10 text-accent' },
  PAYOUT_IN_PROGRESS: { label: 'Versement en cours', className: 'bg-accent/10 text-accent' },
  SUCCESS: { label: 'Réussie', className: 'bg-success/10 text-success' },
  FAILED: { label: 'Échouée', className: 'bg-danger/10 text-danger' },
  REFUND_IN_PROGRESS: { label: 'Remboursement', className: 'bg-warning/10 text-warning' },
  REFUNDED: { label: 'Remboursée', className: 'bg-surface-2 text-muted' },
  UNDER_REVIEW: { label: 'En revue', className: 'bg-warning/10 text-warning' },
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

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const fmtSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
};

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const prefersReducedMotion = useReducedMotion();

  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newRole, setNewRole] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/admin/users/${id}`);
      const data = res.data.data as AdminUserDetail;
      setUser(data);
      setNewRole(data.role);
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      setError(
        status === 404
          ? 'Utilisateur introuvable.'
          : getErrorMessage(err, 'Erreur lors du chargement.')
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleCopyId = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setFeedback({ tone: 'error', message: "Impossible de copier l'identifiant." });
    }
  };

  const executePendingAction = async () => {
    if (!user || !pendingAction) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (pendingAction.type === 'role') {
        await api.patch(`/admin/users/${id}/role`, { role: pendingAction.role });
        setFeedback({
          tone: 'success',
          message: `Rôle mis à jour vers « ${ROLE_LABELS[pendingAction.role] ?? pendingAction.role} ».`,
        });
      } else {
        await api.patch(`/admin/users/${id}/lock`, { lock: pendingAction.lock });
        setFeedback({
          tone: 'success',
          message: pendingAction.lock
            ? 'Le compte a été verrouillé.'
            : 'Le compte a été déverrouillé.',
        });
      }
      setPendingAction(null);
      await fetchUser();
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getErrorMessage(err, "L'action n'a pas pu être effectuée."),
      });
    } finally {
      setSaving(false);
    }
  };

  const viewDocument = async (docId: string) => {
    setOpeningDocId(docId);
    setFeedback(null);
    try {
      const response = await api.get(`/kyc/admin/${docId}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) {
        setFeedback({
          tone: 'error',
          message: 'Ouverture bloquée par le navigateur. Autorisez les pop-ups pour afficher le document.',
        });
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getErrorMessage(err, "Impossible d'ouvrir le document KYC."),
      });
    } finally {
      setOpeningDocId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement du profil utilisateur…</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 md:px-10 lg:px-12">
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux utilisateurs
        </Link>

        <div className="rounded-2xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible de charger l&apos;utilisateur
              </h1>
              <p className="mt-1 text-[14px] text-danger">{error || 'Erreur inconnue.'}</p>
              <Button size="sm" variant="secondary" onClick={fetchUser} className="mt-4">
                Réessayer
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isLocked = Boolean(user.lockedUntil && new Date(user.lockedUntil) > new Date());
  const kycMeta = KYC_BADGE[user.kycStatus] ?? {
    label: user.kycStatus,
    className: 'bg-surface-2 text-muted border-border',
  };
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
  const roleChanged = newRole !== user.role;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux utilisateurs
        </Link>

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="space-y-6 lg:space-y-8"
        >
          {/* En-tête utilisateur */}
          <header className="rounded-3xl border border-border bg-background p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <div
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-[15px] font-semibold tracking-tight text-foreground sm:h-14 sm:w-14 sm:text-[17px]"
                >
                  {initials}
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
                    {user.firstName} {user.lastName}
                  </h1>
                  <p className="mt-1 break-all font-mono text-[13px] text-muted sm:text-[14px]">
                    {user.email}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label="Copier l'identifiant utilisateur"
                    className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface-1 px-2.5 py-1 font-mono text-[11px] text-muted-2 transition-colors hover:bg-surface-2 hover:text-foreground"
                  >
                    <span className="truncate">{user.id}</span>
                    {copiedId ? (
                      <Check className="h-3 w-3 shrink-0 text-success" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide ${kycMeta.className}`}
                >
                  KYC · {kycMeta.label}
                </span>
                <span className="inline-flex items-center rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-accent">
                  {ROLE_LABELS[user.role] ?? user.role.replaceAll('_', ' ')}
                </span>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-danger/25 bg-danger/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-danger">
                    <Lock className="h-3 w-3" />
                    Verrouillé
                  </span>
                )}
              </div>
            </div>

            {/* Résumé rapide */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-3">
              <div className="rounded-2xl bg-surface-1 px-4 py-3">
                <p className="text-[11px] font-medium text-muted-2">Transactions affichées</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-foreground">
                  {user.transactions.length}
                </p>
              </div>
              <div className="rounded-2xl bg-surface-1 px-4 py-3">
                <p className="text-[11px] font-medium text-muted-2">Bénéficiaires</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-foreground">
                  {user.beneficiaries.length}
                </p>
              </div>
              <div className="col-span-2 rounded-2xl bg-surface-1 px-4 py-3 sm:col-span-1">
                <p className="text-[11px] font-medium text-muted-2">Documents KYC</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-foreground">
                  {user.kycDocuments.length}
                </p>
              </div>
            </div>
          </header>

          {/* Retour d'action */}
          <AnimatePresence>
            {feedback && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] ${
                  feedback.tone === 'success'
                    ? 'border-success/25 bg-success/5 text-success'
                    : 'border-danger/25 bg-danger/5 text-danger'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {feedback.tone === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="Fermer la notification"
                  className="rounded-lg p-0.5 opacity-70 transition-opacity hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Informations + Actions */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Informations personnelles */}
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <div className="mb-5 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                  <UserIcon className="h-4 w-4" />
                </div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Informations personnelles
                </h2>
              </div>

              <dl className="space-y-4 text-[13px]">
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    E-mail
                  </dt>
                  <dd className="flex min-w-0 items-center gap-1.5 text-right text-foreground">
                    <span className="truncate font-mono">{user.email}</span>
                    {user.isVerified ? (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-success"
                        aria-label="E-mail vérifié"
                      />
                    ) : (
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0 text-warning"
                        aria-label="E-mail non vérifié"
                      />
                    )}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    Téléphone
                  </dt>
                  <dd className="font-mono text-foreground">{user.phone || '—'}</dd>
                </div>

                {user.dateOfBirth && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      Naissance
                    </dt>
                    <dd className="text-foreground">{fmtDate(user.dateOfBirth)}</dd>
                  </div>
                )}

                {user.address && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="flex items-center gap-2 text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      Adresse
                    </dt>
                    <dd className="max-w-[260px] text-right text-foreground">
                      {[user.address, [user.postalCode, user.city].filter(Boolean).join(' '), user.country]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                )}

                <div className="space-y-1.5 border-t border-border pt-4 text-[12px] text-muted-2">
                  <div className="flex items-center justify-between gap-2">
                    <span>Inscription</span>
                    <span className="font-mono text-muted">{fmtDateTime(user.createdAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Mise à jour</span>
                    <span className="font-mono text-muted">{fmtDateTime(user.updatedAt)}</span>
                  </div>
                  {user.kycSubmittedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span>KYC soumis le</span>
                      <span className="font-mono text-muted">
                        {fmtDateTime(user.kycSubmittedAt)}
                      </span>
                    </div>
                  )}
                </div>
              </dl>
            </section>

            {/* Actions administrateur */}
            <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
              <div className="mb-5 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                  <Shield className="h-4 w-4" />
                </div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Actions administrateur
                </h2>
              </div>

              <div className="space-y-6">
                {/* Rôle */}
                <div>
                  <label
                    htmlFor="admin-user-role"
                    className="mb-2 block text-[12px] font-medium text-muted"
                  >
                    Rôle du compte
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      id="admin-user-role"
                      value={newRole}
                      onChange={(e) => {
                        setNewRole(e.target.value);
                        if (pendingAction?.type === 'role') setPendingAction(null);
                      }}
                      disabled={saving}
                      className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground outline-none transition-colors focus:border-accent"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r] ?? r.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      onClick={() => setPendingAction({ type: 'role', role: newRole })}
                      disabled={saving || !roleChanged}
                      className="sm:w-auto"
                    >
                      Appliquer
                    </Button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-2">
                    Seul un SUPER_ADMIN peut modifier les rôles.
                  </p>
                </div>

                {/* Verrouillage */}
                <div className="border-t border-border pt-5">
                  <p className="mb-2 text-[12px] font-medium text-muted">Sécurité & accès</p>
                  {isLocked ? (
                    <div className="mb-3 rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-[12px] text-danger">
                      Compte verrouillé jusqu&apos;au {fmtDateTime(user.lockedUntil!)}
                    </div>
                  ) : (
                    <p className="mb-3 text-[13px] text-muted-2">
                      {user.failedLoginAttempts} tentative{user.failedLoginAttempts > 1 ? 's' : ''}{' '}
                      de connexion échouée{user.failedLoginAttempts > 1 ? 's' : ''}
                    </p>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPendingAction({ type: 'lock', lock: !isLocked })}
                    disabled={saving}
                    className="w-full"
                  >
                    {isLocked ? (
                      <>
                        <Unlock className="mr-1.5 h-3.5 w-3.5" />
                        Déverrouiller le compte
                      </>
                    ) : (
                      <>
                        <Lock className="mr-1.5 h-3.5 w-3.5" />
                        Verrouiller le compte
                      </>
                    )}
                  </Button>
                </div>

                {/* Confirmation inline */}
                <AnimatePresence>
                  {pendingAction && (
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="rounded-2xl border border-border bg-surface-1 p-4"
                    >
                      <p className="text-[13px] font-medium text-foreground">
                        {pendingAction.type === 'role'
                          ? `Confirmer le passage au rôle « ${ROLE_LABELS[pendingAction.role] ?? pendingAction.role} » ?`
                          : pendingAction.lock
                            ? 'Confirmer le verrouillage indéfini de ce compte ?'
                            : 'Confirmer le déverrouillage de ce compte ?'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" onClick={executePendingAction} disabled={saving}>
                          {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                          Confirmer
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingAction(null)}
                          disabled={saving}
                        >
                          Annuler
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          </div>

          {/* Documents KYC */}
          <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                  <FileText className="h-4 w-4" />
                </div>
                <h2 className="text-[15px] font-semibold text-foreground">Documents KYC</h2>
              </div>
              <span className="font-mono text-[12px] text-muted-2">
                {user.kycDocuments.length}
              </span>
            </div>

            {user.kycDocuments.length === 0 ? (
              <p className="rounded-2xl bg-surface-1 px-4 py-6 text-center text-[13px] text-muted">
                Aucun document KYC soumis.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {user.kycDocuments.map((doc) => {
                  const docMeta = KYC_BADGE[doc.status] ?? {
                    label: doc.status,
                    className: 'bg-surface-2 text-muted border-border',
                  };
                  const isOpening = openingDocId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => viewDocument(doc.id)}
                      disabled={isOpening}
                      className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-surface-1 p-4 text-left transition-colors hover:border-accent/40 hover:bg-background disabled:opacity-60"
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold text-foreground">
                          {doc.type.replaceAll('_', ' ')}
                        </span>
                        {isOpening ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0 text-accent" />
                        )}
                      </div>

                      <div className="w-full space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${docMeta.className}`}
                          >
                            {docMeta.label}
                          </span>
                          <span className="font-mono text-[11px] text-muted-2">
                            {fmtSize(doc.sizeBytes)}
                          </span>
                        </div>
                        <p className="truncate font-mono text-[11px] text-muted-2">
                          {doc.mimeType} · {fmtDate(doc.createdAt)}
                        </p>
                        {doc.rejectionReason && (
                          <p className="rounded-lg bg-danger/5 px-2.5 py-1.5 text-[11px] text-danger">
                            Motif : {doc.rejectionReason}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bénéficiaires */}
          <section className="rounded-3xl border border-border bg-background p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                  <Users className="h-4 w-4" />
                </div>
                <h2 className="text-[15px] font-semibold text-foreground">Bénéficiaires</h2>
              </div>
              <span className="font-mono text-[12px] text-muted-2">
                {user.beneficiaries.length}
              </span>
            </div>

            {user.beneficiaries.length === 0 ? (
              <p className="rounded-2xl bg-surface-1 px-4 py-6 text-center text-[13px] text-muted">
                Aucun bénéficiaire enregistré.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {user.beneficiaries.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-foreground">
                        {b.firstName} {b.lastName}
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] text-muted-2">{b.phone}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[11px] font-medium uppercase text-muted">
                      {b.operator}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Transactions récentes */}
          <section className="overflow-hidden rounded-3xl border border-border bg-background">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7 sm:py-5">
              <h2 className="text-[15px] font-semibold text-foreground">
                Transactions récentes ({user.transactions.length})
              </h2>
              <Link
                href={`/admin/transactions?userId=${user.id}`}
                className="shrink-0 text-[13px] font-medium text-accent transition-opacity hover:opacity-80"
              >
                Tout voir →
              </Link>
            </div>

            {user.transactions.length === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-muted">
                Aucune transaction pour cet utilisateur.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {user.transactions.map((tx) => {
                  const statusMeta = STATUS_META[tx.status] ?? {
                    label: tx.status,
                    className: 'bg-surface-2 text-muted',
                  };
                  return (
                    <Link
                      key={tx.id}
                      href={`/admin/transactions/${tx.id}`}
                      className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-surface-1 sm:flex-row sm:items-center sm:justify-between sm:px-7"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[13px] font-medium text-foreground">
                            {tx.reference.slice(0, 8)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[12px] text-muted-2">
                          → {tx.beneficiary.firstName} {tx.beneficiary.lastName} ·{' '}
                          {fmtDate(tx.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-end sm:gap-0.5">
                        <p className="font-mono text-[14px] font-semibold tabular-nums text-foreground">
                          {fmtXof(tx.amountXof)} XOF
                        </p>
                        <p className="font-mono text-[12px] tabular-nums text-muted-2">
                          {fmtEur(tx.amountEur)} €
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </motion.div>
      </div>
    </MotionConfig>
  );
}