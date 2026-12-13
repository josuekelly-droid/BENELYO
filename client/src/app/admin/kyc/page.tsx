'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Check, X, Loader2, FileImage } from 'lucide-react';

export default function AdminKycPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchPending = async () => {
    try {
      const { data } = await api.get('/kyc/admin/pending');
      setUsers(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (userId: string) => {
    if (!confirm('Approuver ce KYC ?')) return;
    try {
      await api.post(`/kyc/admin/${userId}/approve`);
      fetchPending();
    } catch (err) {
      alert('Erreur lors de l’approbation');
    }
  };

  const handleReject = async (userId: string) => {
    if (!rejectReason || rejectReason.length < 5) {
      alert('Veuillez indiquer un motif de rejet (min 5 caractères)');
      return;
    }
    try {
      await api.post(`/kyc/admin/${userId}/reject`, { reason: rejectReason });
      setRejectingId(null);
      setRejectReason('');
      fetchPending();
    } catch (err) {
      alert('Erreur lors du rejet');
    }
  };

  const viewDocument = async (docId: string) => {
    try {
      const response = await api.get(`/kyc/admin/${docId}/file`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      window.open(url, '_blank');
    } catch (err) {
      alert('Impossible d’ouvrir le document');
    }
  };

  if (loading) return <div className="p-10 text-center">Chargement...</div>;

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Demandes KYC en attente</h1>
      
      {users.length === 0 ? (
        <p className="text-muted">Aucune demande en attente.</p>
      ) : (
        <div className="space-y-4">
          {users.map((user) => (
            <div key={user.id} className="border border-border rounded-xl p-6 bg-background">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-lg font-semibold">{user.firstName} {user.lastName}</h2>
                  <p className="text-sm text-muted">{user.email} · {user.phone}</p>
                  <p className="text-sm text-muted">
                    {user.address}, {user.postalCode} {user.city}
                  </p>
                  <p className="text-sm text-muted">
                    Né(e) le : {new Date(user.dateOfBirth).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => handleApprove(user.id)} className="bg-success hover:bg-success/90">
                    <Check className="w-4 h-4 mr-1" /> Approuver
                  </Button>
                  <Button variant="secondary" onClick={() => setRejectingId(user.id)}>
                    <X className="w-4 h-4 mr-1" /> Rejeter
                  </Button>
                </div>
              </div>

              {rejectingId === user.id && (
                <div className="mt-4 p-4 border border-danger/30 bg-danger/5 rounded-lg space-y-3">
                  <input
                    type="text"
                    placeholder="Motif du rejet..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                  <div className="flex gap-2">
                    <Button onClick={() => handleReject(user.id)} variant="secondary">Confirmer le rejet</Button>
                    <Button onClick={() => setRejectingId(null)} variant="ghost">Annuler</Button>
                  </div>
                </div>
              )}

              <div className="mt-4 flex gap-2 border-t border-border pt-4">
                <p className="text-sm font-medium mr-2">Documents :</p>
                {user.kycDocuments.map((doc: any) => (
                  <Button key={doc.id} variant="secondary" onClick={() => viewDocument(doc.id)}>
                    <FileImage className="w-4 h-4 mr-1" />
                    {doc.type}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}