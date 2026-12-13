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

  const redirectTo = searchParams.get('from') || '/';

  // ✅ Valeurs dynamiques depuis la DB (fallback en cas de panne API)
  const rate = settings?.exchangeRate ?? 650;
  const commissionRate = settings?.commissionRate ?? 0.02;
  const commissionPercent = Math.round(commissionRate * 100);

  const exampleAmount = 50;
  const exampleReceived = Math.round(
    exampleAmount * (1 - commissionRate) * rate
  );

  const fmt = (n: number) => n.toLocaleString('fr-FR');

  const onSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);
  setLoading(true);

  try {
    const { data } = await api.post('/auth/login', { email, password, rememberMe });

    // ✅ Redirection selon le statut KYC
    const kycStatus = data.data.kycStatus;

    if (searchParams.get('from')) {
      // Redirection explicite demandée (ex: /kyc après un click sur lien email)
      router.push(searchParams.get('from')!);
    } else if (kycStatus !== 'APPROVED') {
      // KYC pas validé → on l'envoie le compléter
      router.push('/kyc');
    } else {
      // Compte OK → dashboard
      router.push('/dashboard');
    }
    router.refresh();
  } catch (err: any) {
    setError(err.response?.data?.message || 'Erreur inconnue. Réessayez.');
  } finally {
    setLoading(false);
  }
};

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col px-6 py-8 lg:px-14 lg:py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[15px] font-bold tracking-[0.08em]"
          >
            BENELYO
            <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25" />
          </Link>

          <div className="mx-auto flex w-full max-w-[400px] flex-1 items-center">
            <motion.div
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="w-full"
            >
              <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.035em]">
                Content de vous revoir.
              </h1>
              <p className="mt-2 text-[14px] text-muted">
                Connectez-vous pour accéder à votre espace.
              </p>

              <form onSubmit={onSubmit} className="mt-8 space-y-4">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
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
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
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
          transition={{ duration: 0.9, delay: 0.2 }}
          className="relative hidden overflow-hidden bg-[#111111] p-14 text-white lg:flex lg:flex-col lg:justify-between"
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
            Accès sécurisé · FedaPay · 3D Secure
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
              Reçu de transfert
            </p>
            <p className="text-[44px] font-semibold leading-[1.0] tracking-[-0.045em]">
              {exampleAmount} € quittent Paris.
              <br />
              <span className="text-[#8b9aff]">
                {fmt(exampleReceived)} XOF arrivent.
              </span>
            </p>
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
                {fmt(rate)} XOF/€
              </p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.14em] text-zinc-500">
                Frais
              </p>
              <p className="mt-1 font-mono text-[15px] font-bold tabular-nums">
                {commissionPercent} %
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