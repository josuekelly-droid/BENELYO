'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export type Simulation = {
  amountEur: string;
  commissionEur: string;
  netAmountEur: string;
  exchangeRate: string;
  grossAmountXof: string;
  amountXof: string;
  cardFeeRate?: string;
  cardFeeEur?: string;
  totalAmountEur?: string;
};

type State = {
  data: Simulation | null;
  loading: boolean;
  error: string | null;
};

export function useSimulation(amountEur: number | null) {
  const [state, setState] = useState<State>({
    data: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    // Montant invalide → pas d'appel
    if (amountEur === null || !Number.isFinite(amountEur)) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));

      try {
        const { data } = await api.post(
          '/transactions/simulate',
          { amountEur },
          { signal: controller.signal }
        );
        setState({ data: data.data, loading: false, error: null });
      } catch (err: any) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;

        const message =
          err.response?.data?.message ||
          'Impossible de calculer la simulation';
        setState({ data: null, loading: false, error: message });
      }
    }, 350); // debounce 350ms

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [amountEur]);

  return state;
}