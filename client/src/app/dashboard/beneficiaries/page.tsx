'use client';

import { useEffect, useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { Plus, Trash2, Phone, Loader2, X, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const EASE = [0.22, 1, 0.36, 1] as const;

type Beneficiary = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  operator: 'MTN' | 'MOOV';
};

export default function BeneficiariesPage() {
  const prefersReducedMotion = useReducedMotion();
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Formulaire
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    operator: 'MTN' as 'MTN' | 'MOOV',
  });

  const fetchBeneficiaries = () => {
    setLoading(true);
    api.get('/beneficiaries')
      .then((res) => setBeneficiaries(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBeneficiaries();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      // Normalise le numéro béninois (ex: 90000000 -> +22990000000)
      let cleanPhone = form.phone.replace(/[\s\-\(\)\.]/g, '');
      if (!cleanPhone.startsWith('+229')) {
        cleanPhone = `+229${cleanPhone.replace(/^0+/, '')}`; // retire le 0 initial s'il y en a un
      }

      await api.post('/beneficiaries', { ...form, phone: cleanPhone });
      setIsModalOpen(false);
      setForm({ firstName: '', lastName: '', phone: '', operator: 'MTN' });
      fetchBeneficiaries();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce bénéficiaire ?')) return;
    try {
      await api.delete(`/beneficiaries/${id}`);
      fetchBeneficiaries();
    } catch (err) {
      alert('Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-16">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
              Bénéficiaires
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Gérez les destinataires de vos transferts vers le Bénin.
            </p>
          </div>
          <Button onClick={() => setIsModalOpen(true)} className="rounded-xl">
            <Plus className="h-4 w-4 mr-2" />
            Nouveau bénéficiaire
          </Button>
        </div>

        {/* Liste */}
        {beneficiaries.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface-1 p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 mb-4">
              <Plus className="h-6 w-6 text-muted-2" />
            </div>
            <h2 className="text-[16px] font-medium mb-1">Aucun bénéficiaire</h2>
            <p className="text-[13px] text-muted mb-6">
              Ajoutez votre premier destinataire pour commencer.
            </p>
            <Button onClick={() => setIsModalOpen(true)} variant="secondary" className="rounded-xl">
              Ajouter un bénéficiaire
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {beneficiaries.map((benef, i) => (
              <motion.div
                key={benef.id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
                className="group relative rounded-2xl border border-border bg-surface-1 p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent font-semibold">
                      {benef.firstName[0]}{benef.lastName[0]}
                    </div>
                    <div>
                      <p className="text-[15px] font-medium text-foreground">
                        {benef.firstName} {benef.lastName}
                      </p>
                      <p className="font-mono text-[12px] text-muted-2">
                        {benef.phone}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(benef.id)}
                    className="text-muted-2 hover:text-danger opacity-0 group-hover:opacity-100 transition-all"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1">
                  <Phone className="h-3 w-3 text-muted" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] font-semibold">
                    {benef.operator === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Modal d'ajout */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[18px] font-semibold">Nouveau bénéficiaire</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-muted hover:text-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium">Prénom</label>
                    <input
                      type="text" required
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium">Nom</label>
                    <input
                      type="text" required
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">Numéro Mobile Money</label>
                  <input
                    type="tel" required
                    placeholder="Ex: 90000000 ou +22990000000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">Opérateur</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['MTN', 'MOOV'] as const).map((op) => (
                      <button
                        key={op} type="button"
                        onClick={() => setForm({ ...form, operator: op })}
                        className={`flex h-11 items-center justify-center rounded-xl border text-[14px] font-medium transition-colors ${
                          form.operator === op
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-border bg-background text-muted hover:border-border-strong'
                        }`}
                      >
                        {op === 'MTN' ? 'MTN MoMo' : 'Moov Money'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" size="lg" className="w-full rounded-xl" disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}