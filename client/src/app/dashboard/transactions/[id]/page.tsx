'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Printer,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE = [0.22, 1, 0.36, 1] as const;

type Status =
  | 'INITIATED'
  | 'PENDING_PAYMENT'
  | 'PAYMENT_CONFIRMED'
  | 'PROCESSING'
  | 'PAYOUT_IN_PROGRESS'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUND_IN_PROGRESS'
  | 'REFUNDED'
  | 'UNDER_REVIEW';

type Transaction = {
  id: string;
  reference: string;
  amountEur: string;
  commissionEur: string;
  netAmountEur: string;
  amountXof: string;
  exchangeRate: string;
  // ✅ nouveaux champs (gross-up frais carte)
  cardFeeRate: string;
  cardFeeEur: string;
  totalAmountEur: string;
  grossAmountXof: string;
  status: Status;
  fedapayTransactionId: string | null; // payment_token côté passerelle
  fedapayPayoutId: string | null;      // providerId du payout
  createdAt: string;
  updatedAt: string;
  beneficiary: {
    firstName: string;
    lastName: string;
    phone: string;
    operator: 'MTN' | 'MOOV';
  };
};

const STATUS_MAP: Record<Status, { label: string; color: string; bg: string; icon: any; desc: string }> = {
  INITIATED: { label: 'Initié', color: 'text-muted', bg: 'bg-surface-2', icon: Clock, desc: 'Transaction créée.' },
  PENDING_PAYMENT: { label: 'En attente de paiement', color: 'text-warning', bg: 'bg-warning/10', icon: Clock, desc: 'En attente de confirmation de votre paiement.' },
  PAYMENT_CONFIRMED: { label: 'Paiement reçu', color: 'text-accent', bg: 'bg-accent/10', icon: CheckCircle2, desc: 'Paiement validé. Le décaissement est en cours.' },
  PROCESSING: { label: 'En traitement', color: 'text-accent', bg: 'bg-accent/10', icon: Clock, desc: 'Traitement en cours.' },
  PAYOUT_IN_PROGRESS: { label: 'Décaissement en cours', color: 'text-accent', bg: 'bg-accent/10', icon: Clock, desc: 'Fonds en route vers le bénéficiaire.' },
  SUCCESS: { label: 'Transfert livré', color: 'text-success', bg: 'bg-success/10', icon: CheckCircle2, desc: 'Le bénéficiaire a reçu les fonds.' },
  FAILED: { label: 'Échoué', color: 'text-danger', bg: 'bg-danger/10', icon: AlertCircle, desc: 'La transaction a échoué. Remboursement prévu.' },
  REFUND_IN_PROGRESS: { label: 'Remboursement en cours', color: 'text-warning', bg: 'bg-warning/10', icon: Clock, desc: 'Le remboursement est en cours de traitement.' },
  REFUNDED: { label: 'Remboursé', color: 'text-muted', bg: 'bg-surface-2', icon: CheckCircle2, desc: 'Le montant a été remboursé sur votre carte.' },
  UNDER_REVIEW: { label: 'En vérification', color: 'text-warning', bg: 'bg-warning/10', icon: AlertCircle, desc: 'Transaction en cours de vérification.' },
};

