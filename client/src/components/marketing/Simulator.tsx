'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/Button';
import { useSimulation } from '@/hooks/useSimulation';
import { usePublicSettings } from '@/hooks/usePublicSettings';

type Operator = 'MTN MoMo' | 'Moov Money';

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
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
  const [amountInput, setAmountInput] = useState('100');
  const [operator, setOperator] = useState<Operator>('MTN MoMo');

  // Bornes calculées uniquement si les settings de la base sont chargés
  const minTotal = settings
    ? Math.ceil((settings.minAmount / (1 - settings.cardFeeRate)) * 100) / 100
    : null;
  const maxTotal = settings
    ? Math.floor((settings.maxAmount / (1 - settings.cardFeeRate)) * 100) / 100
    : null;

  const parsedAmount = Number.parseFloat(amountInput.replace(',', '.'));
  const isBelowMin =
    minTotal !== null && Number.isFinite(parsedAmount) && parsedAmount < minTotal;
  const isAboveMax =
    maxTotal !== null && Number.isFinite(parsedAmount) && parsedAmount > maxTotal;
  const isInvalid =
    !settings || !Number.isFinite(parsedAmount) || isBelowMin || isAboveMax;

  const { data: simulation, loading, error } = useSimulation(
    isInvalid ? null : parsedAmount
  );

  // État de chargement initial des settings
  if (settings === null) {
    return (
      <div className="mt-8 rounded-3xl border border-border bg-surface-1 p-8 text-center shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)]">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent" />
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          Chargement des tarifs en direct…
        </p>
      </div>
    );
  }

  // État d'erreur si la base/API ne répond pas (aucun chiffre inventé)
  if (settings === undefined || minTotal === null || maxTotal === null) {
    return (
      <div className="mt-8 rounded-3xl border border-danger/30 bg-danger/5 p-6 text-center">
        <AlertCircle className="mx-auto mb-2 h-5 w-5 text-danger" />
        <p className="text-[14px] font-medium text-foreground">
          Simulateur temporairement indisponible.
        </p>
        <p className="mt-1 text-[12px] text-muted">
          Impossible de récupérer les tarifs actuels. Veuillez réessayer plus tard.
        </p>
      </div>
    );
  }

  const { cardFeeRate, commissionRate } = settings;
  const totalAmountEur = simulation?.totalAmountEur;
  const amountEur = simulation?.amountEur;
  const cardFeeEur = simulation?.cardFeeEur;
  const commissionEur = simulation?.commissionEur;
  const netAmountEur = simulation?.netAmountEur;
  const amountXof = simulation?.amountXof;
  const exchangeRate = simulation?.exchangeRate ?? settings.exchangeRate;

  const dashboardHref = `/dashboard?total=${parsedAmount}&operator=${operator.replace(' ', '_')}`;

  const presets = Array.from(
    new Set([Math.ceil(minTotal), 100, 250, 500])
  ).filter((v) => v >= minTotal && v <= maxTotal);

  const canSubmit = !isInvalid && !loading && Boolean(simulation);

  return (
    <div className="mt-8 rounded-3xl border border-border bg-surface-1 p-5 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.08)] sm:p-6 md:p-7">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          Simulateur instantané
        </span>
        <span className="rounded-full bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
          1 € = {fmtXof(exchangeRate)} XOF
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
          className="w-full bg-transparent font-mono text-[24px] font-bold tracking-tight tabular-nums text-foreground outline-none"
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
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `${fmtEur(totalAmountEur)} €`}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Frais carte · {fmtPct(cardFeeRate * 100)} %</span>
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `− ${fmtEur(cardFeeEur)} €`}
          </span>
        </div>
        <div className="flex justify-between border-t border-border pt-2 font-medium text-foreground">
          <span>Montant envoyé</span>
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `${fmtEur(amountEur)} €`}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Frais de service · {fmtPct(commissionRate * 100)} %</span>
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `− ${fmtEur(commissionEur)} €`}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Montant converti</span>
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `${fmtEur(netAmountEur)} €`}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Taux appliqué</span>
          <span className="tabular-nums">
            {loading || !simulation ? <Shimmer /> : `${fmtXof(exchangeRate)} XOF/€`}
          </span>
        </div>
      </div>

      {/* Montant reçu + opérateur */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
            Le bénéficiaire reçoit
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-[26px] font-bold leading-none tracking-tight tabular-nums text-accent sm:text-[28px]">
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : error ? (
              <span className="text-[14px] font-medium text-danger">{error}</span>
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

        <div className="flex w-fit rounded-xl border border-border bg-background p-1">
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
      {canSubmit ? (
        <Link
          href={dashboardHref}
          className={buttonVariants({ size: 'lg', className: 'w-full rounded-xl' })}
        >
          Payer {fmtEur(totalAmountEur)} € vers {operator}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <Button size="lg" className="w-full rounded-xl" disabled>
          {isInvalid ? 'Entrez un montant valide' : 'Chargement…'}
        </Button>
      )}
    </div>
  );
}

function Shimmer() {
  return <span className="inline-block h-3 w-16 animate-pulse rounded bg-surface-3" />;
}