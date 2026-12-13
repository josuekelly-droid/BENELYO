'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { buttonVariants } from '@/components/ui/Button';

const EASE = [0.22, 1, 0.36, 1] as const;

type Status = 'loading' | 'success' | 'error';

export default function VerifyEmailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const prefersReducedMotion = useReducedMotion();
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/auth/verify-email/${token}`)
      .then((res) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(res.data.message || 'Email vérifié.');
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err.response?.data?.message || 'Lien invalide ou expiré.');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <motion.div
          initial={
            prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="w-full max-w-md text-center"
        >
          {status === 'loading' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-border bg-surface-1">
                <Loader2 className="h-6 w-6 animate-spin text-accent" />
              </div>
              <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">
                Vérification en cours…
              </h1>
              <p className="mt-2 text-[14px] text-muted">
                Nous validons votre email. Cela prend 1 seconde.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-success/30 bg-success/10">
                <Check className="h-6 w-6 text-success" />
              </div>
              <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">
                Email vérifié.
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                {message}
              </p>
              <Link
                href="/login"
                className={buttonVariants({
                  size: 'lg',
                  className: 'mt-8 w-full rounded-xl',
                })}
              >
                Se connecter
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-danger/30 bg-danger/10">
                <AlertCircle className="h-6 w-6 text-danger" />
              </div>
              <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">
                Lien invalide.
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                {message}
              </p>
              <div className="mt-8 flex flex-col gap-2">
                <Link
                  href="/login"
                  className={buttonVariants({
                    size: 'lg',
                    className: 'w-full rounded-xl',
                  })}
                >
                  Réessayer de me connecter
                </Link>
                <Link
                  href="/"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'w-full rounded-xl',
                  })}
                >
                  Retour à l&apos;accueil
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}