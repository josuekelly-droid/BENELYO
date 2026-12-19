'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileImage,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type KycDocument = {
  id: string;
  type: string;
  mimeType?: string;
  sizeBytes?: number;
};

type PendingKycUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string | null;
  postalCode?: string | null;
  city?: string | null;
  country?: string | null;
  dateOfBirth?: string | null;
  kycSubmittedAt?: string | null;
  kycDocuments: KycDocument[];
};

type Feedback = {
  tone: 'success' | 'error';
  message: string;
} | null;

const REJECT_PRESETS = [
  'Document illisible ou flou',
  'Pièce d’identité expirée',
  'Informations non concordantes',
  'Document incomplet ou tronqué',
];

const DOC_LABELS: Record<string, string> = {
  ID_FRONT: 'Pièce d’identité (recto)',
  ID_BACK: 'Pièce d’identité (verso)',
  SELFIE: 'Selfie',
  PASSPORT: 'Passeport',
  PROOF_OF_ADDRESS: 'Justificatif de domicile',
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

const fmtDate = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const fmtDateTime = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function AdminKycPage() {
  const prefersReducedMotion = useReducedMotion();

  const [users, setUsers] = useState<PendingKycUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const fetchPending = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const { data } = await api.get('/kyc/admin/pending');
      setUsers(Array.isArray(data.data) ? (data.data as PendingKycUser[]) : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger les demandes KYC.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleApprove = async (user: PendingKycUser) => {
    setProcessingId(user.id);
    setFeedback(null);
    try {
      await api.post(`/kyc/admin/${user.id}/approve`);
      setApprovingId(null);
      setFeedback({
        tone: 'success',
        message: `KYC de ${user.firstName} ${user.lastName} approuvé.`,
      });
      await fetchPending(true);
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getErrorMessage(err, 'Erreur lors de l’approbation.'),
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (user: PendingKycUser) => {
    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setRejectError('Indiquez un motif de rejet d’au moins 5 caractères.');
      return;
    }

    setProcessingId(user.id);
    setRejectError(null);
    setFeedback(null);
    try {
      await api.post(`/kyc/admin/${user.id}/reject`, { reason: trimmed });
      setRejectingId(null);
      setRejectReason('');
      setFeedback({
        tone: 'success',
        message: `KYC de ${user.firstName} ${user.lastName} rejeté.`,
      });
      await fetchPending(true);
    } catch (err) {
      setRejectError(getErrorMessage(err, 'Erreur lors du rejet.'));
    } finally {
      setProcessingId(null);
    }
  };

  const viewDocument = async (docId: string) => {
    setOpeningDocId(docId);
    setFeedback(null);
    try {
      const response = await api.get(`/kyc/admin/${docId}/file`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) {
        setFeedback({
          tone: 'error',
          message: 'Ouverture bloquée par le navigateur. Autorisez les pop-ups pour consulter le document.',
        });
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getErrorMessage(err, 'Impossible d’ouvrir le document.'),
      });
    } finally {
      setOpeningDocId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement des demandes KYC…</p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
                Demandes KYC
              </h1>
              <span className="inline-flex items-center rounded-full border border-warning/25 bg-warning/10 px-2.5 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-warning">
                {users.length} en attente
              </span>
            </div>
            <p className="mt-1.5 text-[14px] text-muted">
              Vérifiez l’identité et les justificatifs avant d’autoriser les transferts.
            </p>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => fetchPending(true)}
            disabled={refreshing}
            className="self-start sm:self-auto"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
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
              className={`mb-6 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] ${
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

        {/* Erreur de chargement */}
        {error ? (
          <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Erreur de chargement
                </h2>
                <p className="mt-1 text-[14px] text-danger">{error}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchPending()}
                  className="mt-4"
                >
                  Réessayer
                </Button>
              </div>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-background px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 text-success">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-[16px] font-semibold text-foreground">
              File KYC à jour
            </h2>
            <p className="mt-1 max-w-sm text-[13px] text-muted">
              Aucune demande de vérification d’identité n’est actuellement en attente.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {users.map((user, idx) => {
              const initials =
                `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
              const birthDate = fmtDate(user.dateOfBirth);
              const submittedAt = fmtDateTime(user.kycSubmittedAt);
              const fullAddress = [
                user.address,
                [user.postalCode, user.city].filter(Boolean).join(' '),
                user.country,
              ]
                .filter(Boolean)
                .join(', ');
              const isBusy = processingId === user.id;
              const isRejecting = rejectingId === user.id;
              const isApproving = approvingId === user.id;

              return (
                <motion.article
                  key={user.id}
                  initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.04, 0.2),
                    ease: EASE_EDITORIAL,
                  }}
                  className="rounded-3xl border border-border bg-background p-5 sm:p-7"
                >
                  {/* En-tête de la carte */}
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <div
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-[14px] font-semibold text-foreground"
                      >
                        {initials}
                      </div>

                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                            {user.firstName} {user.lastName}
                          </h2>
                          <Link
                            href={`/admin/users/${user.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-surface-1 px-2 py-0.5 text-[11px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                          >
                            Profil
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted">
                          <span className="inline-flex items-center gap-1.5 break-all">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                            {user.email}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                            {user.phone}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted-2">
                          {fullAddress && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {fullAddress}
                            </span>
                          )}
                          {birthDate && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              Né(e) le {birthDate}
                            </span>
                          )}
                          {submittedAt && <span>Soumis le {submittedAt}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Boutons d'action */}
                    <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
                      <Button
                        size="sm"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectError(null);
                          setApprovingId(isApproving ? null : user.id);
                        }}
                        disabled={isBusy}
                        className="w-full sm:w-auto"
                      >
                        <Check className="mr-1.5 h-3.5 w-3.5" />
                        Approuver
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setApprovingId(null);
                          setRejectError(null);
                          if (isRejecting) {
                            setRejectingId(null);
                          } else {
                            setRejectingId(user.id);
                            setRejectReason('');
                          }
                        }}
                        disabled={isBusy}
                        className="w-full sm:w-auto"
                      >
                        <X className="mr-1.5 h-3.5 w-3.5" />
                        Rejeter
                      </Button>
                    </div>
                  </div>

                  {/* Confirmation d'approbation inline */}
                  <AnimatePresence>
                    {isApproving && (
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        className="mt-5 rounded-2xl border border-success/25 bg-success/5 p-4"
                      >
                        <p className="text-[13px] font-medium text-foreground">
                          Confirmer l’approbation du dossier KYC de{' '}
                          <span className="font-semibold">
                            {user.firstName} {user.lastName}
                          </span>{' '}
                          ?
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleApprove(user)}
                            disabled={isBusy}
                          >
                            {isBusy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                            Confirmer l’approbation
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setApprovingId(null)}
                            disabled={isBusy}
                          >
                            Annuler
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Formulaire de rejet inline */}
                  <AnimatePresence>
                    {isRejecting && (
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        className="mt-5 space-y-3 rounded-2xl border border-danger/25 bg-danger/5 p-4"
                      >
                        <label
                          htmlFor={`reject-reason-${user.id}`}
                          className="block text-[13px] font-medium text-foreground"
                        >
                          Motif du rejet (envoyé à l’utilisateur)
                        </label>

                        <div className="flex flex-wrap gap-1.5">
                          {REJECT_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setRejectReason(preset);
                                setRejectError(null);
                              }}
                              className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:border-danger/40 hover:text-foreground"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>

                        <textarea
                          id={`reject-reason-${user.id}`}
                          rows={2}
                          placeholder="Précisez la raison du rejet (min. 5 caractères)…"
                          value={rejectReason}
                          onChange={(e) => {
                            setRejectReason(e.target.value);
                            if (rejectError) setRejectError(null);
                          }}
                          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-2 focus:border-danger"
                        />

                        {rejectError && (
                          <p className="text-[12px] font-medium text-danger">{rejectError}</p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleReject(user)}
                            disabled={isBusy}
                          >
                            {isBusy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                            Confirmer le rejet
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason('');
                              setRejectError(null);
                            }}
                            disabled={isBusy}
                          >
                            Annuler
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Documents */}
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="mb-3 text-[12px] font-medium text-muted">
                      Documents transmis ({user.kycDocuments.length})
                    </p>
                    {user.kycDocuments.length === 0 ? (
                      <p className="text-[12px] text-muted-2">Aucun document attaché.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        {user.kycDocuments.map((doc) => {
                          const isOpening = openingDocId === doc.id;
                          return (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => viewDocument(doc.id)}
                              disabled={isOpening}
                              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-1 px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-background disabled:opacity-60"
                            >
                              {isOpening ? (
                                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                              ) : (
                                <FileImage className="h-4 w-4 text-accent" />
                              )}
                              <span>{DOC_LABELS[doc.type] ?? doc.type.replaceAll('_', ' ')}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}