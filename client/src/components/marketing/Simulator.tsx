'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useSimulation } from '@/hooks/useSimulation';
import { usePublicSettings } from '@/hooks/usePublicSettings';

type Operator = 'MTN MoMo' | 'Moov Money';

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1);
};
const fmtEur = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v)
    ? v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0,00';
};
const fmtXof = (n?: string | number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v).toLocaleString('fr-FR') : '0';
};

export function Simulator() {
  const settings = usePublicSettings();
  const MIN_SENT = settings?.minAmount ?? 50;
  const MAX_SENT = settings?.maxAmount ?? 3000;
  const cardFeeRate = settings?.cardFeeRate ?? 0.035;
  const commissionRate = settings?.commissionRate ?? 0.055;

  // ✅ Bornes en TOTAL (budget carte)
  const minTotal = Math.ceil((MIN_SENT / (1 - cardFeeRate)) * 100) / 100;
  const maxTotal = Math.floor((MAX_SENT / (1 - cardFeeRate)) * 100) / 100;

  const [amountInput, setAmountInput] = useState('100');
  const [operator, setOperator] = useState<Operator>('MTN MoMo');

  const parsedAmount = Number.parseFloat(amountInput.replace(',', '.'));
  const isBelowMin = Number.isFinite(parsedAmount) && parsedAmount < minTotal;
  const isAboveMax = Number.isFinite(parsedAmount) && parsedAmount > maxTotal;
  const isInvalid = !Number.isFinite(parsedAmount) || isBelowMin || isAboveMax;

  // ✅ Envoie totalEur (pas amountEur)
  const { data: simulation, loading, error } = useSimulation(
    isInvalid ? null : parsedAmount
  );

  const totalAmountEur = simulation?.totalAmountEur ?? '0';
  const amountEur = simulation?.amountEur ?? '0';
  const cardFeeEur = simulation?.cardFeeEur ?? '0';
  const commissionEur = simulation?.commissionEur ?? '0';
  const netAmountEur = simulation?.netAmountEur ?? '0';
  const amountXof = simulation?.amountXof ?? '0';
  const exchangeRate = simulation?.exchangeRate ?? settings?.exchangeRate ?? 650;

  const registerHref = `/register?total=${parsedAmount || 0}&operator=${operator.replace(' ', '_')}`;

  const presets = [Math.ceil(minTotal), 100, 250, 500].filter(
    (v) => v >= minTotal && v <= maxTotal
  );

  return (
    <div className="mt-8 rounded-3xl border border-border bg-surface-1 p-6 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)] md:p-7">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          Simulateur instantané
        </span>
        <span className="rounded-full bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
          {simulation
            ? `1 € = ${fmtXof(exchangeRate)} XOF`
            : 'Calcul live'}
        </span>
      </div>

      {/* Input total */}
      <label htmlFor="sim-amount" className="mb-2 block text-[12px] font-medium text-muted">
        Vous payez (total carte, min. {fmtEur(minTotal)} €)
      </label>
      <div
        className={`flex items-center justify-between rounded-2xl border bg-background px-4 py-3 transition-colors ${
          isInvalid ? 'border-danger/60' : 'border-border focus-within:border-accent'
        }`}
      >
        <input
          id="sim-amount"
          type="number"
          min={minTotal}
          max={maxTotal}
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

      {isInvalid && Number.isFinite(parsedAmount) && parsedAmount > 0 && (
        <p id="sim-error" className="mt-2 text-[12px] text-danger">
          {isBelowMin && `Minimum ${fmtEur(minTotal)} € au total`}
          {isAboveMax && `Maximum ${fmtEur(maxTotal)} € au total`}
        </p>
      )}

      {/* Presets */}
      <div className="mt-3 flex flex-wrap gap-2">
        {presets.map((preset) => (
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
          <span>Total débité</span>
          <span>{loading || !simulation ? <Shimmer /> : `${fmtEur(totalAmountEur)} €`}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>dont frais carte · {fmtPct(cardFeeRate * 100)} %</span>
          <span>{loading || !simulation ? <Shimmer /> : `+ ${fmtEur(cardFeeEur)} €`}</span>
        </div>
        <div className="flex justify-between text-foreground font-medium border-t border-border pt-2">
          <span>Montant envoyé</span>
          <span>{loading || !simulation ? <Shimmer /> : `${fmtEur(amountEur)} €`}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Frais de service · {fmtPct(commissionRate * 100)} %</span>
          <span>{loading || !simulation ? <Shimmer /> : `− ${fmtEur(commissionEur)} €`}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Montant converti</span>
          <span>{loading || !simulation ? <Shimmer /> : `${fmtEur(netAmountEur)} €`}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Taux appliqué</span>
          <span>{loading || !simulation ? <Shimmer /> : `${fmtXof(exchangeRate)} XOF/€`}</span>
        </div>
      </div>

      {/* Montant reçu + opérateur */}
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
                {fmtXof(amountXof)}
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

      {/* CTA */}
      <Link
        href={isInvalid ? '#' : registerHref}
        aria-disabled={isInvalid}
        className={isInvalid ? 'pointer-events-none block opacity-50' : 'block'}
      >
        <Button size="lg" className="w-full rounded-xl" disabled={isInvalid || loading}>
          {isInvalid
            ? 'Entrez un montant valide'
            : simulation
            ? `Payer ${fmtEur(totalAmountEur)} € vers ${operator}`
            : 'Chargement…'}
          {!isInvalid && simulation && <ArrowRight className="h-4 w-4" />}
        </Button>
      </Link>
    </div>
  );
}

function Shimmer() {
  return <span className="inline-block h-3 w-16 animate-pulse rounded bg-surface-3" />;
}