// Petit helper : "5.5" ou "5" (sans décimale inutile)
const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1);
};

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [tx, setTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/transactions/${id}`)
      .then((res) => setTx(res.data.data))
      .catch(() => router.push('/dashboard/transactions'))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading || !tx) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const status = STATUS_MAP[tx.status];
  const StatusIcon = status.icon;

  const fmtEur = (n: string) =>
    Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtXof = (n: string) => Math.round(Number(n)).toLocaleString('fr-FR');

  // ✅ Calculs de pourcentages dérivés (pour l'affichage)
  const hasCardFee = Number(tx.cardFeeEur) > 0;
  const commissionPct =
    Number(tx.amountEur) > 0
      ? (Number(tx.commissionEur) / Number(tx.amountEur)) * 100
      : 0;
  const cardFeePct = Number(tx.cardFeeRate) * 100;

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-4 py-8 md:px-8 lg:px-10 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/dashboard/transactions')}
            className="mb-4 inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à l&apos;historique
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2 mb-1">
                Référence #{tx.reference.slice(0, 8)}
              </p>
              <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
                {fmtXof(tx.amountXof)}{' '}
                <span className="text-[20px] text-muted">XOF</span>
              </h1>
              <p className="text-[13px] text-muted mt-1">
                envoyés à {tx.beneficiary.firstName} {tx.beneficiary.lastName}
              </p>
              {hasCardFee && (
                <p className="text-[12px] text-muted-2 mt-1 font-mono">
                  Payé {fmtEur(tx.totalAmountEur)} € (frais carte inclus)
                </p>
              )}
            </div>
            <span
              className={`inline-flex items-center gap-2 rounded-full ${status.bg} ${status.color} px-4 py-2 text-[13px] font-medium self-start`}
            >
              <StatusIcon className="h-4 w-4" />
              {status.label}
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {/* Colonne gauche : Reçu */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {/* Reçu papier crème */}
            <div className="rounded-xl overflow-hidden border border-[#e2ded3]">
              <div className="bg-[#171813] h-2.5" />
              <svg
                viewBox="0 0 400 14"
                preserveAspectRatio="none"
                className="w-full h-3 block -mt-px bg-[#f3f0e7]"
              >
                <path
                  d="M0 0 L0 7 L7 0 L14 7 L21 0 L28 7 L35 0 L42 7 L49 0 L56 7 L63 0 L70 7 L77 0 L84 7 L91 0 L98 7 L105 0 L112 7 L119 0 L126 7 L133 0 L140 7 L147 0 L154 7 L161 0 L168 7 L175 0 L182 7 L189 0 L196 7 L203 0 L210 7 L217 0 L224 7 L231 0 L238 7 L245 0 L252 7 L259 0 L266 7 L273 0 L280 7 L287 0 L294 7 L301 0 L308 7 L315 0 L322 7 L329 0 L336 7 L343 0 L350 7 L357 0 L364 7 L371 0 L378 7 L385 0 L392 7 L400 0 Z"
                  fill="#f3f0e7"
                />
              </svg>
              <div className="bg-[#f3f0e7] px-7 pb-8 pt-4 text-[#171813]">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171813]">
                      <div className="h-2 w-2 rounded-full bg-[#f3f0e7]" />
                    </div>
                    <span className="font-mono text-[12px] font-bold tracking-[0.16em]">
                      BENELYO
                    </span>
                  </div>
                  <div className="text-right font-mono text-[10px] leading-[1.55] text-[#6d6c65]">
                    <div>#{tx.reference.slice(0, 8)}</div>
                    <div>{new Date(tx.createdAt).toLocaleString('fr-FR')}</div>
                  </div>
                </div>

                <div className="border-t border-dashed border-[#bbb8ae] my-4" />

                {/* Section 1 — Détail du transfert */}
                <div className="space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[#6d6c65]">Montant envoyé</span>
                    <span className="font-semibold tabular-nums">
                      {fmtEur(tx.amountEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d6c65]">
                      Frais de service
                      {commissionPct > 0 && ` (${fmtPct(commissionPct)} %)`}
                    </span>
                    <span className="font-semibold tabular-nums">
                      − {fmtEur(tx.commissionEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d6c65]">Montant converti</span>
                    <span className="font-semibold tabular-nums">
                      {fmtEur(tx.netAmountEur)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d6c65]">Taux appliqué</span>
                    <span className="font-semibold tabular-nums">
                      {Number(tx.exchangeRate).toLocaleString('fr-FR')} XOF/€
                    </span>
                  </div>
                </div>

                {/* Section 2 — Frais carte + Total payé (si gross-up actif) */}
                {hasCardFee && (
                  <>
                    <div className="border-t border-dashed border-[#bbb8ae] my-4" />
                    <div className="space-y-2 font-mono text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#6d6c65]">
                          Frais carte bancaire
                          {cardFeePct > 0 && ` (${fmtPct(cardFeePct)} %)`}
                        </span>
                        <span className="font-semibold tabular-nums">
                          + {fmtEur(tx.cardFeeEur)} €
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-[#ddd9ce] pt-2 mt-2">
                        <span className="text-[#171813] font-bold">
                          Total payé
                        </span>
                        <span className="font-bold tabular-nums text-[#171813] text-[13px]">
                          {fmtEur(tx.totalAmountEur)} €
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div className="border-t border-dashed border-[#bbb8ae] my-4" />

                {/* Section 3 — Bénéficiaire + montant reçu */}
                <div className="grid grid-cols-[1fr_auto] items-end gap-4">
                  <div className="font-mono text-[10px] leading-[1.8] text-[#6d6c65]">
                    <div className="flex gap-3">
                      <span className="w-20">Bénéficiaire</span>
                      <span className="font-semibold text-[#171813]">
                        {tx.beneficiary.firstName} {tx.beneficiary.lastName}
                      </span>
                    </div>
                    <div className="flex gap-3">
                      <span className="w-20">Numéro</span>
                      <span className="text-[#171813]">{tx.beneficiary.phone}</span>
                    </div>
                    <div className="flex gap-3">
                      <span className="w-20">Opérateur</span>
                      <span className="font-semibold text-[#171813]">
                        {tx.beneficiary.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                      Reçu
                    </p>
                    <p className="font-mono text-[26px] font-black leading-none tracking-[-0.04em] tabular-nums">
                      {fmtXof(tx.amountXof)}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                      XOF
                    </p>
                  </div>
                </div>

                <div className="border-t border-dashed border-[#bbb8ae] my-4" />

                {/* Footer (sans mention de l'agrégateur) */}
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#6d6c65]">
                  <span>BENELYO · FR → BJ</span>
                  <span>Carte → Mobile Money</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                className="rounded-lg"
              >
                <Printer className="h-4 w-4 mr-2" />
                Imprimer / PDF
              </Button>
            </div>
          </motion.div>

          {/* Colonne droite : Détails */}
          <div className="space-y-4">
            {/* Statut */}
            <div className="rounded-2xl border border-border bg-surface-1 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="h-4 w-4 text-muted-2" />
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Statut du transfert
                </p>
              </div>
              <p className={`text-[14px] font-semibold ${status.color}`}>
                {status.label}
              </p>
              <p className="mt-1 text-[13px] text-muted leading-relaxed">
                {status.desc}
              </p>
            </div>

            {/* Timeline */}
            <div className="rounded-2xl border border-border bg-surface-1 p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2 mb-3">
                Historique
              </p>
              <div className="space-y-3 text-[13px]">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 h-2 w-2 rounded-full bg-success shrink-0" />
                  <div>
                    <p className="font-medium">Transaction créée</p>
                    <p className="text-[11px] text-muted-2 font-mono">
                      {new Date(tx.createdAt).toLocaleString('fr-FR')}
                    </p>
                  </div>
                </div>
                {tx.fedapayTransactionId && (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-success shrink-0" />
                    <div>
                      <p className="font-medium">Paiement par carte initié</p>
                      <p className="text-[11px] text-muted-2 font-mono">
                        Réf : {tx.fedapayTransactionId.slice(0, 20)}
                      </p>
                    </div>
                  </div>
                )}
                {tx.fedapayPayoutId && (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-success shrink-0" />
                    <div>
                      <p className="font-medium">Décaissement Mobile Money</p>
                      <p className="text-[11px] text-muted-2 font-mono">
                        Réf : {tx.fedapayPayoutId.slice(0, 20)}
                      </p>
                    </div>
                  </div>
                )}
                {tx.status === 'SUCCESS' && (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-success shrink-0" />
                    <div>
                      <p className="font-medium">Fonds reçus par le bénéficiaire</p>
                      <p className="text-[11px] text-muted-2 font-mono">
                        {new Date(tx.updatedAt).toLocaleString('fr-FR')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Support */}
            <div className="rounded-2xl border border-border bg-surface-2 p-5">
              <p className="text-[13px] text-muted">
                Un problème avec ce transfert ?{' '}
                <a
                  href="mailto:benelyo.sa@gmail.com"
                  className="text-accent hover:underline"
                >
                  Contacter le support
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}