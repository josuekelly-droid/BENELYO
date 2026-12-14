'use client';

import { useEffect, useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  Loader2,
  Check,
  AlertCircle,
  User,
  Lock,
  Shield,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/auth/PasswordInput';

const EASE = [0.22, 1, 0.36, 1] as const;

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  kycStatus: string;
  role: string;
};

export default function SettingsPage() {
  const prefersReducedMotion = useReducedMotion();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Formulaire profil
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Formulaire mot de passe
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState(false);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        setUser(res.data.data);
        setProfile({
          firstName: res.data.data.firstName,
          lastName: res.data.data.lastName,
          phone: res.data.data.phone,
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', profile);
      setUser((u) => (u ? { ...u, ...data.data } : null));
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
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
      // Déconnecte l'utilisateur après 2s (toutes les sessions révoquées)
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } catch (err: any) {
      setPwdError(err.response?.data?.message || 'Erreur lors du changement.');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-4 py-8 md:px-8 lg:px-10 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
            Paramètres
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Gérez vos informations personnelles et la sécurité de votre compte.
          </p>
        </div>

        <div className="space-y-6">
          {/* Profil */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="rounded-2xl border border-border bg-background"
          >
            <div className="border-b border-border px-6 py-4 flex items-center gap-3">
              <User className="h-4 w-4 text-muted-2" />
              <h2 className="text-[15px] font-semibold">Informations personnelles</h2>
            </div>
            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              {profileError && (
                <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}
              {profileSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-3.5 py-2.5 text-[13px] text-success">
                  <Check className="h-4 w-4" />
                  Profil mis à jour
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">Email</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="flex h-11 w-full rounded-xl border border-border bg-surface-1 px-4 text-[14px] text-muted cursor-not-allowed"
                />
                <p className="mt-1 text-[11px] text-muted-2">
                  L&apos;email ne peut pas être modifié pour des raisons de sécurité.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">Prénom</label>
                  <input
                    type="text" required
                    value={profile.firstName}
                    onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">Nom</label>
                  <input
                    type="text" required
                    value={profile.lastName}
                    onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">Téléphone</label>
                <input
                  type="tel" required
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingProfile} className="rounded-xl">
                  {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
                </Button>
              </div>
            </form>
          </motion.div>

          {/* KYC Status */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05, ease: EASE }}
            className="rounded-2xl border border-border bg-background"
          >
            <div className="border-b border-border px-6 py-4 flex items-center gap-3">
              <Shield className="h-4 w-4 text-muted-2" />
              <h2 className="text-[15px] font-semibold">Vérification d&apos;identité</h2>
            </div>
            <div className="p-6 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-medium">
                  Statut KYC :{' '}
                  <span className={
                    user.kycStatus === 'APPROVED' ? 'text-success' :
                    user.kycStatus === 'PENDING' ? 'text-warning' :
                    user.kycStatus === 'REJECTED' ? 'text-danger' : 'text-muted'
                  }>
                    {user.kycStatus === 'APPROVED' ? 'Vérifié' :
                     user.kycStatus === 'PENDING' ? 'En attente' :
                     user.kycStatus === 'REJECTED' ? 'Rejeté' : 'Non soumis'}
                  </span>
                </p>
                <p className="text-[12px] text-muted mt-1">
                  {user.kycStatus === 'APPROVED'
                    ? 'Vous pouvez effectuer des transferts.'
                    : 'Complétez votre KYC pour activer les transferts.'}
                </p>
              </div>
              {user.kycStatus !== 'APPROVED' && (
                <a href="/kyc">
                  <Button variant="secondary" size="sm" className="rounded-lg">
                    Compléter
                  </Button>
                </a>
              )}
            </div>
          </motion.div>

          {/* Mot de passe */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
            className="rounded-2xl border border-border bg-background"
          >
            <div className="border-b border-border px-6 py-4 flex items-center gap-3">
              <Lock className="h-4 w-4 text-muted-2" />
              <h2 className="text-[15px] font-semibold">Sécurité</h2>
            </div>
            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              {pwdError && (
                <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{pwdError}</span>
                </div>
              )}
              {pwdSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-3.5 py-2.5 text-[13px] text-success">
                  <Check className="h-4 w-4" />
                  Mot de passe modifié. Déconnexion...
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">Mot de passe actuel</label>
                <PasswordInput
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium">Nouveau mot de passe</label>
                <PasswordInput
                  required
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium">Confirmer</label>
                <PasswordInput
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingPwd} className="rounded-xl">
                  {savingPwd ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Modifier le mot de passe'}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}