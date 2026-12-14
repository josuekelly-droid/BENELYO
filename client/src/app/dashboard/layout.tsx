'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Send,
  Users,
  History,
  Settings,
  LogOut,
  Loader2,
  Menu,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type User = {
  firstName: string;
  lastName: string;
  email: string;
  kycStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  role: string;
};

const NAV = [
  { href: '/dashboard', label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: '/dashboard/transfer', label: 'Nouveau transfert', icon: Send },
  { href: '/dashboard/beneficiaries', label: 'Bénéficiaires', icon: Users },
  { href: '/dashboard/transactions', label: 'Historique', icon: History },
  { href: '/dashboard/settings', label: 'Paramètres', icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        setUser(res.data.data);
        if (res.data.data.kycStatus !== 'APPROVED' && pathname !== '/dashboard') {
          router.push('/kyc');
        }
      })
      .catch(() => router.push('/login?from=/dashboard'))
      .finally(() => setLoading(false));
  }, [router, pathname]);

  // Ferme le drawer quand on change de page
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Body scroll lock + Escape pour fermer le drawer mobile
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!user) return null;

  // Composant réutilisable : contenu de la nav (utilisé dans sidebar desktop ET drawer mobile)
  const NavContent = () => (
    <nav className="flex-1 space-y-1 px-3 py-6">
      {NAV.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== '/dashboard' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition-colors',
              isActive
                ? 'bg-accent/10 text-accent font-medium'
                : 'text-muted hover:bg-surface-1 hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
      {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
        <Link
          href="/admin/kyc"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-muted hover:bg-surface-1 hover:text-foreground transition-colors"
        >
          <Users className="h-4 w-4" />
          Admin KYC
        </Link>
      )}
    </nav>
  );

  // Footer user (info + logout) — réutilisé desktop et mobile
  const UserFooter = () => (
    <div className="border-t border-border p-4">
      <div className="mb-3">
        <p className="text-[13px] font-medium text-foreground truncate">
          {user.firstName} {user.lastName}
        </p>
        <p className="text-[11px] text-muted-2 truncate">{user.email}</p>
        {user.kycStatus === 'APPROVED' ? (
          <p className="mt-1 text-[10px] uppercase tracking-wider text-success font-medium">
            ✓ KYC vérifié
          </p>
        ) : (
          <Link
            href="/kyc"
            className="mt-1 text-[10px] uppercase tracking-wider text-warning font-medium hover:underline"
          >
            Compléter le KYC
          </Link>
        )}
      </div>
      <button
        onClick={handleLogout}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-muted hover:bg-surface-1 hover:text-foreground transition-colors"
      >
        <LogOut className="h-4 w-4" />
        Se déconnecter
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* ===== Header mobile ===== */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="text-[14px] font-bold tracking-[0.08em]">
            BENELYO
          </Link>
          <button
            type="button"
            aria-label="Ouvrir le menu"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-1 text-foreground hover:bg-surface-2 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* ===== Drawer mobile ===== */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              aria-hidden="true"
            />

            {/* Panel */}
            <motion.aside
              key="panel"
              initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: '-100%' } : { x: '-100%' }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-background border-r border-border lg:hidden"
            >
              <div className="flex h-14 items-center justify-between px-5 border-b border-border">
                <Link href="/" className="text-[15px] font-bold tracking-[0.08em]">
                  BENELYO
                </Link>
                <button
                  type="button"
                  aria-label="Fermer le menu"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-1 hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <NavContent />
              <UserFooter />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex">
        {/* ===== Sidebar desktop ===== */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:h-screen lg:sticky lg:top-0">
          <div className="flex h-16 items-center px-6 border-b border-border">
            <Link href="/" className="text-[15px] font-bold tracking-[0.08em]">
              BENELYO
            </Link>
          </div>

          <NavContent />
          <UserFooter />
        </aside>

        {/* ===== Contenu ===== */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}