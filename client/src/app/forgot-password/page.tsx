'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { buttonVariants } from '@/components/ui/Button';

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ForgotPasswordPage() {
  const prefersReducedMotion = useReducedMotion();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur. Réessayez.');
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
              {!sent ? (
                <>
                  <h1 className="text-[32px] font-semibold leading-[1.05] tracking-[-0.035em]">
                    Mot de passe oublié ?
                  </h1>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    Entrez l&apos;email associé à votre compte. Vous recevrez un
                    lien pour choisir un nouveau mot de passe.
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

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full rounded-xl"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Envoi…
                        </>
                      ) : (
                        <>
                          Envoyer le lien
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
                </>
              ) : (
                <>
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-success/30 bg-success/10">
                    <Check className="h-6 w-6 text-success" />
                  </div>
                  <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.02em]">
                    Vérifiez votre boîte.
                  </h1>
                  <p className="mt-3 text-[14px] leading-relaxed text-muted">
                    Si un compte existe avec l&apos;adresse{' '}
                    <span className="font-medium text-foreground">{email}</span>,
                    vous recevrez un lien pour réinitialiser votre mot de passe
                    dans les prochaines minutes.
                  </p>
                  <p className="mt-4 text-[12px] leading-relaxed text-muted-2">
                    Vous ne voyez rien ? Vérifiez vos spams ou attendez quelques
                    minutes. Le lien expire dans 1 heure.
                  </p>
                  <Link
                    href="/login"
                    className={buttonVariants({
                      variant: 'secondary',
                      size: 'lg',
                      className: 'mt-8 w-full rounded-xl',
                    })}
                  >
                    Retour à la connexion
                  </Link>
                </>
              )}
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
            Récupération sécurisée · Lien unique · Expire 1h
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
              Ce qui se passe
            </p>
            <p className="text-[40px] font-semibold leading-[1.05] tracking-[-0.04em]">
              Un lien unique.
              <br />
              <span className="text-[#8b9aff]">Une seule utilisation.</span>
            </p>
            <ul className="mt-8 space-y-3 text-[14px] leading-relaxed text-zinc-400">
              <li>— Le lien expire automatiquement dans 1 heure</li>
              <li>— Il ne peut être utilisé qu&apos;une seule fois</li>
              <li>— Un nouveau lien annule le précédent</li>
            </ul>
          </div>
          <div className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
            Aucune information révélée sur l&apos;existence du compte
          </div>
        </motion.aside>
      </div>
    </MotionConfig>
  );
}