'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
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
  return Number.isInteger(r) ? r.toString() : r.toFixed(1);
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

export default function TransferPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  // Bornes « montant envoyé »
  const MIN_SENT = settings?.minAmount ?? 50;
  const MAX_SENT = settings?.maxAmount ?? 3000;
  const cardFeeRate = settings?.cardFeeRate ?? 0.035;
  const commissionRate = settings?.commissionRate ?? 0.055;

  // ✅ Bornes converties en « total payé » (modèle B)
  const minTotal = Math.ceil((MIN_SENT / (1 - cardFeeRate)) * 100) / 100;
  const maxTotal = Math.floor((MAX_SENT / (1 - cardFeeRate)) * 100) / 100;

  const [step, setStep] = useState<1 | 2>(1);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loadingBenefs, setLoadingBenefs] = useState(true);

  // Input = TOTAL payé par carte
  const [totalInput, setTotalInput] = useState<string>('100');
  const [selectedBenefId, setSelectedBenefId] = useState<string>('');

  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/beneficiaries')
      .then((res) => {
        const list = res.data.data;
        setBeneficiaries(list);
        if (list.length > 0) setSelectedBenefId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoadingBenefs(false));
  }, []);

  // ✅ Simulation sur totalEur (modèle B)
  useEffect(() => {
    const numAmount = parseFloat(totalInput);
    if (!numAmount || numAmount < minTotal || numAmount > maxTotal) {
      setSimulation(null);
      setSimError(
        numAmount < minTotal
          ? `Minimum ${fmtEur(minTotal)} € au total`
          : numAmount > maxTotal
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
      } catch (err: any) {
        setSimError(err.response?.data?.message || 'Erreur de calcul');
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
    setPaying(true);
    setPayError(null);

    try {
      const { data } = await api.post('/transactions', {
        beneficiaryId: selectedBenefId,
        totalEur: Number(totalInput),
      });

      if (data.data.paymentUrl) {
        window.location.href = data.data.paymentUrl;
      } else {
        throw new Error('URL de paiement manquante');
      }
    } catch (err: any) {
      setPayError(
        err.response?.data?.message || 'Erreur lors de la création du paiement.'
      );
      setPaying(false);
    }
  };

  const selectedBenef = beneficiaries.find((b) => b.id === selectedBenefId);

  if (loadingBenefs) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  // ✅ Fallbacks anti-NaN
  const totalAmountEur = simulation?.totalAmountEur ?? totalInput;
  const amountEur = simulation?.amountEur ?? '0';
  const cardFeeEur = simulation?.cardFeeEur ?? '0';
  const commissionEur = simulation?.commissionEur ?? '0';
  const netAmountEur = simulation?.netAmountEur ?? '0';
  const amountXof = simulation?.amountXof ?? '0';
  const exchangeRate = simulation?.exchangeRate ?? settings?.exchangeRate ?? 650;

  const cardFeePct = Number(simulation?.cardFeeRate ?? cardFeeRate) * 100;
  const commissionPct = Number(commissionRate) * 100;

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-16 max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => router.push('/dashboard')}
              className="text-muted hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-[28px] font-semibold tracking-[-0.03em]">
              Nouveau transfert
            </h1>
          </div>

          <div className="flex items-center gap-4 text-[13px] font-medium">
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-accent' : 'text-muted'}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full ${step >= 1 ? 'bg-accent text-white' : 'bg-surface-2'}`}>1</span>
              Détails
            </div>
            <div className={`h-px w-8 ${step === 2 ? 'bg-accent' : 'bg-border'}`} />
            <div className={`flex items-center gap-2 ${step === 2 ? 'text-accent' : 'text-muted'}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full ${step === 2 ? 'bg-accent text-white' : 'bg-surface-2'}`}>2</span>
              Confirmation
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-surface-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {/* ================= ÉTAPE 1 ================= */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="p-6 md:p-10"
              >
                <div className="grid md:grid-cols-2 gap-10">
                  <div>
                    <label className="mb-2 block text-[14px] font-medium">
                      Total à payer (€)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={totalInput}
                        onChange={(e) => setTotalInput(e.target.value)}
                        className="flex h-16 w-full rounded-2xl border border-border bg-background px-5 font-mono text-3xl font-bold tracking-tight text-foreground outline-none focus:border-accent"
                      />
                      <span className="absolute right-5 top-1/2 -translate-y-1/2 font-mono text-muted">EUR</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-2">
                      Ce montant sera débité de votre carte (frais inclus). Min. {fmtEur(minTotal)} €
                    </p>
                    {simError && <p className="mt-2 text-[12px] text-danger">{simError}</p>}

                    {simulation && (
                      <div className="mt-6 space-y-2.5 rounded-xl border border-border bg-background p-4 text-[13px]">
                        <div className="flex justify-between">
                          <span className="text-muted">Total débité</span>
                          <span className="font-mono font-medium tabular-nums">
                            {fmtEur(totalAmountEur)} €
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted">
                            dont frais carte · {fmtPct(cardFeePct)} %
                          </span>
                          <span className="font-mono font-medium tabular-nums text-muted">
                            + {fmtEur(cardFeeEur)} €
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-border pt-2.5">
                          <span className="text-foreground font-semibold">Montant envoyé</span>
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
                            {fmtXof(exchangeRate)} XOF/€
                          </span>
                        </div>
                      </div>
                    )}

                    {simulation && (
                      <div className="mt-4 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                          Le bénéficiaire reçoit
                        </p>
                        <p className="mt-1 font-mono text-[24px] font-bold leading-none tracking-tight text-accent tabular-nums">
                          {fmtXof(amountXof)} <span className="text-[14px]">XOF</span>
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-[14px] font-medium">Bénéficiaire</label>
                    {beneficiaries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border p-4 text-center">
                        <p className="text-[13px] text-muted mb-2">Aucun bénéficiaire enregistré.</p>
                        <Button variant="secondary" size="sm" onClick={() => router.push('/dashboard/beneficiaries')}>
                          Ajouter un bénéficiaire
                        </Button>
                      </div>
                    ) : (
                      <select
                        value={selectedBenefId}
                        onChange={(e) => setSelectedBenefId(e.target.value)}
                        className="flex h-12 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent appearance-none"
                      >
                        {beneficiaries.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.firstName} {b.lastName} · {b.operator} ({b.phone})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="mt-10 flex justify-end">
                  <Button
                    size="lg"
                    className="rounded-xl min-w-40"
                    disabled={!simulation || simulating || !selectedBenefId}
                    onClick={handleGoToStep2}
                  >
                    Continuer <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ================= ÉTAPE 2 ================= */}
            {step === 2 && simulation && selectedBenef && (
              <motion.div
                key="step2"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="p-6 md:p-10"
              >
                {payError && (
                  <div className="mb-6 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[13px] text-danger">
                    {payError}
                  </div>
                )}

                <div className="max-w-md mx-auto">
                  <div className="text-center mb-8">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted mb-2">Récapitulatif</p>
                    <p className="font-mono text-4xl font-bold tracking-tight mb-1 tabular-nums">
                      {fmtXof(amountXof)} <span className="text-lg text-muted">XOF</span>
                    </p>
                    <p className="text-[14px] text-muted">
                      à recevoir par <span className="font-medium text-foreground">{selectedBenef.firstName} {selectedBenef.lastName}</span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-background divide-y divide-border">
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Montant envoyé</span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">{fmtEur(amountEur)} €</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">
                        Frais de service · {fmtPct(commissionPct)} %
                      </span>
                      <span className="font-mono text-[14px] text-muted tabular-nums">− {fmtEur(commissionEur)} €</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Montant converti</span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">{fmtEur(netAmountEur)} €</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Taux appliqué</span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">{fmtXof(exchangeRate)} XOF/€</span>
                    </div>

                    <div className="flex justify-between p-4 bg-surface-1/50">
                      <span className="text-[13px] text-muted">
                        Frais carte bancaire · {fmtPct(cardFeePct)} %
                      </span>
                      <span className="font-mono text-[14px] font-medium tabular-nums">+ {fmtEur(cardFeeEur)} €</span>
                    </div>
                    <div className="flex justify-between p-4 bg-accent/5">
                      <span className="text-[14px] font-semibold text-foreground">Total à payer</span>
                      <span className="font-mono text-[18px] font-bold tabular-nums text-foreground">{fmtEur(totalAmountEur)} €</span>
                    </div>

                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Opérateur</span>
                      <span className="font-medium text-[14px]">
                        {selectedBenef.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Numéro</span>
                      <span className="font-mono text-[14px]">{selectedBenef.phone}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-xl bg-surface-2 p-4">
                    <ShieldCheck className="h-5 w-5 text-success shrink-0" />
                    <p className="text-[12px] text-muted leading-relaxed">
                      Vous serez redirigé vers la page de paiement sécurisée pour régler par carte bancaire (3D Secure). Vos fonds sont protégés.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-col gap-3">
                    <Button size="lg" className="w-full rounded-xl" onClick={handlePay} disabled={paying}>
                      {paying ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Redirection...</>
                      ) : (
                        <>Payer {fmtEur(totalAmountEur)} €<ArrowRight className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                    <Button variant="ghost" size="lg" className="w-full rounded-xl" onClick={() => setStep(1)} disabled={paying}>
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