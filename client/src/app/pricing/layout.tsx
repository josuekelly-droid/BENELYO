import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tarifs — BENELYO',
  description:
    'Tarifs transparents : 3,5 % de frais carte + 5,5 % de frais de service. Taux verrouillé à 650 XOF/€. Aucun frais caché.',
  alternates: { canonical: '/pricing' },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}