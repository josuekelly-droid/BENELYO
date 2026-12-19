'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Loader2,
  Lock,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button, buttonVariants } from '@/components/ui/Button';
import { PasswordInput } from '@/components/auth/PasswordInput';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

type UserProfile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  kycStatus: string;
  role: string;
};

const KYC_META: Record<string, { label: string; className: string }> = {
  NOT_SUBMITTED: { label: 'Non soumis', className: 'bg-surface-2 text-muted' },
  PENDING: { label: 'En attente', className: 'bg-warning/10 text-warning' },
  APPROVED: { label: 'Vérifié', className: 'bg-success/10 text-success' },
  REJECTED: { label: 'Rejeté', className: 'bg-danger/10 text-danger' },
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const response = (err as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string' && response.data.message.trim()) {
      return response.data.message;
    }
  }
  return fallback;
};

export default function SettingsPage() {
  const prefersReducedMotion = useReducedMotion();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Formulaire profil
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Formulaire mot de passe
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState(false);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/auth/me');
      const data = res.data.data as UserProfile;
      setUser(data);
      setProfile({
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      });
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Impossible de charger votre profil.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const isProfileDirty = useMemo(() => {
    if (!user) return false;
    return (
      profile.firstName.trim() !== user.firstName ||
      profile.lastName.trim() !== user.lastName ||
      profile.phone.trim() !== user.phone
    );
  }, [profile, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);
    setSavingProfile(true);
    try {
      const payload = {
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        phone: profile.phone.trim(),
      };
      const { data } = await api.patch('/auth/profile', payload);
      setUser((u) => (u ? { ...u, ...data.data } : null));
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      setProfileError(getErrorMessage(err, 'Erreur lors de la mise à jour.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(false);

    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('Les mots de passe ne correspondent pas.');
      return;
    }

    setSavingPwd(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdSuccess(true);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } catch (err) {
      setPwdError(getErrorMessage(err, 'Erreur lors du changement de mot de passe.'));
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-5 py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="text-[13px] text-muted">Chargement des paramètres…</p>
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6 md:px-10">
        <div className="rounded-3xl border border-danger/25 bg-danger/5 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h1 className="text-[16px] font-semibold text-foreground">
                Impossible de charger vos paramètres
              </h1>
              <p className="mt-1 text-[13px] text-danger">{loadError || 'Erreur inconnue.'}</p>
              <Button size="sm" variant="secondary" onClick={fetchUser} className="mt-4">
                Réessayer
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const kycMeta = KYC_META[user.kycStatus] ?? {
    label: user.kycStatus,
    className: 'bg-surface-2 text-muted',
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-3xl px-5 py-6 sm:px-6 md:px-10 md:py-10">
        <header className="mb-8">
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-foreground sm:text-[28px] lg:text-[32px]">
            Paramètres
          </h1>
          <p className="mt-1.5 text-[14px] text-muted">
            Gérez vos informations personnelles et la sécurité de votre compte.
          </p>
        </header>

        <div className="space-y-6">
          {/* Profil */}
          <motion.section
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
            className="overflow-hidden rounded-3xl border border-border bg-background"
          >
            <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                <UserIcon className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Informations personnelles
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 p-5 sm:p-6">
              {profileError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[13px] text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}
              {profileSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-[13px] text-success"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  Profil mis à jour.
                </div>
              )}

              <div>
                <label
                  htmlFor="profile-email"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  E-mail
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="flex h-11 w-full cursor-not-allowed rounded-xl border border-border bg-surface-1 px-4 text-[14px] text-muted"
                />
                <p className="mt-1.5 text-[11px] text-muted-2">
                  L&apos;e-mail ne peut pas être modifié pour des raisons de sécurité.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-first-name"
                    className="mb-1.5 block text-[13px] font-medium text-foreground"
                  >
                    Prénom
                  </label>
                  <input
                    id="profile-first-name"
                    type="text"
                    required
                    value={profile.firstName}
                    onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-last-name"
                    className="mb-1.5 block text-[13px] font-medium text-foreground"
                  >
                    Nom
                  </label>
                  <input
                    id="profile-last-name"
                    type="text"
                    required
                    value={profile.lastName}
                    onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Téléphone
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  required
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] text-foreground outline-none transition-colors focus:border-accent"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingProfile || !isProfileDirty}>
                  {savingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Enregistrer'
                  )}
                </Button>
              </div>
            </form>
          </motion.section>

          {/* Statut KYC */}
          <motion.section
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05, ease: EASE_EDITORIAL }}
            className="overflow-hidden rounded-3xl border border-border bg-background"
          >
            <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                <Shield className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Vérification d&apos;identité
              </h2>
            </div>

            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-[14px] font-semibold text-foreground">Statut KYC</p>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${kycMeta.className}`}
                  >
                    {kycMeta.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] text-muted">
                  {user.kycStatus === 'APPROVED'
                    ? 'Votre compte est vérifié : vous pouvez effectuer des transferts.'
                    : 'Complétez votre vérification d’identité pour activer les transferts.'}
                </p>
              </div>

              {user.kycStatus !== 'APPROVED' && (
                <Link
                  href="/kyc"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'self-start sm:self-auto shrink-0',
                  })}
                >
                  Compléter
                </Link>
              )}
            </div>
          </motion.section>

          {/* Sécurité / mot de passe */}
          <motion.section
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: EASE_EDITORIAL }}
            className="overflow-hidden rounded-3xl border border-border bg-background"
          >
            <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-1 text-muted">
                <Lock className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">Sécurité</h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 p-5 sm:p-6">
              <p className="text-[12px] text-muted-2">
                La modification du mot de passe déconnecte toutes vos sessions actives.
              </p>

              {pwdError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[13px] text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{pwdError}</span>
                </div>
              )}
              {pwdSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-[13px] text-success"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  Mot de passe modifié. Redirection vers la connexion…
                </div>
              )}

              <div>
                <label
                  htmlFor="pwd-current"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Mot de passe actuel
                </label>
                <PasswordInput
                  id="pwd-current"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                  }
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label
                  htmlFor="pwd-new"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Nouveau mot de passe
                </label>
                <PasswordInput
                  id="pwd-new"
                  required
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label
                  htmlFor="pwd-confirm"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Confirmer le nouveau mot de passe
                </label>
                <PasswordInput
                  id="pwd-confirm"
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, confirmPassword: e.target.value })
                  }
                  placeholder="••••••••"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingPwd}>
                  {savingPwd ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Modifier le mot de passe'
                  )}
                </Button>
              </div>
            </form>
          </motion.section>
        </div>
      </div>
    </MotionConfig>
  );
}