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

function parseSettings(raw: Record<string, unknown>): PublicSettings | undefined {
  const parsed: PublicSettings = {
    exchangeRate: Number(raw.exchangeRate),
    commissionRate: Number(raw.commissionRate),
    cardFeeRate: Number(raw.cardFeeRate),
    minAmount: Number(raw.minAmount),
    maxAmount: Number(raw.maxAmount),
  };

  const valid =
    Number.isFinite(parsed.exchangeRate) &&
    Number.isFinite(parsed.commissionRate) &&
    Number.isFinite(parsed.cardFeeRate) &&
    Number.isFinite(parsed.minAmount) &&
    Number.isFinite(parsed.maxAmount) &&
    parsed.minAmount > 0 &&
    parsed.maxAmount >= parsed.minAmount;

  return valid ? parsed : undefined;
}

/**
 * Retourne :
 * - `null`      : chargement en cours
 * - `undefined` : erreur ou données invalides (aucun fallback codé en dur)
 * - `PublicSettings` : valeurs réelles issues de la base de données
 */
export function usePublicSettings(): PublicSettings | null | undefined {
  const [settings, setSettings] = useState<PublicSettings | null | undefined>(null);

  useEffect(() => {
    let active = true;

    api
      .get<{ data: Record<string, unknown> }>('/settings/public')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        setSettings(data ? parseSettings(data) : undefined);
      })
      .catch(() => {
        if (!active) return;
        setSettings(undefined);
      });

    return () => {
      active = false;
    };
  }, []);

  return settings;
}