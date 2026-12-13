'use client';

import { useEffect, useMemo, useState } from 'react';

export type AntiBotValues = {
  honeypot: string;
  mathA: number;
  mathB: number;
  mathAnswer: number;
  formOpenedAt: number;
};

type Props = {
  onAntiBotChangeAction: (values: AntiBotValues) => void;
};

export function AntiBotFields({ onAntiBotChangeAction }: Props) {
  const [a, b] = useMemo(
    () => [
      Math.floor(Math.random() * 8) + 2,
      Math.floor(Math.random() * 8) + 2,
    ],
    []
  );
  const [answer, setAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    onAntiBotChangeAction({
      honeypot,
      mathA: a,
      mathB: b,
      mathAnswer: Number(answer) || 0,
      formOpenedAt: openedAt,
    });
  }, [answer, honeypot, a, b, openedAt, onAntiBotChangeAction]);

  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 'auto',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
        }}
      >
        <label htmlFor="website">Site web (laisser vide)</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div>
        <label
          htmlFor="mathAnswer"
          className="mb-1.5 block text-[13px] font-medium"
        >
          Combien font {a} + {b} ?{' '}
          <span className="text-muted-2">(anti-robot)</span>
        </label>
        <input
          id="mathAnswer"
          type="number"
          required
          inputMode="numeric"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Votre réponse"
          className="flex h-11 w-full rounded-xl border border-border bg-background px-4 text-[14px] outline-none focus:border-accent"
        />
      </div>
    </>
  );
}