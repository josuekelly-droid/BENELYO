'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, User, ShieldCheck, Clock, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Header } from '@/components/layout/Header';

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  kycStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        setUser(res.data.data);
        // Si pas connecté, rediriger vers login
      })
      .catch(() => {
        router.push('/login?from=/dashboard');
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!user) return null;

  const kycBadge = {
    NOT_SUBMITTED: { label: 'Non soumis', color: 'text-muted', icon: AlertCircle },
    PENDING: { label: 'En attente', color: 'text-warning', icon: Clock },
    APPROVED: { label: 'Vérifié', color: 'text-success', icon: ShieldCheck },
    REJECTED: { label: 'Rejeté', color: 'text-danger', icon: AlertCircle },
  }[user.kycStatus];

  const KycIcon = kycBadge.icon;

  return (
    <>
      <Header />
      <main className="container mx-auto max-w-screen-2xl px-6 py-12 lg:py-20">
        <div className="mb-10">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Tableau de bord
          </p>
          <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[44px]">
            Bonjour, {user.firstName}.
          </h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Carte profil */}
          <div className="rounded-2xl border border-border bg-surface-1 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <User className="h-5 w-5" />
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                Profil
              </p>
            </div>
            <p className="text-[16px] font-semibold">{user.firstName} {user.lastName}</p>
            <p className="text-[13px] text-muted mt-1">{user.email}</p>
            <p className="text-[13px] text-muted">{user.phone}</p>
          </div>

          {/* Carte KYC */}
          <div className="rounded-2xl border border-border bg-surface-1 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 ${kycBadge.color}`}>
                <KycIcon className="h-5 w-5" />
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                Vérification KYC
              </p>
            </div>
            <p className={`text-[16px] font-semibold ${kycBadge.color}`}>
              {kycBadge.label}
            </p>
            {user.kycStatus !== 'APPROVED' && (
              <Link href="/kyc" className="mt-3 inline-flex items-center gap-1 text-[13px] text-accent hover:underline">
                Compléter mon dossier <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {/* Carte action rapide */}
          <div className="rounded-2xl border border-border bg-surface-1 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <ArrowRight className="h-5 w-5" />
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                Nouveau transfert
              </p>
            </div>
            {user.kycStatus === 'APPROVED' ? (
              <Link href="/transfer">
                <Button size="sm" className="rounded-xl w-full">Envoyer de l&apos;argent</Button>
              </Link>
            ) : (
              <p className="text-[13px] text-muted">
                Complétez votre KYC pour activer les transferts.
              </p>
            )}
          </div>
        </div>

        {/* Admin link */}
        {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
          <div className="mt-8 rounded-2xl border border-accent/30 bg-accent/5 p-6">
            <p className="text-[13px] text-accent font-medium mb-2">
              Zone administrateur
            </p>
            <Link href="/admin/kyc" className="text-[14px] text-foreground hover:underline">
              Voir les demandes KYC en attente →
            </Link>
          </div>
        )}
      </main>
    </>
  );
}