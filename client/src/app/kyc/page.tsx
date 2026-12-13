'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { FileDropzone } from '@/components/kyc/FileDropzone';

const EASE = [0.22, 1, 0.36, 1] as const;

export default function KycPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState<string>('NOT_SUBMITTED');
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, string>>({});
  
  // Formulaire
  const [form, setForm] = useState({
    dateOfBirth: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'FR',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get('/kyc/status')
      .then((res) => {
        setKycStatus(res.data.data.kycStatus);
        if (res.data.data.dateOfBirth) {
          setForm({
            dateOfBirth: res.data.data.dateOfBirth.split('T')[0],
            address: res.data.data.address || '',
            city: res.data.data.city || '',
            postalCode: res.data.data.postalCode || '',
            country: res.data.data.country || 'FR',
          });
        }
        // Charge les docs existants s'ils sont déjà uploadés
        const existingDocs: Record<string, string> = {};
        res.data.data.kycDocuments?.forEach((doc: any) => {
          existingDocs[doc.type] = doc.id;
        });
        setUploadedDocs(existingDocs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    try {
      await api.post('/kyc/submit', form);
      setKycStatus('PENDING');
    } catch (err: any) {
      const details = err.response?.data?.errors;
      if (Array.isArray(details) && details.length > 0) {
        setError(details.map((d: any) => `${d.field} : ${d.message}`).join(' · '));
      } else {
        setError(err.response?.data?.message || 'Erreur lors de la soumission.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  // Vue "En attente"
  if (kycStatus === 'PENDING') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-accent/30 bg-accent/10">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
          <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.02em]">Vérification en cours</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Votre dossier est en cours d'examen par notre équipe. Cela prend généralement moins de 24 heures.
          </p>
          <Link href="/" className="mt-8 inline-block text-[14px] text-accent hover:underline">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  // Vue "Approuvé"
  if (kycStatus === 'APPROVED') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-success/30 bg-success/10">
            <CheckCircle2 className="h-8 w-8 text-success" />
          </div>
          <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.02em]">Identité vérifiée</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Votre compte est validé. Vous pouvez désormais effectuer des transferts vers le Bénin en toute sécurité.
          </p>
          <Link href="/" className="mt-8 block">
            <Button size="lg" className="w-full rounded-xl">Faire un transfert</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Vue "Formulaire" (NOT_SUBMITTED ou REJECTED)
  return (
    <MotionConfig reducedMotion="user">
      <div className="container mx-auto max-w-screen-2xl px-6 py-12 lg:py-20">
        <div className="grid lg:grid-cols-[1fr_1.2fr] gap-12 lg:gap-20 items-start">
          
          {/* Colonne gauche - Contexte */}
          <div className="lg:sticky lg:top-24">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Vérification d'identité
            </p>
            <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[44px]">
              Sécurisez votre compte.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted max-w-sm">
              Conformément à la réglementation LCB-FT, nous devons vérifier votre identité avant tout transfert.
            </p>
            
            <div className="mt-8 space-y-4 rounded-2xl border border-border bg-surface-1 p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-accent shrink-0" />
                <p className="text-[13px] text-muted leading-relaxed">
                  Vos documents sont chiffrés (AES-256) et ne sont consultés que par nos agents habilités.
                </p>
              </div>
            </div>
          </div>

          {/* Colonne droite - Formulaire */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="rounded-3xl border border-border bg-background p-6 md:p-8"
          >
            {kycStatus === 'REJECTED' && (
              <div className="mb-6 rounded-xl border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger">
                Votre précédent dossier a été rejeté. Veuillez vérifier vos informations et soumettre à nouveau.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Étape 1 : Infos */}
              <div>
                <h2 className="text-[18px] font-semibold mb-4">1. Informations personnelles</h2>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium">Date de naissance</label>
                    <input
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium">Adresse complète</label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                      placeholder="12 rue de la Paix"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium">Code postal</label>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={form.postalCode}
                        onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                        className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                        placeholder="75002"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium">Ville</label>
                      <input
                        type="text"
                        required
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                        placeholder="Paris"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Étape 2 : Documents */}
              <div className="pt-4 border-t border-border">
                <h2 className="text-[18px] font-semibold mb-4">2. Vérification des documents</h2>
                <div className="space-y-3">
                  <FileDropzone
  type="ID_FRONT"
  label="Pièce d'identité (Recto)"
  onUploadedAction={(id) => setUploadedDocs({ ...uploadedDocs, ID_FRONT: id })}
/>
                  <FileDropzone
  type="ID_BACK"
  label="Pièce d'identité (Verso)"
  onUploadedAction={(id) => setUploadedDocs({ ...uploadedDocs, ID_BACK: id })}
/>
                  <FileDropzone
  type="SELFIE"
  label="Selfie avec la pièce d'identité"
  onUploadedAction={(id) => setUploadedDocs({ ...uploadedDocs, SELFIE: id })}
/>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[13px] text-danger">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full rounded-xl"
                disabled={submitting || !uploadedDocs.ID_FRONT || !uploadedDocs.ID_BACK || !uploadedDocs.SELFIE}
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Soumission...</>
                ) : (
                  <>Soumettre mon dossier <ArrowRight className="h-4 w-4" /></>
                )}
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}