'use client';

import { useEffect, useState } from 'react';
import { Loader2, Check, AlertCircle, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

type Settings = {
  exchangeRate: string;
  commissionRate: string;
  cardFeeRate: string;
  minAmount: string;
  maxAmount: string;
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState({ exchangeRate: '', commissionRate: '', cardFeeRate: '', minAmount: '', maxAmount: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get('/admin/settings')
      .then((res) => {
        setSettings(res.data.data);
        setForm({
          exchangeRate: res.data.data.exchangeRate,
          commissionRate: (Number(res.data.data.commissionRate) * 100).toFixed(2),
          cardFeeRate: (Number(res.data.data.cardFeeRate) * 100).toFixed(2),
          minAmount: res.data.data.minAmount,
          maxAmount: res.data.data.maxAmount,
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        exchangeRate: Number(form.exchangeRate),
        commissionRate: Number(form.commissionRate) / 100,
        cardFeeRate: Number(form.cardFeeRate) / 100,
        minAmount: Number(form.minAmount),
        maxAmount: Number(form.maxAmount),
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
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
    <div className="px-6 py-10 md:px-10 lg:px-14 lg:py-14 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-[28px] font-semibold tracking-[-0.03em] md:text-[32px]">
          Paramètres financiers
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          Taux, commissions et limites globales. Les modifications
          s&apos;appliquent aux futures transactions uniquement.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-background p-6 md:p-8">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-3.5 py-2.5 text-[13px] text-success">
            <Check className="h-4 w-4" />
            Paramètres mis à jour
          </div>
        )}

        <div>
          <label className="mb-2 block text-[13px] font-medium">Taux de change (XOF / €)</label>
          <input
            type="number"
            step="0.01"
            required
            value={form.exchangeRate}
            onChange={(e) => setForm({ ...form, exchangeRate: e.target.value })}
            className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] outline-none focus:border-accent"
          />
          <p className="mt-1.5 text-[12px] text-muted-2">
            1 EUR = {form.exchangeRate} XOF (taux garanti à chaque transaction)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-[13px] font-medium">Frais de service (%)</label>
            <input
              type="number"
              step="0.1"
              required
              min="0"
              max="50"
              value={form.commissionRate}
              onChange={(e) => setForm({ ...form, commissionRate: e.target.value })}
              className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] outline-none focus:border-accent"
            />
            <p className="mt-1.5 text-[12px] text-muted-2">Marge BENELYO</p>
          </div>
          <div>
            <label className="mb-2 block text-[13px] font-medium">Frais carte bancaire (%)</label>
            <input
              type="number"
              step="0.1"
              required
              min="0"
              max="50"
              value={form.cardFeeRate}
              onChange={(e) => setForm({ ...form, cardFeeRate: e.target.value })}
              className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] outline-none focus:border-accent"
            />
            <p className="mt-1.5 text-[12px] text-muted-2">Coût réseau carte</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-[13px] font-medium">Montant minimum envoyé (€)</label>
            <input
              type="number"
              step="1"
              required
              min="1"
              value={form.minAmount}
              onChange={(e) => setForm({ ...form, minAmount: e.target.value })}
              className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="mb-2 block text-[13px] font-medium">Montant maximum envoyé (€)</label>
            <input
              type="number"
              step="1"
              required
              min="1"
              value={form.maxAmount}
              onChange={(e) => setForm({ ...form, maxAmount: e.target.value })}
              className="flex h-11 w-full rounded-xl border border-border bg-background px-4 font-mono text-[14px] outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Preview */}
        <div className="rounded-xl border border-border bg-surface-1 p-4">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
            Aperçu pour un transfert de {form.maxAmount} €
          </p>
          <div className="space-y-2 font-mono text-[12px]">
            <div className="flex justify-between">
              <span className="text-muted">Total débité</span>
              <span className="tabular-nums">{form.maxAmount} €</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">− Frais carte ({form.cardFeeRate} %)</span>
              <span className="tabular-nums text-muted">
                {(Number(form.maxAmount) * Number(form.cardFeeRate) / 100).toFixed(2)} €
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-muted">− Frais service ({form.commissionRate} %)</span>
              <span className="tabular-nums text-muted">
                {(Number(form.maxAmount) * (1 - Number(form.cardFeeRate) / 100) * Number(form.commissionRate) / 100).toFixed(2)} €
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={saving} className="rounded-xl">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-2" /> Enregistrer</>}
          </Button>
        </div>
      </form>
    </div>
  );
}