'use client';

import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { Header } from '@/components/layout/Header';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export default function NotFound() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen overflow-x-clip bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 route-grid opacity-70" />
        <Header />

        <section className="relative mx-auto max-w-screen-2xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28 xl:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.85fr] lg:gap-16">
            {/* ===== Colonne gauche : typographie 404 ===== */}
            <div>
              <motion.h1
                initial={
                  prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.08, ease: EASE_EDITORIAL }}
                className="text-[88px] font-semibold leading-[0.84] tracking-[-0.06em] text-foreground sm:text-[116px] md:text-[140px] lg:text-[170px]"
              >
                4<span className="text-accent">0</span>4
              </motion.h1>

              <motion.p
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: EASE_EDITORIAL }}
                className="mt-6 max-w-md text-[15px] leading-relaxed text-muted sm:text-[16px]"
              >
                Cette page a été perdue en transit. Pas d&apos;inquiétude —
                votre argent, lui, n&apos;a jamais quitté le corridor.
              </motion.p>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.24, ease: EASE_EDITORIAL }}
                className="mt-9 flex flex-col gap-3 sm:mt-10 sm:flex-row"
              >
                <Link
                  href="/"
                  className={buttonVariants({ size: 'lg', className: 'group rounded-xl' })}
                >
                  <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  Retour à l&apos;accueil
                </Link>
                <Link
                  href="/#features"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'group rounded-xl',
                  })}
                >
                  Simuler un transfert
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </motion.div>

              {/* Liens rapides */}
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.36, ease: EASE_EDITORIAL }}
                className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-[13px] text-muted sm:mt-12"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
                  Vous cherchiez peut-être
                </span>
                <Link href="/pricing" className="transition-colors hover:text-foreground">
                  Tarifs
                </Link>
                <Link href="/#how" className="transition-colors hover:text-foreground">
                  Comment ça marche
                </Link>
                <Link href="/login" className="transition-colors hover:text-foreground">
                  Connexion
                </Link>
                <Link href="/register" className="transition-colors hover:text-foreground">
                  Créer un compte
                </Link>
              </motion.div>
            </div>

            {/* ===== Colonne droite : reçu "erreur" ===== */}
            <motion.div
              role="img"
              aria-label="Reçu d'erreur 404 : page absente, vos fonds sont intacts"
              initial={
                prefersReducedMotion
                  ? { opacity: 1, rotate: -2 }
                  : { opacity: 0, y: 24, rotate: -5 }
              }
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.85,
                delay: 0.15,
                ease: EASE_EDITORIAL,
              }}
              className="relative mx-auto w-full max-w-[360px] sm:max-w-[380px]"
            >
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

              {/* Corps crème */}
              <div className="relative overflow-hidden rounded-b-2xl border border-[#e2ded3] border-t-0 bg-[#f3f0e7] px-7 pb-8 pt-6 text-[#171813] shadow-[0_24px_60px_-20px_rgba(17,17,17,0.16)]">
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
                    <div>ERR-404-BJ</div>
                    <div>PAGE ABSENTE</div>
                  </div>
                </div>

                <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

                {/* Statut central */}
                <div className="relative text-center">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6d6c65]">
                    Statut
                  </p>
                  <p className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]">
                    INTROUVABLE
                  </p>
                </div>

                <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

                {/* Détails techniques */}
                <div className="relative space-y-2.5 font-mono text-[11px]">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[#6d6c65]">Code</span>
                    <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
                    <span className="font-semibold tabular-nums">404</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[#6d6c65]">Cause</span>
                    <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
                    <span className="font-semibold">URL invalide</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[#6d6c65]">Fonds</span>
                    <span className="mb-1 flex-1 border-b border-dotted border-[#c7c3b7]" />
                    <span className="font-semibold text-[#17643e]">Intacts ✓</span>
                  </div>
                </div>

                <div className="relative my-5 border-t border-dashed border-[#bbb8ae]" />

                {/* Footer de la carte */}
                <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#6d6c65]">
                  <span>BENELYO · FR → BJ</span>
                  <span>Corridor sécurisé</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}