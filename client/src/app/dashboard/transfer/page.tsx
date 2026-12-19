'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { usePublicSettings } from '@/hooks/usePublicSettings';

const EASE = [0.22, 1, 0.36, 1] as const;

type Beneficiary = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  operator: 'MTN' | 'MOOV';
};

type Simulation = {
  amountEur: string;
  totalAmountEur?: string;
  cardFeeRate?: string;
  cardFeeEur?: string;
  commissionEur: string;
  netAmountEur: string;
  exchangeRate: string;
  grossAmountXof?: string;
  amountXof: string;
};

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtEur = (n?: string | number | null) => {
  const val = Number(n);
  return Number.isFinite(val)
    ? val.toLocaleString('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : '0,00';
};

const fmtXof = (n?: string | number | null) => {
  const val = Number(n);
  return Number.isFinite(val) ? Math.round(val).toLocaleString('fr-FR') : '0';
};

const fmtRate = (n?: string | number | null) => {
  const val = Number(n);
  return Number.isFinite(val)
    ? val.toLocaleString('fr-FR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })
    : '—';
};

export default function TransferPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const [step, setStep] = useState<1 | 2>(1);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loadingBenefs, setLoadingBenefs] = useState(true);

  const [totalInput, setTotalInput] = useState<string>('');
  const [selectedBenefId, setSelectedBenefId] = useState<string>('');

  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Bornes calculées exclusivement depuis les settings de la base
  const minTotal = settings
    ? Math.ceil((settings.minAmount / (1 - settings.cardFeeRate)) * 100) / 100
    : null;
  const maxTotal = settings
    ? Math.floor((settings.maxAmount / (1 - settings.cardFeeRate)) * 100) / 100
    : null;

  // Initialise le champ au minimum légal dès réception des settings
  useEffect(() => {
    if (minTotal !== null && totalInput === '') {
      setTotalInput(String(Math.ceil(minTotal)));
    }
  }, [minTotal, totalInput]);

  useEffect(() => {
    api
      .get('/beneficiaries')
      .then((res) => {
        const list: Beneficiary[] = res.data.data ?? [];
        setBeneficiaries(list);
        if (list.length > 0) setSelectedBenefId(list[0].id);
      })
      .catch(() => setBeneficiaries([]))
      .finally(() => setLoadingBenefs(false));
  }, []);

  // Simulation sur totalEur (Modèle B backend)
  useEffect(() => {
    if (minTotal === null || maxTotal === null) return;

    const numAmount = Number.parseFloat(totalInput.replace(',', '.'));
    if (!Number.isFinite(numAmount) || numAmount < minTotal || numAmount > maxTotal) {
      setSimulation(null);
      setSimError(
        Number.isFinite(numAmount) && numAmount > 0 && numAmount < minTotal
          ? `Minimum ${fmtEur(minTotal)} € au total`
          : Number.isFinite(numAmount) && numAmount > maxTotal
            ? `Maximum ${fmtEur(maxTotal)} € au total`
            : null
      );
      return;
    }

    const timer = setTimeout(async () => {
      setSimulating(true);
      setSimError(null);
      try {
        const { data } = await api.post('/transactions/simulate', {
          totalEur: numAmount,
        });
        setSimulation(data.data);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Erreur de calcul';
        setSimError(message);
        setSimulation(null);
      } finally {
        setSimulating(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [totalInput, minTotal, maxTotal]);

  const handleGoToStep2 = () => {
    if (!simulation || !selectedBenefId) return;
    setStep(2);
  };

  const handlePay = async () => {
    if (!simulation || !selectedBenefId) return;
    const numAmount = Number.parseFloat(totalInput.replace(',', '.'));
    if (!Number.isFinite(numAmount)) return;

    setPaying(true);
    setPayError(null);

    try {
      const { data } = await api.post('/transactions', {
        beneficiaryId: selectedBenefId,
        totalEur: numAmount,
      });

      if (data.data.paymentUrl) {
        window.location.href = data.data.paymentUrl;
      } else {
        throw new Error('URL de paiement manquante');
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur lors de la création du paiement.';
      setPayError(message);
      setPaying(false);
    }
  };

  const selectedBenef = beneficiaries.find((b) => b.id === selectedBenefId);

  if (loadingBenefs || settings === null) {
    return (
      <div className="flex h-96 items-center justify-center" role="status" aria-label="Chargement">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (settings === undefined || minTotal === null || maxTotal === null) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16">
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-6 text-center">
          <AlertCircle className="mx-auto mb-3 h-6 w-6 text-danger" />
          <p className="text-[15px] font-medium text-foreground">
            Impossible de charger les tarifs en vigueur.
          </p>
          <p className="mt-1 text-[13px] text-muted">
            Par sécurité, les transferts sont suspendus tant que les paramètres de la base ne sont pas accessibles.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4 rounded-xl"
            onClick={() => window.location.reload()}
          >
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  const totalAmountEur = simulation?.totalAmountEur ?? totalInput;
  const amountEur = simulation?.amountEur ?? '0';
  const cardFeeEur = simulation?.cardFeeEur ?? '0';
  const commissionEur = simulation?.commissionEur ?? '0';
  const netAmountEur = simulation?.netAmountEur ?? '0';
  const amountXof = simulation?.amountXof ?? '0';
  const exchangeRate = simulation?.exchangeRate ?? settings.exchangeRate;

  const cardFeePct = Number(simulation?.cardFeeRate ?? settings.cardFeeRate) * 100;
  const commissionPct = settings.commissionRate * 100;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 md:px-10 lg:py-14">
        <div className="mb-8">
          <div className="mb-6 flex items-center gap-3">
            <button
              type="button"
              aria-label="Retour au tableau de bord"
              onClick={() => router.push('/dashboard')}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] sm:text-[28px]">
              Nouveau transfert
            </h1>
          </div>

          <div className="flex items-center gap-4 text-[13px] font-medium">
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-accent' : 'text-muted'}`}>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                  step >= 1 ? 'bg-accent text-white' : 'bg-surface-2'
                }`}
              >
                1
              </span>
              Détails
            </div>
            <div className={`h-px w-8 ${step === 2 ? 'bg-accent' : 'bg-border'}`} />
            <div className={`flex items-center gap-2 ${step === 2 ? 'text-accent' : 'text-muted'}`}>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                  step === 2 ? 'bg-accent text-white' : 'bg-surface-2'
                }`}
              >
                2
              </span>
              Confirmation
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-border bg-surface-1">
          <AnimatePresence mode="wait">
            {/* ================= ÉTAPE 1 ================= */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="p-5 sm:p-8 md:p-10"
              >
                <div className="grid gap-8 md:grid-cols-2 md:gap-10">
                  <div>
                    <label htmlFor="transfer-total" className="mb-2 block text-[14px] font-medium">
                      Total à payer (€)
                    </label>
                    <div className="relative">
                      <input
                        id="transfer-total"
                        type="number"
                        min={minTotal}
                        max={maxTotal}
                        step="any"
                        value={totalInput}
                        onChange={(e) => setTotalInput(e.target.value)}
                        className="flex h-16 w-full rounded-2xl border border-border bg-background px-5 pr-16 font-mono text-3xl font-bold tracking-tight tabular-nums text-foreground outline-none transition-colors focus:border-accent"
                      />
                      <span className="absolute right-5 top-1/2 -translate-y-1/2 font-mono text-[13px] font-semibold text-muted">
                        EUR
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-2">
                      Ce montant sera débité de votre carte (frais inclus). Min.{' '}
                      {fmtEur(minTotal)} € · Max. {fmtEur(maxTotal)} €
                    </p>
                    {simError && <p className="mt-2 text-[12px] text-danger">{simError}</p>}

                    {simulating && !simulation && (
                      <div className="mt-6 flex items-center gap-2 text-[12px] text-muted">
                        <Loader2 className="h-4 w-4 animate-spin text-accent" />
                        Calcul en cours…
                      </div>
                    )}

                    {simulation && (
                      <>
                        <div className="mt-6 space-y-2.5 rounded-2xl border border-border bg-background p-4 text-[13px]">
                          <div className="flex justify-between">
                            <span className="text-muted">Total débité</span>
                            <span className="font-mono font-medium tabular-nums">
                              {fmtEur(totalAmountEur)} €
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted">
                              Frais carte · {fmtPct(cardFeePct)} %
                            </span>
                            <span className="font-mono font-medium tabular-nums text-muted">
                              − {fmtEur(cardFeeEur)} €
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-border pt-2.5">
                            <span className="font-semibold text-foreground">Montant envoyé</span>
                            <span className="font-mono font-bold tabular-nums text-foreground">
                              {fmtEur(amountEur)} €
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted">
                              Frais de service · {fmtPct(commissionPct)} %
                            </span>
                            <span className="font-mono font-medium tabular-nums text-muted">
                              − {fmtEur(commissionEur)} €
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted">Montant converti</span>
                            <span className="font-mono font-medium tabular-nums">
                              {fmtEur(netAmountEur)} €
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted">Taux appliqué</span>
                            <span className="font-mono font-medium tabular-nums">
                              {fmtRate(exchangeRate)} XOF/€
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 rounded-2xl border border-accent/20 bg-accent/[0.06] px-4 py-3.5">
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                            Le bénéficiaire reçoit
                          </p>
                          <p className="mt-1 font-mono text-[24px] font-bold leading-none tracking-tight tabular-nums text-accent">
                            {fmtXof(amountXof)} <span className="text-[14px]">XOF</span>
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <div>
                    <label htmlFor="transfer-benef" className="mb-2 block text-[14px] font-medium">
                      Bénéficiaire
                    </label>
                    {beneficiaries.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border bg-background p-6 text-center">
                        <p className="mb-3 text-[13px] text-muted">Aucun bénéficiaire enregistré.</p>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-xl"
                          onClick={() => router.push('/dashboard/beneficiaries')}
                        >
                          Ajouter un bénéficiaire
                        </Button>
                      </div>
                    ) : (
                      <select
                        id="transfer-benef"
                        value={selectedBenefId}
                        onChange={(e) => setSelectedBenefId(e.target.value)}
                        className="flex h-12 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none transition-colors focus:border-accent"
                      >
                        {beneficiaries.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.firstName} {b.lastName} · {b.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'} ({b.phone})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="mt-10 flex justify-end">
                  <Button
                    size="lg"
                    className="min-w-40 rounded-xl"
                    disabled={!simulation || simulating || !selectedBenefId}
                    onClick={handleGoToStep2}
                  >
                    Continuer <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ================= ÉTAPE 2 ================= */}
            {step === 2 && simulation && selectedBenef && (
              <motion.div
                key="step2"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="p-5 sm:p-8 md:p-10"
              >
                {payError && (
                  <div className="mb-6 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[13px] text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{payError}</span>
                  </div>
                )}

                <div className="mx-auto max-w-md">
                  <div className="mb-8 text-center">
                    <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                      Récapitulatif
                    </p>
                    <p className="mb-1 font-mono text-4xl font-bold tracking-tight tabular-nums text-foreground">
                      {fmtXof(amountXof)} <span className="text-lg text-muted">XOF</span>
                    </p>
                    <p className="text-[14px] text-muted">
                      à recevoir par{' '}
                      <span className="font-medium text-foreground">
                        {selectedBenef.firstName} {selectedBenef.lastName}
                      </span>
                    </p>
                  </div>

                  <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                    <div className="flex justify-between bg-accent/[0.06] p-4">
                      <span className="text-[14px] font-semibold text-foreground">Total à payer</span>
                      <span className="font-mono text-[18px] font-bold tabular-nums text-foreground">
                        {fmtEur(totalAmountEur)} €
                      </span>
                    </div>
                    <div className="flex justify-between bg-surface-1/50 p-4">
                      <span className="text-[13px] text-muted">
                        Frais carte bancaire · {fmtPct(cardFeePct)} %
                      </span>
                      <span className="font-mono text-[14px] font-medium tabular-nums text-muted">
                        − {fmtEur(cardFeeEur)} €
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] font-semibold text-foreground">Montant envoyé</span>
                      <span className="font-mono text-[14px] font-bold tabular-nums text-foreground">
                        {fmtEur(amountEur)} €
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">
                        Frais de service · {fmtPct(commissionPct)} %
                      </span>
                      <span className="font-mono text-[14px] tabular-nums text-muted">
                        − {fmtEur(commissionEur)} €
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Montant converti</span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">
                        {fmtEur(netAmountEur)} €
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Taux appliqué</span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">
                        {fmtRate(exchangeRate)} XOF/€
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Opérateur</span>
                      <span className="text-[14px] font-medium">
                        {selectedBenef.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Numéro</span>
                      <span className="font-mono text-[14px]">{selectedBenef.phone}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-2xl bg-surface-2 p-4">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
                    <p className="text-[12px] leading-relaxed text-muted">
                      Vous serez redirigé vers la page de paiement sécurisée pour régler par carte
                      bancaire (3D Secure). Vos fonds sont protégés.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-col gap-3">
                    <Button
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={handlePay}
                      disabled={paying}
                    >
                      {paying ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Redirection…
                        </>
                      ) : (
                        <>
                          Payer {fmtEur(totalAmountEur)} €
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="lg"
                      className="w-full rounded-xl"
                      onClick={() => setStep(1)}
                      disabled={paying}
                    >
                      Modifier
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}