'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { buttonVariants } from '../ui/Button';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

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
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'glass border-b border-border'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="container mx-auto flex h-[72px] max-w-screen-2xl items-center justify-between px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
            BENELYO
          </span>
          <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
        </Link>

        <div className="hidden items-center gap-3 rounded-full border border-border bg-surface-1/70 px-4 py-1.5 lg:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_10px_rgba(16,185,129,0.65)]" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
            Corridor
          </span>
          <span className="font-mono text-[11px] text-foreground">
            PARIS → COTONOU
          </span>
          <span className="font-mono text-[11px] font-bold text-accent">
            650 XOF/€
          </span>
        </div>

        <nav aria-label="Navigation principale" className="hidden items-center gap-7 text-[13px] md:flex">
          <Link
            href="#features"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Fonctionnalités
          </Link>
          <Link
            href="#how"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Comment ça marche
          </Link>
          <Link
            href="#pricing"
            className="rounded-lg px-1.5 py-1 text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Tarifs
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            Connexion
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ size: 'sm' })}
          >
            Commencer
          </Link>
        </div>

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

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="glass border-t border-border md:hidden"
          >
            <nav aria-label="Navigation mobile" className="container mx-auto flex flex-col gap-2 px-6 py-5">
              <Link
                href="#features"
                onClick={closeMobile}
                className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Fonctionnalités
              </Link>
              <Link
                href="#how"
                onClick={closeMobile}
                className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Comment ça marche
              </Link>
              <Link
                href="#pricing"
                onClick={closeMobile}
                className="rounded-xl px-3 py-2.5 text-[15px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Tarifs
              </Link>
              <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-4">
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
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}