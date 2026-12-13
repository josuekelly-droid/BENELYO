'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Menu, X } from 'lucide-react';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'glass border-b border-border'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="container mx-auto flex h-[68px] max-w-screen-2xl items-center justify-between px-6">
        <Link href="/" className="group flex items-center gap-2">
          <span className="text-[14px] font-bold tracking-[0.08em] text-foreground">
            BENELYO
          </span>
          <span className="h-2 w-2 border border-accent bg-accent/20 transition-transform group-hover:rotate-45" />
        </Link>

        <div className="hidden items-center gap-3 border-x border-border px-5 py-2 lg:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_12px_rgba(16,185,129,0.7)]" />
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-2">Corridor</span>
          <span className="font-mono text-[10px] text-foreground">PARIS → COTONOU</span>
          <span className="font-mono text-[10px] font-bold text-accent">650 XOF/€</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-[13px]">
          <Link href="#features" className="text-muted hover:text-foreground transition-colors">Fonctionnalités</Link>
          <Link href="#how" className="text-muted hover:text-foreground transition-colors">Comment ça marche</Link>
          <Link href="#pricing" className="text-muted hover:text-foreground transition-colors">Tarifs</Link>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm">Connexion</Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Commencer</Button>
          </Link>
        </div>

        <button
          className="md:hidden text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden glass border-t border-border">
          <nav className="container mx-auto px-6 py-6 flex flex-col gap-4">
            <Link href="#features" className="text-muted hover:text-foreground">Fonctionnalités</Link>
            <Link href="#how" className="text-muted hover:text-foreground">Comment ça marche</Link>
            <Link href="/login" className="text-muted hover:text-foreground">Connexion</Link>
            <Link href="/register">
              <Button className="w-full">Commencer</Button>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}