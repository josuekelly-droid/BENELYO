'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export type PublicSettings = {
  exchangeRate: number;
  commissionRate: number;
  cardFeeRate: number;
  minAmount: number;
  maxAmount: number;
};

const FALLBACK: PublicSettings = {
  exchangeRate: 650,
  commissionRate: 0.02,
  cardFeeRate: 0.035,
  minAmount: 50,
  maxAmount: 3300,
};

export function usePublicSettings() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  useEffect(() => {
    api
      .get<{ data: PublicSettings }>('/settings/public')
      .then((res) => setSettings(res.data.data))
      .catch(() => {
        // Fallback silencieux : le site reste utilisable même si l'API down
        setSettings(FALLBACK);
      });
  }, []);

  return settings;
}