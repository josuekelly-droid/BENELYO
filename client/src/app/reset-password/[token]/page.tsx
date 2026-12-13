'use client';

import { useMemo, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/auth/PasswordInput';

const EASE = [0.22, 1, 0.36, 1] as const;

const evaluatePassword = (pwd: string) => {
  const checks = {
    length: pwd.length >= 8,
    upper: /[A-Z]/.test(pwd),
    lower: /[a-z]/.test(pwd),
    number: /[0-9]/.test(pwd),
  };
  return { checks, score: Object.values(checks).filter(Boolean).length };
};

export default function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pwd = useMemo(() => evaluatePassword(password), [password]);
  const mismatch = confirm.length > 0 && password !== confirm;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (pwd.score < 4) {
      setError('Mot de passe trop faible.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      router.push('/login?reset=success');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Lien invalide ou expiré.');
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
              <h1 className="text-[32px] font-semibold leading-[1.05] tracking-[-0.035em]">
                Choisissez un nouveau mot de passe.
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                Minimum 8 caractères avec majuscule, minuscule et chiffre.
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
                    htmlFor="password"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Nouveau mot de passe
                  </label>
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  {password && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              i < pwd.score
                                ? pwd.score === 4
                                  ? 'bg-success'
                                  : pwd.score >= 2
                                    ? 'bg-warning'
                                    : 'bg-danger'
                                : 'bg-border'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-muted-2">
                        {pwd.score === 4
                          ? '✓ Mot de passe solide'
                          : 'Majuscule, minuscule, chiffre, 8+ caractères'}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="confirm"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Confirmation
                  </label>
                  <PasswordInput
                    id="confirm"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="••••••••"
                  />
                  {mismatch && (
                    <p className="mt-1.5 text-[12px] text-danger">
                      Les mots de passe ne correspondent pas
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-xl"
                  disabled={loading || mismatch || pwd.score < 4}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Réinitialisation…
                    </>
                  ) : (
                    <>
                      Confirmer
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <p className="mt-6 text-center text-[13px] text-muted">
                <Link
                  href="/login"
                  className="text-accent hover:text-accent-hover"
                >
                  ← Retour à la connexion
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
            Sécurité · Session · Réinitialisation
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
              Bon à savoir
            </p>
            <p className="text-[40px] font-semibold leading-[1.05] tracking-[-0.04em]">
              Une fois changé,
              <br />
              <span className="text-[#8b9aff]">tout est révoqué.</span>
            </p>
            <p className="mt-6 text-[14px] leading-relaxed text-zinc-400">
              Toutes vos sessions actives seront déconnectées pour garantir
              qu&apos;aucun appareil tiers ne conserve l&apos;accès à votre
              compte.
            </p>
          </div>
          <div className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
            Changement traçable · Notification email
          </div>
        </motion.aside>
      </div>
    </MotionConfig>
  );
}