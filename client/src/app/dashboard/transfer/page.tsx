'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Loader2, AlertCircle, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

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
  commissionEur: string;
  netAmountEur: string;
  exchangeRate: string;
  amountXof: string;
};

export default function TransferPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState<1 | 2>(1);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loadingBenefs, setLoadingBenefs] = useState(true);

  const [amount, setAmount] = useState<string>('50');
  const [selectedBenefId, setSelectedBenefId] = useState<string>('');
  
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Charge les bénéficiaires au montage
  useEffect(() => {
    api.get('/beneficiaries')
      .then((res) => {
        const list = res.data.data;
        setBeneficiaries(list);
        if (list.length > 0) setSelectedBenefId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoadingBenefs(false));
  }, []);

  // Simulation à chaque changement de montant (debounce)
  useEffect(() => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount < 50 || numAmount > 3300) {
      setSimulation(null);
      setSimError(numAmount < 50 ? 'Minimum 50 €' : numAmount > 3300 ? 'Maximum 3 300 €' : null);
      return;
    }

    const timer = setTimeout(async () => {
      setSimulating(true);
      setSimError(null);
      try {
        const { data } = await api.post('/transactions/simulate', { amountEur: numAmount });
        setSimulation(data.data);
      } catch (err: any) {
        setSimError(err.response?.data?.message || 'Erreur de calcul');
        setSimulation(null);
      } finally {
        setSimulating(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [amount]);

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
        amountEur: Number(amount),
      });
      
      // Redirection vers FedaPay
      if (data.data.paymentUrl) {
        window.location.href = data.data.paymentUrl;
      } else {
        throw new Error('URL de paiement manquante');
      }
    } catch (err: any) {
      setPayError(err.response?.data?.message || 'Erreur lors de la création du paiement.');
      setPaying(false);
    }
  };

  const selectedBenef = beneficiaries.find(b => b.id === selectedBenefId);

  if (loadingBenefs) {
    return <div className="flex h-96 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-4 py-8 md:px-8 lg:px-10 max-w-4xl mx-auto">
        
        {/* Header avec fil d'ariane */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => router.push('/dashboard')} className="text-muted hover:text-foreground transition-colors">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Nouveau transfert</h1>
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
            
            {/* ÉTAPE 1 : Montant & Bénéficiaire */}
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
                  {/* Colonne gauche : Montant */}
                  <div>
                    <label className="mb-2 block text-[14px] font-medium">Montant à envoyer (€)</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="flex h-16 w-full rounded-2xl border border-border bg-background px-5 font-mono text-3xl font-bold tracking-tight text-foreground outline-none focus:border-accent"
                      />
                      <span className="absolute right-5 top-1/2 -translate-y-1/2 font-mono text-muted">EUR</span>
                    </div>
                    {simError && <p className="mt-2 text-[12px] text-danger">{simError}</p>}

                    <div className="mt-6 space-y-3 rounded-xl border border-border bg-background p-4">
                      <div className="flex justify-between text-[13px]">
                        <span className="text-muted">Taux appliqué</span>
                        <span className="font-mono font-medium">{simulation ? `${simulation.exchangeRate} XOF/€` : '-'}</span>
                      </div>
                      <div className="flex justify-between text-[13px]">
                        <span className="text-muted">Frais BENELYO</span>
                        <span className="font-mono font-medium">{simulation ? `- ${simulation.commissionEur} €` : '-'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Colonne droite : Bénéficiaire */}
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
                        {beneficiaries.map(b => (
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

            {/* ÉTAPE 2 : Confirmation */}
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
                    <p className="font-mono text-4xl font-bold tracking-tight mb-1">
                      {simulation.amountXof} <span className="text-lg text-muted">XOF</span>
                    </p>
                    <p className="text-[14px] text-muted">
                      à recevoir par <span className="font-medium text-foreground">{selectedBenef.firstName} {selectedBenef.lastName}</span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-background divide-y divide-border">
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Montant débité</span>
                      <span className="font-mono text-[14px] font-medium">{simulation.amountEur} €</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Frais inclus</span>
                      <span className="font-mono text-[14px] text-muted">{simulation.commissionEur} €</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Opérateur</span>
                      <span className="font-medium text-[14px]">{selectedBenef.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}</span>
                    </div>
                    <div className="flex justify-between p-4">
                      <span className="text-[13px] text-muted">Numéro</span>
                      <span className="font-mono text-[14px]">{selectedBenef.phone}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-xl bg-surface-2 p-4">
                    <ShieldCheck className="h-5 w-5 text-success shrink-0" />
                    <p className="text-[12px] text-muted leading-relaxed">
                      Vous serez redirigé vers la plateforme sécurisée FedaPay pour régler par carte bancaire. Vos fonds sont protégés.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-col gap-3">
                    <Button size="lg" className="w-full rounded-xl" onClick={handlePay} disabled={paying}>
                      {paying ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Redirection...</> : `Payer ${simulation.amountEur} €`}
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