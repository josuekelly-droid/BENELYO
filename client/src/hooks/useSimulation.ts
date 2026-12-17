'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export type Simulation = {
  amountEur: string;
  totalAmountEur: string;
  cardFeeRate: string;
  cardFeeEur: string;
  commissionEur: string;
  netAmountEur: string;
  exchangeRate: string;
  grossAmountXof: string;
  amountXof: string;
};

type State = {
  data: Simulation | null;
  loading: boolean;
  error: string | null;
};

export function useSimulation(totalEur: number | null) {
  const [state, setState] = useState<State>({
    data: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (totalEur === null || !Number.isFinite(totalEur) || totalEur <= 0) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const { data } = await api.post(
          '/transactions/simulate',
          { totalEur },
          { signal: controller.signal }
        );
        setState({ data: data.data, loading: false, error: null });
      } catch (err: any) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        const message =
          err.response?.data?.message || 'Impossible de calculer la simulation';
        setState({ data: null, loading: false, error: message });
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [totalEur]);

  return state;
}