'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type AdminUser = {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
};

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'] as const;

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrateur',
  SUPER_ADMIN: 'Super admin',
  FINANCIAL_MANAGER: 'Responsable finance',
  SUPPORT: 'Support',
};

const NAV = [
  { href: '/admin', label: 'Vue globale', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Utilisateurs', icon: Users },
  { href: '/admin/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/admin/kyc', label: 'KYC', icon: ShieldCheck },
  { href: '/admin/settings', label: 'Paramètres', icon: Settings },
] as const;

function BrandLogo() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="text-[15px] font-bold tracking-[0.08em] text-foreground">
        BENELYO
      </span>
      <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25 transition-transform duration-200 group-hover:rotate-45" />
    </Link>
  );
}

function SidebarNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Navigation admin" className="flex-1 space-y-1 px-3 py-6">
      {NAV.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== '/admin' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] transition-colors',
              isActive
                ? 'bg-accent/10 font-medium text-accent'
                : 'text-muted hover:bg-surface-1 hover:text-foreground'
            )}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={isActive ? 2.1 : 1.8} />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="pt-6">
        <div className="border-t border-border pt-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Retour au site</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}

function SidebarFooter({
  user,
  onLogout,
}: {
  user: AdminUser;
  onLogout: () => void;
}) {
  const initials =
    `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'A';

  return (
    <div className="border-t border-border p-4">
      <div className="mb-3 flex items-center gap-3 px-1">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-[12px] font-semibold text-foreground"
        >
          {initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-foreground">
            {user.firstName} {user.lastName}
          </p>
          <p className="truncate text-[11px] text-muted-2">{user.email}</p>
        </div>
      </div>

      <div className="mb-3 px-1">
        <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-accent">
          {ROLE_LABELS[user.role] ?? user.role.replaceAll('_', ' ')}
        </span>
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Se déconnecter
      </button>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (!active) return;
        const me = res.data.data as AdminUser;
        if (!ADMIN_ROLES.includes(me.role as (typeof ADMIN_ROLES)[number])) {
          router.replace('/dashboard');
          return;
        }
        setUser(me);
      })
      .catch(() => {
        if (active) router.replace('/login?from=/admin');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Vérification des accès…</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen overflow-x-clip bg-surface-1/60">
      {/* Header mobile */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-lg lg:hidden">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent">
              Admin
            </span>
            <Link
              href="/dashboard"
              aria-label="Retour au site"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Se déconnecter"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar desktop */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-background lg:flex">
          <div className="flex h-16 items-center justify-between border-b border-border px-6">
            <BrandLogo />
            <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
              Admin
            </span>
          </div>
          <SidebarNav pathname={pathname} />
          <SidebarFooter user={user} onLogout={handleLogout} />
        </aside>

        {/* Contenu principal */}
        <main className="min-w-0 flex-1 pb-24 lg:pb-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Bottom nav mobile */}
      <nav
        aria-label="Navigation admin mobile"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      >
        <div className="flex h-16 items-center justify-around px-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-1 flex-col items-center justify-center transition-colors',
                  isActive ? 'text-accent' : 'text-muted-2 active:text-muted'
                )}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl transition-colors duration-200',
                    isActive && 'bg-accent/10'
                  )}
                >
                  <Icon
                    className="h-[18px] w-[18px]"
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}