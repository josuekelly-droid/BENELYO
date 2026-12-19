'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { usePublicSettings } from '@/hooks/usePublicSettings';

const EASE = [0.22, 1, 0.36, 1] as const;

// ✅ Rôles considérés comme "admin" (accès /admin)
const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'];

const fmtPct = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtEur = (n: number) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const fmtXof = (n: number) => Math.round(n).toLocaleString('fr-FR');

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ===== Valeurs 100 % issues de la DB =====
  const rate = settings?.exchangeRate;
  const commissionRate = settings?.commissionRate;
  const cardFeeRate = settings?.cardFeeRate;
  const minAmount = settings?.minAmount;

  const commissionPct =
    commissionRate !== undefined ? fmtPct(commissionRate * 100) : undefined;

  // ===== Calcul Modèle B exact =====
  const exampleReceived = (() => {
    if (
      minAmount === undefined ||
      cardFeeRate === undefined ||
      commissionRate === undefined ||
      rate === undefined
    ) {
      return undefined;
    }
    const amountSent = Math.floor(minAmount * (1 - cardFeeRate) * 100) / 100;
    const commission = Math.round(amountSent * commissionRate * 100) / 100;
    const netAmount = Math.round((amountSent - commission) * 100) / 100;
    return Math.floor(netAmount * rate);
  })();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { email, password, rememberMe });
      const role: string = data.data.role;
      const kycStatus: string = data.data.kycStatus;
      const isAdmin = ADMIN_ROLES.includes(role);
      const from = searchParams.get('from');

      // ✅ 1. "from" est prioritaire (avec garde-fou côté rôle)
      if (from) {
        if (from.startsWith('/admin') && !isAdmin) {
          // Un user normal ne doit pas atterrir sur /admin
          router.push('/dashboard');
        } else {
          router.push(from);
        }
      }
      // ✅ 2. Admin → toujours vers /admin
      else if (isAdmin) {
        router.push('/admin');
      }
      // ✅ 3. User non KYC-validé → /kyc
      else if (kycStatus !== 'APPROVED') {
        router.push('/kyc');
      }
      // ✅ 4. User validé → /dashboard
      else {
        router.push('/dashboard');
      }

      router.refresh();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur inconnue. Réessayez.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col px-5 py-8 sm:px-6 lg:px-12 lg:py-12 xl:px-14">
          <Link
            href="/"
            className="group inline-flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
              BENELYO
            </span>
            <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
          </Link>

          <div className="mx-auto flex w-full max-w-[400px] flex-1 items-center py-8">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="w-full"
            >
              <h1 className="text-[32px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[36px]">
                Content de vous revoir.
              </h1>
              <p className="mt-2 text-[14px] text-muted">
                Connectez-vous pour accéder à votre espace.
              </p>

              <form onSubmit={onSubmit} className="mt-8 space-y-4">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Adresse email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none transition-colors focus:border-accent"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-[13px] font-medium"
                    >
                      Mot de passe
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-[12px] text-accent hover:text-accent-hover"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-muted">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  Rester connecté 30 jours
                </label>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-xl"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Connexion…
                    </>
                  ) : (
                    <>
                      Se connecter
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <p className="mt-6 text-center text-[13px] text-muted">
                Pas encore de compte ?{' '}
                <Link
                  href="/register"
                  className="font-medium text-accent hover:text-accent-hover"
                >
                  Ouvrir un compte
                </Link>
              </p>
            </motion.div>
          </div>
        </div>

        <motion.aside
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="relative hidden overflow-hidden bg-[#111111] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-14"
        >
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 30%, #ffffff 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="relative font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
            Accès sécurisé · PCI DSS · 3D Secure
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
              Corridor Europe — Bénin
            </p>
            {minAmount !== undefined && exampleReceived !== undefined ? (
              <p className="text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] xl:text-[44px]">
                {fmtEur(minAmount)} € quittent Paris.
                <br />
                <span className="text-[#8b9aff]">
                  {fmtXof(exampleReceived)} XOF arrivent.
                </span>
              </p>
            ) : (
              <p className="text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] xl:text-[44px]">
                Envoyez depuis Paris.
                <br />
                <span className="text-[#8b9aff]">Reçu au Bénin.</span>
              </p>
            )}
            <p className="mt-6 text-[14px] leading-relaxed text-zinc-400">
              Un corridor direct, un taux verrouillé, une réception instantanée
              sur MTN MoMo ou Moov Money.
            </p>
          </div>
          <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-[11px]">
            <div>
              <p className="font-mono uppercase tracking-[0.14em] text-zinc-500">
                Taux
              </p>
              <p className="mt-1 font-mono text-[15px] font-bold tabular-nums">
                {rate !== undefined ? `${fmtXof(rate)} XOF/€` : '—'}
              </p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.14em] text-zinc-500">
                Frais service
              </p>
              <p className="mt-1 font-mono text-[15px] font-bold tabular-nums">
                {commissionPct !== undefined ? `${commissionPct} %` : '—'}
              </p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.14em] text-zinc-500">
                Délai
              </p>
              <p className="mt-1 font-mono text-[15px] font-bold">~45 s</p>
            </div>
          </div>
        </motion.aside>
      </div>
    </MotionConfig>
  );
}