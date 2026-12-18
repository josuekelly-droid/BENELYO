'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { usePublicSettings } from '@/hooks/usePublicSettings';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtEur = (n: number) =>
  n.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtXof = (n: number) => Math.round(n).toLocaleString('fr-FR');

function PaperShimmer({ width = 'w-14', height = 'h-3' }: { width?: string; height?: string }) {
  return (
    <span
      className={`inline-block ${height} ${width} animate-pulse rounded bg-[#dcd8cc] align-middle`}
    />
  );
}

export function TransferReceipt() {
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const isLoading = settings === null;
  const isReady = Boolean(settings);

  // Calculs Modèle B — uniquement à partir des valeurs de la base
  const rate = settings?.exchangeRate;
  const commissionRate = settings?.commissionRate;
  const cardFeeRate = settings?.cardFeeRate;
  const totalAmountEur = settings?.minAmount;

  const amountEur =
    isReady && totalAmountEur !== undefined && cardFeeRate !== undefined
      ? Math.floor(totalAmountEur * (1 - cardFeeRate) * 100) / 100
      : undefined;

  const cardFeeEur =
    totalAmountEur !== undefined && amountEur !== undefined
      ? Math.round((totalAmountEur - amountEur) * 100) / 100
      : undefined;

  const commissionEur =
    amountEur !== undefined && commissionRate !== undefined
      ? Math.round(amountEur * commissionRate * 100) / 100
      : undefined;

  const netAmountEur =
    amountEur !== undefined && commissionEur !== undefined
      ? Math.round((amountEur - commissionEur) * 100) / 100
      : undefined;

  const receivedXof =
    netAmountEur !== undefined && rate !== undefined
      ? Math.floor(netAmountEur * rate)
      : undefined;

  const ariaLabel =
    isReady && totalAmountEur !== undefined && amountEur !== undefined && receivedXof !== undefined
      ? `Exemple de reçu de transfert : ${fmtEur(totalAmountEur)} € débités (${fmtEur(
          amountEur
        )} € envoyés), ${fmtXof(receivedXof)} XOF reçus au Bénin via MTN MoMo`
      : 'Exemple de reçu de transfert BENELYO';

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="relative mx-auto w-full max-w-[400px] pb-6 pt-4"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20, rotateX: -5 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: EASE_EDITORIAL }}
        className="relative"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Ticker corridor — au-dessus du reçu */}
        <div className="mb-3 hidden items-center justify-between px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2 md:flex">
          <span>France · origine</span>
          <span className="flex items-center gap-2 text-accent">
            <span className="h-px w-8 bg-accent/50" />
            {rate !== undefined ? `${fmtXof(rate)} XOF/€` : isLoading ? '…' : '—'}
            <span className="h-px w-8 bg-accent/50" />
          </span>
          <span>Bénin · arrivée</span>
        </div>

        {/* En-tête dentelé */}
        <div className="relative">
          <div className="h-2.5 rounded-t-xl bg-[#171813]" />
          <svg
            viewBox="0 0 400 14"
            preserveAspectRatio="none"
            className="-mt-px block h-3 w-full"
            aria-hidden="true"
          >
            <path
              d="M0 0 L0 7 L7 0 L14 7 L21 0 L28 7 L35 0 L42 7 L49 0 L56 7 L63 0 L70 7 L77 0 L84 7 L91 0 L98 7 L105 0 L112 7 L119 0 L126 7 L133 0 L140 7 L147 0 L154 7 L161 0 L168 7 L175 0 L182 7 L189 0 L196 7 L203 0 L210 7 L217 0 L224 7 L231 0 L238 7 L245 0 L252 7 L259 0 L266 7 L273 0 L280 7 L287 0 L294 7 L301 0 L308 7 L315 0 L322 7 L329 0 L336 7 L343 0 L350 7 L357 0 L364 7 L371 0 L378 7 L385 0 L392 7 L400 0 Z"
              fill="#171813"
            />
          </svg>
        </div>

        {/* Corps papier */}
        <div className="relative overflow-hidden rounded-b-2xl border border-[#e2ded3] border-t-0 bg-[#f3f0e7] px-7 pb-8 pt-6 text-[#171813] shadow-[0_24px_60px_-20px_rgba(17,17,17,0.16)]">
          {/* Texture papier */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 30%, #171813 0.6px, transparent 0.7px)',
              backgroundSize: '5px 5px',
            }}
          />

          {/* Header logo + ref */}
          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171813]">
                <div className="h-2 w-2 rounded-full bg-[#f3f0e7]" />
              </div>
              <span className="font-mono text-[12px] font-bold tracking-[0.16em]">
                BENELYO
              </span>
            </div>
            <div className="text-right font-mono text-[10px] leading-[1.55] text-[#6d6c65]">
              <div>TR-8472-BJ</div>
              <div>13 DÉC 2026 · 14:22</div>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          {/* Hero : Total débité + badge */}
          <div className="relative flex items-end justify-between">
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                Total débité
              </p>
              <p className="font-mono text-[32px] font-black leading-none tracking-[-0.04em] tabular-nums">
                {totalAmountEur !== undefined ? (
                  `${fmtEur(totalAmountEur)} €`
                ) : isLoading ? (
                  <PaperShimmer width="w-28" height="h-7" />
                ) : (
                  '—'
                )}
              </p>
            </div>
            <div className="mb-0.5 flex items-center gap-1.5 rounded-full border border-[#17834f]/30 bg-[#17834f]/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#17643e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#17834f]" />
              Livré
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          {/* Décomposition du total débité */}
          <div className="relative space-y-2.5 font-mono text-[11px]">
            <div className="flex items-baseline gap-2">
              <span className="text-[#6d6c65]">Montant envoyé</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold tabular-nums">
                {amountEur !== undefined ? (
                  `${fmtEur(amountEur)} €`
                ) : isLoading ? (
                  <PaperShimmer />
                ) : (
                  '—'
                )}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#6d6c65]">
                Frais carte
                {cardFeeRate !== undefined ? ` · ${fmtPct(cardFeeRate * 100)} %` : ''}
              </span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold tabular-nums">
                {cardFeeEur !== undefined ? (
                  `+ ${fmtEur(cardFeeEur)} €`
                ) : isLoading ? (
                  <PaperShimmer />
                ) : (
                  '—'
                )}
              </span>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          {/* Décomposition du montant envoyé (conversion) */}
          <div className="relative space-y-2.5 font-mono text-[11px]">
            <div className="flex items-baseline gap-2">
              <span className="text-[#6d6c65]">
                Frais de service
                {commissionRate !== undefined ? ` · ${fmtPct(commissionRate * 100)} %` : ''}
              </span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold tabular-nums">
                {commissionEur !== undefined ? (
                  `− ${fmtEur(commissionEur)} €`
                ) : isLoading ? (
                  <PaperShimmer />
                ) : (
                  '—'
                )}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#6d6c65]">Montant converti</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold tabular-nums">
                {netAmountEur !== undefined ? (
                  `${fmtEur(netAmountEur)} €`
                ) : isLoading ? (
                  <PaperShimmer />
                ) : (
                  '—'
                )}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#6d6c65]">Taux appliqué</span>
              <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
              <span className="font-semibold tabular-nums">
                {rate !== undefined ? (
                  `${fmtXof(rate)} XOF/€`
                ) : isLoading ? (
                  <PaperShimmer />
                ) : (
                  '—'
                )}
              </span>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          {/* Bénéficiaire + montant reçu */}
          <div className="relative grid grid-cols-[1fr_auto] items-end gap-4">
            <div className="font-mono text-[10px] leading-[1.8] text-[#6d6c65]">
              <div className="flex gap-3">
                <span className="w-20">Bénéficiaire</span>
                <span className="font-semibold text-[#171813]">Jean D.</span>
              </div>
              <div className="flex gap-3">
                <span className="w-20">Numéro</span>
                <span className="text-[#171813]">+229 ·· 45 67</span>
              </div>
              <div className="flex gap-3">
                <span className="w-20">Opérateur</span>
                <span className="font-semibold text-[#171813]">MTN MoMo</span>
              </div>
            </div>
            <div className="text-right">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                Reçu
              </p>
              <p className="font-mono text-[26px] font-black leading-none tracking-[-0.04em] tabular-nums">
                {receivedXof !== undefined ? (
                  fmtXof(receivedXof)
                ) : isLoading ? (
                  <PaperShimmer width="w-20" height="h-6" />
                ) : (
                  '—'
                )}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                XOF
              </p>
            </div>
          </div>

          <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

          {/* Footer carte bancaire */}
          <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#6d6c65]">
            <div className="flex items-center gap-2">
              <Image
                src="/brands/visa.svg"
                alt="Visa"
                width={40}
                height={16}
                className="h-3.5 w-auto brightness-0"
              />
              <span>···· 4242</span>
            </div>
            <span>3D Secure</span>
          </div>
        </div>

        {/* Annotation manuscrite */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -10, y: 6 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0 : 0.55,
            duration: prefersReducedMotion ? 0 : 0.45,
            ease: EASE_EDITORIAL,
          }}
          className="pointer-events-none absolute -bottom-2 left-[-42px] hidden -rotate-[5deg] text-[#c8382f] md:block"
        >
          <div className="font-serif text-[16px] italic">taux verrouillé</div>
          <svg
            width="92"
            height="10"
            viewBox="0 0 92 10"
            fill="none"
            className="-mt-0.5"
            aria-hidden="true"
          >
            <motion.path
              d="M2 7C26 2 58 2 90 6"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.65,
                duration: prefersReducedMotion ? 0 : 0.45,
                ease: EASE_EDITORIAL,
              }}
            />
          </svg>
        </motion.div>
      </motion.div>

      {/* Notification MTN flottante */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 20, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={{
          delay: prefersReducedMotion ? 0 : 0.75,
          duration: prefersReducedMotion ? 0 : 0.6,
          ease: EASE_EDITORIAL,
        }}
        className="absolute bottom-0 right-0 z-10 w-[240px] rounded-2xl border border-black/15 bg-[#101216] p-3.5 shadow-[0_20px_44px_-12px_rgba(17,17,17,0.28)] md:-right-8"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#ffcb05] p-1.5">
            <Image
              src="/brands/mtn-momo.svg"
              alt="MTN MoMo"
              width={28}
              height={28}
              className="h-full w-full"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-white">MTN MoMo</p>
              <p className="font-mono text-[10px] text-zinc-400">
                À l&apos;instant
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-zinc-300">
              Crédit reçu :{' '}
              <span className="font-semibold tabular-nums text-white">
                {receivedXof !== undefined
                  ? `${fmtXof(receivedXof)} FCFA`
                  : isLoading
                  ? '…'
                  : '—'}
              </span>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}