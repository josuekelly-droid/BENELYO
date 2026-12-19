'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Loader2,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type Beneficiary = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  operator: 'MTN' | 'MOOV';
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

// Préserve le préfixe obligatoire « 01 » des numéros béninois à 10 chiffres
const normalizeBeninPhone = (raw: string): string => {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+229')) return cleaned;
  if (cleaned.startsWith('00229')) return `+${cleaned.slice(2)}`;
  if (cleaned.startsWith('229') && cleaned.length >= 11) return `+${cleaned}`;
  return `+229${cleaned}`;
};

export default function BeneficiariesPage() {
  const prefersReducedMotion = useReducedMotion();

  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    operator: 'MTN' as 'MTN' | 'MOOV',
  });

  const fetchBeneficiaries = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/beneficiaries');
      setBeneficiaries(Array.isArray(res.data.data) ? (res.data.data as Beneficiary[]) : []);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Impossible de charger vos bénéficiaires.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        setIsModalOpen(false);
        setError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, saving]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const cleanPhone = normalizeBeninPhone(form.phone);
      await api.post('/beneficiaries', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: cleanPhone,
        operator: form.operator,
      });
      setIsModalOpen(false);
      setForm({ firstName: '', lastName: '', phone: '', operator: 'MTN' });
      await fetchBeneficiaries();
    } catch (err) {
      setError(getErrorMessage(err, 'Erreur lors de l’enregistrement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);
    try {
      await api.delete(`/beneficiaries/${id}`);
      setConfirmDeleteId(null);
      await fetchBeneficiaries();
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Erreur lors de la suppression.'));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement des bénéficiaires…</p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        {/* En-tête */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
              Bénéficiaires
            </h1>
            <p className="mt-1.5 text-[14px] text-muted">
              Gérez les destinataires de vos transferts vers le Bénin.
            </p>
          </div>
          <Button
            onClick={() => {
              setError(null);
              setIsModalOpen(true);
            }}
            className="self-start sm:self-auto"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouveau bénéficiaire
          </Button>
        </header>

        {/* Erreur suppression */}
        <AnimatePresence>
          {deleteError && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[13px] text-danger"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteError(null)}
                aria-label="Fermer l'alerte"
                className="rounded-lg p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Erreur chargement */}
        {loadError ? (
          <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Erreur de chargement
                </h2>
                <p className="mt-1 text-[13px] text-danger">{loadError}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={fetchBeneficiaries}
                  className="mt-4"
                >
                  Réessayer
                </Button>
              </div>
            </div>
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="rounded-3xl border border-border bg-background px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-1 text-muted-2">
              <Plus className="h-5 w-5" />
            </div>
            <h2 className="text-[16px] font-semibold text-foreground">
              Aucun bénéficiaire
            </h2>
            <p className="mt-1 mb-6 text-[13px] text-muted">
              Ajoutez votre premier destinataire pour envoyer un transfert.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setError(null);
                setIsModalOpen(true);
              }}
            >
              Ajouter un bénéficiaire
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {beneficiaries.map((benef, i) => {
              const initials =
                `${benef.firstName?.[0] ?? ''}${benef.lastName?.[0] ?? ''}`.toUpperCase() ||
                'B';
              const isConfirming = confirmDeleteId === benef.id;
              const isDeleting = deletingId === benef.id;

              return (
                <motion.article
                  key={benef.id}
                  initial={
                    prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(i * 0.04, 0.2),
                    ease: EASE_EDITORIAL,
                  }}
                  className="group flex flex-col justify-between rounded-3xl border border-border bg-background p-5 transition-colors hover:border-border-strong"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-[13px] font-semibold text-accent"
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-foreground">
                          {benef.firstName} {benef.lastName}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[12px] text-muted-2">
                          {benef.phone}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(isConfirming ? null : benef.id)
                      }
                      disabled={isDeleting}
                      aria-label={`Supprimer ${benef.firstName} ${benef.lastName}`}
                      className="shrink-0 rounded-xl p-1.5 text-muted-2 transition-colors hover:bg-danger/10 hover:text-danger sm:opacity-60 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isConfirming ? (
                    <div className="rounded-2xl border border-danger/25 bg-danger/5 p-3">
                      <p className="text-[12px] font-medium text-foreground">
                        Supprimer ce bénéficiaire ?
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDelete(benef.id)}
                          disabled={isDeleting}
                        >
                          {isDeleting && (
                            <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                          )}
                          Supprimer
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface-1 px-2.5 py-1">
                      <Phone className="h-3 w-3 text-muted" />
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {benef.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </span>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Modale d'ajout */}
        <AnimatePresence>
          {isModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!saving) {
                  setIsModalOpen(false);
                  setError(null);
                }
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-[2px]"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="beneficiary-modal-title"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.96, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 4 }}
                transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-xl"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2
                    id="beneficiary-modal-title"
                    className="text-[18px] font-semibold text-foreground"
                  >
                    Nouveau bénéficiaire
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setError(null);
                    }}
                    disabled={saving}
                    aria-label="Fermer la fenêtre"
                    className="rounded-xl p-1 text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="benef-first-name"
                        className="mb-1.5 block text-[13px] font-medium text-foreground"
                      >
                        Prénom
                      </label>
                      <input
                        id="benef-first-name"
                        type="text"
                        required
                        value={form.firstName}
                        onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="benef-last-name"
                        className="mb-1.5 block text-[13px] font-medium text-foreground"
                      >
                        Nom
                      </label>
                      <input
                        id="benef-last-name"
                        type="text"
                        required
                        value={form.lastName}
                        onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                        className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="benef-phone"
                      className="mb-1.5 block text-[13px] font-medium text-foreground"
                    >
                      Numéro Mobile Money (Bénin)
                    </label>
                    <input
                      id="benef-phone"
                      type="tel"
                      required
                      placeholder="Ex : 0197000000 ou +2290197000000"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors placeholder:font-sans placeholder:text-muted-2 focus:border-accent"
                    />
                  </div>

                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-foreground">
                      Opérateur
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['MTN', 'MOOV'] as const).map((op) => (
                        <button
                          key={op}
                          type="button"
                          aria-pressed={form.operator === op}
                          onClick={() => setForm({ ...form, operator: op })}
                          className={`flex h-11 items-center justify-center rounded-xl border text-[14px] font-medium transition-colors ${
                            form.operator === op
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border bg-background text-muted hover:border-border-strong hover:text-foreground'
                          }`}
                        >
                          {op === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button type="submit" size="lg" className="w-full" disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Enregistrer'
                      )}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}