'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Loader2,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type SettingsApi = {
  exchangeRate: string | number;
  commissionRate: string | number;
  cardFeeRate: string | number;
  minAmount: string | number;
  maxAmount: string | number;
};

type SettingsForm = {
  exchangeRate: string;
  commissionRate: string;
  cardFeeRate: string;
  minAmount: string;
  maxAmount: string;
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

const toForm = (data: SettingsApi): SettingsForm => ({
  exchangeRate: String(Number(data.exchangeRate)),
  commissionRate: String(Math.round(Number(data.commissionRate) * 10000) / 100),
  cardFeeRate: String(Math.round(Number(data.cardFeeRate) * 10000) / 100),
  minAmount: String(Number(data.minAmount)),
  maxAmount: String(Number(data.maxAmount)),
});

const parseInput = (value: string): number => {
  const n = Number(value.trim().replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const fmtEur = (n: number) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtXof = (n: number) => Math.floor(n).toLocaleString('fr-FR');

const fmtPct = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? r.toString() : r.toString().replace('.', ',');
};

export default function AdminSettingsPage() {
  const prefersReducedMotion = useReducedMotion();

  const [savedForm, setSavedForm] = useState<SettingsForm | null>(null);
  const [form, setForm] = useState<SettingsForm>({
    exchangeRate: '',
    commissionRate: '',
    cardFeeRate: '',
    minAmount: '',
    maxAmount: '',
  });
  const [previewTotal, setPreviewTotal] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/admin/settings');
      const nextForm = toForm(res.data.data as SettingsApi);
      setSavedForm(nextForm);
      setForm(nextForm);
      setPreviewTotal(Number(nextForm.minAmount) || null);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Impossible de charger les paramètres.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const parsed = useMemo(() => {
    const exchangeRate = parseInput(form.exchangeRate);
    const commissionPct = parseInput(form.commissionRate);
    const cardFeePct = parseInput(form.cardFeeRate);
    const minAmount = parseInput(form.minAmount);
    const maxAmount = parseInput(form.maxAmount);
    return { exchangeRate, commissionPct, cardFeePct, minAmount, maxAmount };
  }, [form]);

  const validationError = useMemo(() => {
    const { exchangeRate, commissionPct, cardFeePct, minAmount, maxAmount } = parsed;
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      return 'Le taux de change doit être supérieur à 0.';
    }
    if (!Number.isFinite(commissionPct) || commissionPct < 0 || commissionPct >= 50) {
      return 'Les frais de service doivent être compris entre 0 % et 50 %.';
    }
    if (!Number.isFinite(cardFeePct) || cardFeePct < 0 || cardFeePct >= 50) {
      return 'Les frais carte doivent être compris entre 0 % et 50 %.';
    }
    if (!Number.isFinite(minAmount) || minAmount <= 0) {
      return 'Le montant minimum doit être supérieur à 0 €.';
    }
    if (!Number.isFinite(maxAmount) || maxAmount < minAmount) {
      return 'Le montant maximum doit être supérieur ou égal au minimum.';
    }
    return null;
  }, [parsed]);

  const isDirty = useMemo(() => {
    if (!savedForm) return false;
    return (
      form.exchangeRate !== savedForm.exchangeRate ||
      form.commissionRate !== savedForm.commissionRate ||
      form.cardFeeRate !== savedForm.cardFeeRate ||
      form.minAmount !== savedForm.minAmount ||
      form.maxAmount !== savedForm.maxAmount
    );
  }, [form, savedForm]);

  // Calcul exact Modèle B (aligné sur le backend et le simulateur client)
  const preview = useMemo(() => {
    if (validationError) return null;
    const total =
      previewTotal !== null && Number.isFinite(previewTotal) && previewTotal > 0
        ? previewTotal
        : parsed.maxAmount;
    const cardFeeRate = parsed.cardFeePct / 100;
    const commissionRate = parsed.commissionPct / 100;

    const amountSent = Math.floor(total * (1 - cardFeeRate) * 100) / 100;
    const cardFee = Math.round((total - amountSent) * 100) / 100;
    const commission = Math.round(amountSent * commissionRate * 100) / 100;
    const net = Math.round((amountSent - commission) * 100) / 100;
    const received = Math.floor(net * parsed.exchangeRate);

    return {
      total,
      cardFee,
      amountSent,
      commission,
      net,
      received,
    };
  }, [parsed, previewTotal, validationError]);

  const handleReset = () => {
    if (!savedForm) return;
    setForm(savedForm);
    setError(null);
    setConfirmOpen(false);
  };

  const handleSave = async () => {
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSuccess(false);
    setSaving(true);
    try {
      const payload = {
        exchangeRate: parsed.exchangeRate,
        commissionRate: parsed.commissionPct / 100,
        cardFeeRate: parsed.cardFeePct / 100,
        minAmount: parsed.minAmount,
        maxAmount: parsed.maxAmount,
      };
      await api.put('/admin/settings', payload);
      const updated = toForm(payload);
      setSavedForm(updated);
      setForm(updated);
      setConfirmOpen(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      setError(getErrorMessage(err, 'Erreur lors de la sauvegarde.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (validationError) {
      setError(validationError);
      return;
    }
    setConfirmOpen(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement des paramètres…</p>
      </div>
    );
  }

  if (loadError || !savedForm) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-6 md:px-10 lg:px-12">
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible de charger les paramètres
              </h1>
              <p className="mt-1 text-[14px] text-danger">
                {loadError || 'Erreur inconnue.'}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={fetchSettings}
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6 md:px-10 md:py-10 lg:px-12 xl:py-12">
        <header className="mb-8">
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
            Paramètres financiers
          </h1>
          <p className="mt-1.5 max-w-2xl text-[14px] text-muted">
            Taux de change, frais et limites globales enregistrés en base. Les modifications
            s&apos;appliquent uniquement aux futures transactions.
          </p>
        </header>

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start"
        >
          {/* Formulaire */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-3xl border border-border bg-background p-5 sm:p-7"
          >
            <div className="flex items-center gap-2.5 border-b border-border pb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Règles de tarification
              </h2>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  role="alert"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[13px] text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {success && (
                <motion.div
                  role="status"
                  aria-live="polite"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex items-center gap-2.5 rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-[13px] text-success"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  Paramètres enregistrés et actifs pour les prochains transferts.
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label
                htmlFor="settings-exchange-rate"
                className="mb-2 block text-[13px] font-medium text-foreground"
              >
                Taux de change (XOF / €)
              </label>
              <input
                id="settings-exchange-rate"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.exchangeRate}
                onChange={(e) => {
                  setForm({ ...form, exchangeRate: e.target.value });
                  setConfirmOpen(false);
                }}
                className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
              />
              <p className="mt-1.5 text-[12px] text-muted-2">
                {Number.isFinite(parsed.exchangeRate) && parsed.exchangeRate > 0
                  ? `1 € = ${parsed.exchangeRate.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} XOF (verrouillé à chaque transaction)`
                  : 'Saisissez un taux positif.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-commission-rate"
                  className="mb-2 block text-[13px] font-medium text-foreground"
                >
                  Frais de service (%)
                </label>
                <input
                  id="settings-commission-rate"
                  type="number"
                  step="0.01"
                  required
                  min="0"
                  max="49.99"
                  value={form.commissionRate}
                  onChange={(e) => {
                    setForm({ ...form, commissionRate: e.target.value });
                    setConfirmOpen(false);
                  }}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                />
                <p className="mt-1.5 text-[12px] text-muted-2">Marge BENELYO</p>
              </div>

              <div>
                <label
                  htmlFor="settings-card-fee-rate"
                  className="mb-2 block text-[13px] font-medium text-foreground"
                >
                  Frais carte bancaire (%)
                </label>
                <input
                  id="settings-card-fee-rate"
                  type="number"
                  step="0.01"
                  required
                  min="0"
                  max="49.99"
                  value={form.cardFeeRate}
                  onChange={(e) => {
                    setForm({ ...form, cardFeeRate: e.target.value });
                    setConfirmOpen(false);
                  }}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                />
                <p className="mt-1.5 text-[12px] text-muted-2">Coût réseau carte</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-min-amount"
                  className="mb-2 block text-[13px] font-medium text-foreground"
                >
                  Montant minimum (€)
                </label>
                <input
                  id="settings-min-amount"
                  type="number"
                  step="1"
                  required
                  min="1"
                  value={form.minAmount}
                  onChange={(e) => {
                    setForm({ ...form, minAmount: e.target.value });
                    setConfirmOpen(false);
                  }}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-max-amount"
                  className="mb-2 block text-[13px] font-medium text-foreground"
                >
                  Montant maximum (€)
                </label>
                <input
                  id="settings-max-amount"
                  type="number"
                  step="1"
                  required
                  min="1"
                  value={form.maxAmount}
                  onChange={(e) => {
                    setForm({ ...form, maxAmount: e.target.value });
                    setConfirmOpen(false);
                  }}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                />
              </div>
            </div>

            {/* Confirmation inline avant sauvegarde */}
            <AnimatePresence>
              {confirmOpen && (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="rounded-2xl border border-warning/30 bg-warning/5 p-4"
                >
                  <p className="text-[13px] font-medium text-foreground">
                    Appliquer ces nouveaux paramètres financiers à toutes les futures
                    transactions ?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Confirmer et enregistrer
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmOpen(false)}
                      disabled={saving}
                    >
                      Annuler
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={!isDirty || saving}
                className="w-full sm:w-auto"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Réinitialiser
              </Button>
              <Button
                type="submit"
                disabled={!isDirty || saving || Boolean(validationError)}
                className="w-full sm:w-auto"
              >
                <Save className="mr-2 h-4 w-4" />
                Enregistrer
              </Button>
            </div>
          </form>

          {/* Aperçu en direct (Modèle B) */}
          <aside className="rounded-3xl border border-border bg-surface-1 p-5 sm:p-6 lg:sticky lg:top-8">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-2">
                Aperçu calcul (Modèle B)
              </p>
              {isDirty && (
                <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning">
                  Non enregistré
                </span>
              )}
            </div>

            {!validationError && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTotal(parsed.minAmount)}
                  className={`rounded-full border px-3 py-1 font-mono text-[12px] transition-colors ${
                    preview?.total === parsed.minAmount
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-background text-muted hover:text-foreground'
                  }`}
                >
                  Min · {parsed.minAmount} €
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTotal(parsed.maxAmount)}
                  className={`rounded-full border px-3 py-1 font-mono text-[12px] transition-colors ${
                    preview?.total === parsed.maxAmount
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-background text-muted hover:text-foreground'
                  }`}
                >
                  Max · {parsed.maxAmount} €
                </button>
              </div>
            )}

            {!preview ? (
              <p className="mt-5 rounded-2xl bg-background px-4 py-6 text-center text-[13px] text-muted">
                Corrigez les valeurs pour afficher l’aperçu.
              </p>
            ) : (
              <div className="mt-5 space-y-3 rounded-2xl border border-border bg-background p-4 font-mono text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Total débité carte</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {fmtEur(preview.total)} €
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">
                    − Frais carte ({fmtPct(parsed.cardFeePct)} %)
                  </span>
                  <span className="tabular-nums text-muted">
                    {fmtEur(preview.cardFee)} €
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2.5">
                  <span className="text-muted">Montant envoyé</span>
                  <span className="tabular-nums text-foreground">
                    {fmtEur(preview.amountSent)} €
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">
                    − Frais service ({fmtPct(parsed.commissionPct)} %)
                  </span>
                  <span className="tabular-nums text-muted">
                    {fmtEur(preview.commission)} €
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Net converti</span>
                  <span className="tabular-nums text-foreground">
                    {fmtEur(preview.net)} €
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Taux appliqué</span>
                  <span className="tabular-nums text-muted">
                    1 € = {parsed.exchangeRate.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} XOF
                  </span>
                </div>

                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="font-sans text-[13px] font-semibold text-foreground">
                    Reçu au Bénin
                  </span>
                  <span className="text-[17px] font-bold tabular-nums text-accent">
                    {fmtXof(preview.received)} XOF
                  </span>
                </div>
              </div>
            )}
          </aside>
        </motion.div>
      </div>
    </MotionConfig>
  );
}