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
      <div className="container mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center group-hover:accent-glow transition-all">
            <span className="text-white font-bold text-sm">B</span>
          </div>
          <span className="font-bold text-lg tracking-tight">BENELYO</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          <Link href="#features" className="text-muted hover:text-foreground transition-colors">Fonctionnalités</Link>
          <Link href="#how" className="text-muted hover:text-foreground transition-colors">Comment ça marche</Link>
          <Link href="#pricing" className="text-muted hover:text-foreground transition-colors">Tarifs</Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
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

      {/* Menu mobile */}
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