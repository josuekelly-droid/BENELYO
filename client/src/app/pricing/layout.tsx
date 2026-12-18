import type { Metadata } from 'next';

type PublicSettings = {
  exchangeRate?: number;
  commissionRate?: number;
  cardFeeRate?: number;
};

const fmtPct = (v: number) => {
  const r = Math.round(v * 1000) / 10;
  return Number.isInteger(r) ? r.toString() : r.toFixed(1).replace('.', ',');
};

const fmtXof = (v: number) => Math.round(v).toLocaleString('fr-FR');

export async function generateMetadata(): Promise<Metadata> {
  const fallbackDescription =
    'Tarifs transparents pour vos transferts France — Bénin : frais carte, frais de service et taux de change verrouillé affichés avant validation. Aucun frais caché.';

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) throw new Error('API URL manquante');

    const res = await fetch(`${apiUrl}/settings/public`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error('Erreur API');

    const json = await res.json();
    const s = (json?.data ?? json) as PublicSettings;

    const hasNumbers =
      typeof s.exchangeRate === 'number' &&
      typeof s.commissionRate === 'number' &&
      typeof s.cardFeeRate === 'number';

    const description = hasNumbers
      ? `Tarifs transparents : ${fmtPct(s.cardFeeRate!)} % de frais carte + ${fmtPct(
          s.commissionRate!
        )} % de frais de service. Taux verrouillé à ${fmtXof(
          s.exchangeRate!
        )} XOF/€. Aucun frais caché.`
      : fallbackDescription;

    return {
      title: 'Tarifs',
      description,
      alternates: { canonical: '/pricing' },
    };
  } catch {
    return {
      title: 'Tarifs — BENELYO',
      description: fallbackDescription,
      alternates: { canonical: '/pricing' },
    };
  }
}

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}