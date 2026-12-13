'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { AntiBotFields, AntiBotValues } from '@/components/auth/AntiBotFields';
import { usePublicSettings } from '@/hooks/usePublicSettings';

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

export function RegisterForm() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    acceptTerms: false,
  });
  const [antibot, setAntibot] = useState<AntiBotValues | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const pwd = useMemo(() => evaluatePassword(form.password), [form.password]);
  const onAntibotChange = useCallback((v: AntiBotValues) => setAntibot(v), []);

  // ✅ Valeurs dynamiques depuis la DB
  const rate = settings?.exchangeRate ?? 650;
  const commissionRate = settings?.commissionRate ?? 0.02;
  const commissionPercent = Math.round(commissionRate * 100);
  const minAmount = settings?.minAmount ?? 50;
  const fmt = (n: number) => n.toLocaleString('fr-FR');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (pwd.score < 4) {
      setError('Mot de passe trop faible.');
      return;
    }
    if (!form.acceptTerms) {
      setError("Vous devez accepter les conditions d'utilisation.");
      return;
    }
    if (!antibot) {
      setError('Vérification anti-bot manquante.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', {
        ...form,
        // ✅ Normalise le téléphone : retire espaces, tirets, points, parenthèses
        phone: form.phone.replace(/[\s\-\(\)\.]/g, ''),
        ...antibot,
      });
      setSuccess(true);
      setTimeout(() => router.push('/login'), 4000);
    } catch (err: any) {
      // ✅ Affiche les détails Zod si le backend les renvoie
      const details = err.response?.data?.errors;
      if (Array.isArray(details) && details.length > 0) {
        setError(
          details
            .map((d: any) => `${d.field} : ${d.message}`)
            .join(' · ')
        );
      } else {
        setError(
          err.response?.data?.message || 'Erreur lors de la création.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-success/30 bg-success/10">
            <Check className="h-6 w-6 text-success" />
          </div>
          <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.02em]">
            Vérifiez votre email.
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Un email de vérification vient d&apos;être envoyé à{' '}
            <span className="font-medium text-foreground">{form.email}</span>.
          </p>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
            Redirection vers la connexion…
          </p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
        <motion.aside
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9 }}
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
            Inscription sécurisée · 2 min
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aff]">
              Ce que vous obtenez
            </p>
            <ul className="space-y-4 text-[15px] leading-relaxed">
              {[
                'Un compte gratuit, sans frais de tenue',
                "Réception Mobile Money en moins d'une minute",
                `Taux fixe verrouillé à ${fmt(rate)} XOF/€`,
                `Frais fixes de ${commissionPercent} % · Minimum ${fmt(minAmount)} €`,
                'Vérification KYC simplifiée',
              ].map((line) => (
                <li key={line} className="flex gap-3">
                  <Check className="mt-1 h-4 w-4 flex-shrink-0 text-[#8b9aff]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
            Paiement protégé par FedaPay · 3D Secure
          </div>
        </motion.aside>

        <div className="flex flex-col px-6 py-8 lg:px-14 lg:py-12">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[15px] font-bold tracking-[0.08em]"
            >
              BENELYO
              <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25" />
            </Link>
            <Link
              href="/login"
              className="text-[13px] text-muted hover:text-foreground"
            >
              Déjà un compte ?
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-[400px] flex-1 items-center py-8">
            <motion.div
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="w-full"
            >
              <h1 className="text-[32px] font-semibold leading-[1.05] tracking-[-0.03em]">
                Ouvrez votre compte.
              </h1>
              <p className="mt-2 text-[14px] text-muted">
                Gratuit. Il faut ~2 minutes pour vérifier votre email.
              </p>

              <form onSubmit={onSubmit} className="relative mt-6 space-y-3.5">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="mb-1.5 block text-[13px] font-medium"
                    >
                      Prénom
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      required
                      value={form.firstName}
                      onChange={(e) =>
                        setForm({ ...form, firstName: e.target.value })
                      }
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lastName"
                      className="mb-1.5 block text-[13px] font-medium"
                    >
                      Nom
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      required
                      value={form.lastName}
                      onChange={(e) =>
                        setForm({ ...form, lastName: e.target.value })
                      }
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    placeholder="vous@exemple.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Téléphone
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    placeholder="+33 6 12 34 56 78"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-[13px] font-medium"
                  >
                    Mot de passe
                  </label>
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    required
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="••••••••"
                  />
                  {form.password && (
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

                <AntiBotFields onAntiBotChangeAction={onAntibotChange} />

                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-muted">
                  <input
                    type="checkbox"
                    checked={form.acceptTerms}
                    onChange={(e) =>
                      setForm({ ...form, acceptTerms: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>
                    J&apos;accepte les{' '}
                    <Link
                      href="/terms"
                      className="text-accent hover:underline"
                    >
                      conditions d&apos;utilisation
                    </Link>{' '}
                    et la{' '}
                    <Link
                      href="/privacy"
                      className="text-accent hover:underline"
                    >
                      politique de confidentialité
                    </Link>
                    .
                  </span>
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
                      Création…
                    </>
                  ) : (
                    <>
                      Créer mon compte
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </motion.div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}