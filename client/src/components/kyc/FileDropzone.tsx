'use client';

import { useRef, useState } from 'react';
import { UploadCloud, Check, X, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';

type Props = {
  type: 'ID_FRONT' | 'ID_BACK' | 'SELFIE' | 'PROOF_ADDRESS';
  label: string;
  onUploadedAction: (docId: string) => void;
};

export function FileDropzone({ type, label, onUploadedAction }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [fileName, setFileName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleUpload = async (file: File) => {
    // ✅ Limite passée à 10 Mo (aligné sur le backend)
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Fichier trop lourd (max 10 Mo)');
      setStatus('error');
      return;
    }

    setFileName(file.name);
    setStatus('uploading');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('type', type);
    formData.append('document', file);

    try {
      const { data } = await api.post('/kyc/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatus('done');
      onUploadedAction(data.data.id);
    } catch (err: any) {
      setStatus('error');
      // ✅ Récupère le message précis renvoyé par le backend
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Erreur lors de l’envoi';
      setErrorMsg(msg);
      
      // ✅ Log de debug dans la console navigateur (F12)
      console.error('[UPLOAD ERROR]', {
        status: err.response?.status,
        data: err.response?.data,
      });
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUpload(file);
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={status === 'uploading' || status === 'done'}
        className={`flex w-full items-center justify-between rounded-xl border px-4 py-4 text-left transition-colors ${
          status === 'done'
            ? 'border-success/40 bg-success/5'
            : status === 'error'
            ? 'border-danger/40 bg-danger/5'
            : 'border-border bg-surface-1 hover:border-accent/50'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${
              status === 'done' ? 'bg-success/20 text-success' : 'bg-surface-2 text-muted'
            }`}
          >
            {status === 'done' ? <Check className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}
          </div>
          <div>
            <p className="text-[14px] font-medium text-foreground">{label}</p>
            <p className="text-[12px] text-muted-2">
              {status === 'done' ? fileName : 'JPEG, PNG ou PDF (max 10 Mo)'}
            </p>
          </div>
        </div>

        {status === 'uploading' && <Loader2 className="h-5 w-5 animate-spin text-accent" />}
        {status === 'error' && <X className="h-5 w-5 text-danger" />}
      </button>

      {status === 'error' && (
        <p className="mt-2 text-[12px] text-danger">{errorMsg}</p>
      )}
    </div>
  );
}