'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useSimulation } from '@/hooks/useSimulation';
import { usePublicSettings } from '@/hooks/usePublicSettings';

type Operator = 'MTN MoMo' | 'Moov Money';

export function Simulator() {
  // ✅ Limites dynamiques depuis la DB
  const settings = usePublicSettings();
  const MIN_AMOUNT = settings?.minAmount ?? 50;
  const MAX_AMOUNT = settings?.maxAmount ?? 3000;

  const [amountInput, setAmountInput] = useState('50');
  const [operator, setOperator] = useState<Operator>('MTN MoMo');

  const parsedAmount = Number.parseFloat(amountInput.replace(',', '.'));
  const isBelowMin = Number.isFinite(parsedAmount) && parsedAmount < MIN_AMOUNT;
  const isAboveMax = Number.isFinite(parsedAmount) && parsedAmount > MAX_AMOUNT;
  const isInvalid =
    !Number.isFinite(parsedAmount) || isBelowMin || isAboveMax;

  // On n'appelle le backend QUE si le montant est valide
  const { data: simulation, loading, error } = useSimulation(
    isInvalid ? null : parsedAmount
  );

  const formatEur = (val: string | number) =>
    Number(val).toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const formatXof = (val: string | number) =>
    Math.round(Number(val)).toLocaleString('fr-FR');

  // URL de redirection avec contexte préservé
  const registerHref = `/register?amount=${parsedAmount || 0}&operator=${operator.replace(' ', '_')}`;

  return (
    <div className="mt-8 rounded-3xl border border-border bg-surface-1 p-6 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)] md:p-7">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          Simulateur instantané
        </span>
        <span className="rounded-full bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
          {simulation
            ? `1 € = ${formatXof(simulation.exchangeRate)} XOF`
            : 'Calcul live'}
        </span>
      </div>

      {/* Input montant */}
      <label htmlFor="sim-amount" className="mb-2 block text-[12px] font-medium text-muted">
        Vous envoyez (min. {MIN_AMOUNT} €)
      </label>
      <div
        className={`flex items-center justify-between rounded-2xl border bg-background px-4 py-3 transition-colors ${
          isInvalid ? 'border-danger/60' : 'border-border focus-within:border-accent'
        }`}
      >
        <input
          id="sim-amount"
          type="number"
          min={MIN_AMOUNT}
          max={MAX_AMOUNT}
          step={10}
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          className="w-full bg-transparent font-mono text-[24px] font-bold tracking-tight text-foreground outline-none"
          aria-invalid={isInvalid}
          aria-describedby="sim-error"
        />
        <span className="ml-3 rounded-lg bg-surface-1 px-2.5 py-1 font-mono text-[12px] font-semibold text-foreground">
          EUR
        </span>
      </div>

      {/* Message d'erreur (validation locale) */}
      {isInvalid && Number.isFinite(parsedAmount) && parsedAmount > 0 && (
        <p id="sim-error" className="mt-2 text-[12px] text-danger">
          {isBelowMin && `Minimum ${MIN_AMOUNT} € par transfert`}
          {isAboveMax && `Maximum ${MAX_AMOUNT} € par transfert`}
        </p>
      )}

      {/* Presets */}
      <div className="mt-3 flex flex-wrap gap-2">
        {[50, 100, 250, 500].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setAmountInput(String(preset))}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
              parsedAmount === preset
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-background text-muted hover:border-border-strong hover:text-foreground'
            }`}
          >
            {preset} €
          </button>
        ))}
      </div>

      {/* Détail — vient du BACKEND */}
      <div className="my-5 space-y-2 border-y border-dashed border-border-strong py-4 font-mono text-[12px]">
        <div className="flex justify-between text-muted">
          <span>Frais BENELYO</span>
          <span>
            {loading || !simulation ? (
              <Shimmer />
            ) : (
              `− ${formatEur(simulation.commissionEur)} €`
            )}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Montant converti</span>
          <span>
            {loading || !simulation ? (
              <Shimmer />
            ) : (
              `${formatEur(simulation.netAmountEur)} €`
            )}
          </span>
        </div>
      </div>

      {/* Montant final + opérateur */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
            Le bénéficiaire reçoit
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-[28px] font-bold leading-none tracking-tight text-accent">
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : error ? (
              <span className="text-[16px] text-danger">{error}</span>
            ) : simulation ? (
              <>
                {formatXof(simulation.amountXof)}
                <span className="text-[14px]">XOF</span>
              </>
            ) : (
              <span className="text-[16px] text-muted">—</span>
            )}
          </p>
        </div>

        <div className="flex rounded-xl border border-border bg-background p-1">
          {(['MTN MoMo', 'Moov Money'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => setOperator(op)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                operator === op
                  ? 'bg-foreground text-background'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      {/* CTA — désactivé si invalide */}
      <Link
        href={isInvalid ? '#' : registerHref}
        aria-disabled={isInvalid}
        className={isInvalid ? 'pointer-events-none block opacity-50' : 'block'}
      >
        <Button size="lg" className="w-full rounded-xl" disabled={isInvalid || loading}>
          {isInvalid
            ? 'Entrez un montant valide'
            : simulation
              ? `Virer ${formatEur(simulation.amountEur)} € vers ${operator}`
              : 'Chargement…'}
          {!isInvalid && simulation && <ArrowRight className="h-4 w-4" />}
        </Button>
      </Link>
    </div>
  );
}

// Petit shimmer pour les valeurs en chargement
function Shimmer() {
  return (
    <span className="inline-block h-3 w-16 animate-pulse rounded bg-surface-3" />
  );
}