'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X, LogOut, Shield } from 'lucide-react';
import { buttonVariants } from '../ui/Button';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { api } from '@/lib/api';

// ✅ Rôles considérés comme admin
const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<{ firstName: string; role: string } | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const settings = usePublicSettings();

  const rate = settings?.exchangeRate ?? 650;
  const formatRate = rate.toLocaleString('fr-FR');

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => setUser(res.data.data))
      .catch(() => setUser(null));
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

  const isAdmin = user ? ADMIN_ROLES.includes(user.role) : false;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'glass border-b border-border'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="container mx-auto flex h-[72px] max-w-screen-2xl items-center justify-between px-6">
        {/* Logo */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
            BENELYO
          </span>
          <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
        </Link>

        {/* Ticker live */}
        <div className="hidden items-center gap-3 rounded-full border border-border bg-surface-1/70 px-4 py-1.5 lg:flex">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
            Corridor
          </span>
          <span className="font-mono text-[11px] text-foreground">
            FRANCE → BÉNIN
          </span>
          <span className="font-mono text-[11px] font-bold text-accent">
            {formatRate} XOF/€
          </span>
        </div>

        {/* Nav desktop */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-7 text-[13px] md:flex"
        >
          <Link
            href="/#features"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Fonctionnalités
          </Link>
          <Link
            href="/#how"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Comment ça marche
          </Link>
          <Link
            href="/pricing"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Tarifs
          </Link>
        </nav>

        {/* CTA desktop */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {/* ✅ Badge Admin (visible uniquement pour les admins) */}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 text-[12px] font-medium text-accent transition-colors hover:bg-accent/20"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="text-[13px] font-medium text-foreground hover:text-accent transition-colors"
              >
                {user.firstName}
              </Link>
              <button
                onClick={handleLogout}
                aria-label="Se déconnecter"
                className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'px-2' })}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                Connexion
              </Link>
              <Link href="/register" className={buttonVariants({ size: 'sm' })}>
                Commencer
              </Link>
            </>
          )}
        </div>

        {/* Burger mobile */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/70 bg-surface-1/60 text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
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
              transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
              onClick={closeMobile}
              className="fixed inset-0 top-[72px] z-40 bg-background/40 backdrop-blur-sm md:hidden"
              aria-hidden="true"
            />

            <motion.div
              id="mobile-navigation"
              key="panel"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="glass relative z-50 border-t border-border md:hidden"
            >
              <nav
                aria-label="Navigation mobile"
                className="container mx-auto flex flex-col gap-2 px-6 py-5"
              >
                <Link
                  href="/#features"
                  onClick={closeMobile}
                  className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Fonctionnalités
                </Link>
                <Link
                  href="/#how"
                  onClick={closeMobile}
                  className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Comment ça marche
                </Link>
                <Link
                  href="/pricing"
                  onClick={closeMobile}
                  className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Tarifs
                </Link>
                <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-4">
                  {user ? (
                    <>
                      {/* ✅ Badge Admin mobile */}
                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={closeMobile}
                          className={buttonVariants({ className: 'w-full' })}
                        >
                          <Shield className="h-4 w-4 mr-2" />
                          Espace admin
                        </Link>
                      )}
                      <Link
                        href="/dashboard"
                        onClick={closeMobile}
                        className={buttonVariants({
                          variant: isAdmin ? 'ghost' : 'secondary',
                          className: 'w-full',
                        })}
                      >
                        Mon tableau de bord
                      </Link>
                      <button
                        onClick={() => {
                          closeMobile();
                          handleLogout();
                        }}
                        className={buttonVariants({ variant: 'ghost', className: 'w-full' })}
                      >
                        Se déconnecter
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={closeMobile}
                        className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
                      >
                        Connexion
                      </Link>
                      <Link
                        href="/register"
                        onClick={closeMobile}
                        className={buttonVariants({ className: 'w-full' })}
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