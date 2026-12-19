'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogOut, Menu, Shield, X } from 'lucide-react';
import { buttonVariants } from '../ui/Button';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { api } from '@/lib/api';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'] as const;

type HeaderUser = {
  firstName: string;
  role: string;
};

const fmtRate = (val: number) =>
  val.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<HeaderUser | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const isLoadingRate = settings === null;
  const rate = settings?.exchangeRate;

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (active) setUser(res.data.data as HeaderUser);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    window.location.href = '/login';
  };

  const isAdmin = user
    ? ADMIN_ROLES.includes(user.role as (typeof ADMIN_ROLES)[number])
    : false;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'border-b border-border/80 bg-background/75 backdrop-blur-xl saturate-150'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-screen-2xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8 xl:px-10">
        {/* Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
            BENELYO
          </span>
          <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
        </Link>

        {/* Nav desktop centrée */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-1 text-[13px] font-medium md:flex"
        >
          <Link
            href="/#features"
            className="rounded-lg px-3 py-1.5 text-muted transition-colors hover:bg-surface-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Simulateur
          </Link>
          <Link
            href="/#how"
            className="rounded-lg px-3 py-1.5 text-muted transition-colors hover:bg-surface-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Comment ça marche
          </Link>
          <Link
            href="/pricing"
            className="rounded-lg px-3 py-1.5 text-muted transition-colors hover:bg-surface-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Tarifs
          </Link>
        </nav>

        {/* Ticker live (lg+) */}
        <div className="hidden items-center gap-2.5 rounded-full border border-border bg-surface-1/80 px-3.5 py-1.5 xl:flex">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
          <span className="font-mono text-[11px] text-muted">EU → BJ</span>
          {rate !== undefined ? (
            <span className="font-mono text-[11px] font-bold tabular-nums text-accent">
              {fmtRate(rate)} XOF/€
            </span>
          ) : isLoadingRate ? (
            <span className="inline-block h-3.5 w-16 animate-pulse rounded bg-surface-3" />
          ) : null}
        </div>

        {/* Actions desktop */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-2.5 py-1.5 text-[12px] font-semibold text-accent transition-colors hover:bg-accent/15"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-1"
              >
                {user.firstName}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Se déconnecter"
                className={buttonVariants({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'px-2 text-muted hover:text-foreground',
                })}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 px-3.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Connexion
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-4 text-[13px] font-medium text-white transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Commencer
              </Link>
            </>
          )}
        </div>

        {/* Actions mobile (CTA compact + burger) */}
        <div className="flex items-center gap-2 md:hidden">
          {!user && (
            <Link
              href="/register"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-accent/90"
            >
              Commencer
            </Link>
          )}
          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background/90 text-foreground transition-colors hover:bg-surface-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile + backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              onClick={closeMobile}
              className="fixed inset-0 top-[68px] z-40 bg-foreground/25 backdrop-blur-[2px] md:hidden"
              aria-hidden="true"
            />

            <motion.div
              id="mobile-navigation"
              key="panel"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative z-50 border-t border-border bg-background/95 backdrop-blur-xl md:hidden"
            >
              <nav
                aria-label="Navigation mobile"
                className="mx-auto flex flex-col px-5 py-5 sm:px-6"
              >
                {/* Taux live sur mobile */}
                <div className="mb-4 flex items-center justify-between rounded-xl border border-border bg-surface-1 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    EUROPE → BÉNIN
                  </span>
                  {rate !== undefined ? (
                    <span className="font-mono text-[12px] font-bold tabular-nums text-accent">
                      {fmtRate(rate)} XOF/€
                    </span>
                  ) : isLoadingRate ? (
                    <span className="inline-block h-3.5 w-16 animate-pulse rounded bg-surface-3" />
                  ) : null}
                </div>

                <div className="flex flex-col divide-y divide-border/70">
                  <Link
                    href="/#features"
                    onClick={closeMobile}
                    className="py-3.5 text-[15px] font-medium text-foreground transition-colors hover:text-accent"
                  >
                    Simulateur
                  </Link>
                  <Link
                    href="/#how"
                    onClick={closeMobile}
                    className="py-3.5 text-[15px] font-medium text-foreground transition-colors hover:text-accent"
                  >
                    Comment ça marche
                  </Link>
                  <Link
                    href="/pricing"
                    onClick={closeMobile}
                    className="py-3.5 text-[15px] font-medium text-foreground transition-colors hover:text-accent"
                  >
                    Tarifs
                  </Link>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  {user ? (
                    <>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={closeMobile}
                          className={buttonVariants({ className: 'w-full rounded-xl' })}
                        >
                          <Shield className="mr-2 h-4 w-4" />
                          Espace admin
                        </Link>
                      )}
                      <Link
                        href="/dashboard"
                        onClick={closeMobile}
                        className={buttonVariants({
                          variant: isAdmin ? 'secondary' : 'primary',
                          className: 'w-full rounded-xl',
                        })}
                      >
                        Mon tableau de bord
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          closeMobile();
                          handleLogout();
                        }}
                        className={buttonVariants({
                          variant: 'ghost',
                          className: 'w-full rounded-xl',
                        })}
                      >
                        Se déconnecter
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={closeMobile}
                        className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-accent/25 bg-accent/10 px-4 text-[14px] font-medium text-accent transition-colors hover:bg-accent/15"
                      >
                        Connexion
                      </Link>
                      <Link
                        href="/register"
                        onClick={closeMobile}
                        className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-[14px] font-medium text-white transition-colors hover:bg-accent/90"
                      >
                        Commencer
                      </Link>
                    </>
                  )}
                </div>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}