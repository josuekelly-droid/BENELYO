import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://benelyo.vercel.app';

export const metadata: Metadata = {
  // ✅ Base URL (obligatoire pour OG images et canonical)
  metadataBase: new URL(SITE_URL),

  // ✅ Title avec template (permet "Page — BENELYO" sur sous-pages)
  title: {
    default: 'BENELYO — Transferts France → Bénin en quelques minutes',
    template: '%s — BENELYO',
  },

  description:
    "Envoyez de l'argent au Bénin depuis la France. Paiement par carte, réception instantanée sur MTN MoMo ou Moov Money. Taux fixe verrouillé, frais transparents.",

  // ✅ SEO de base
  keywords: [
    'transfert argent',
    'France Bénin',
    'Mobile Money',
    'MTN MoMo',
    'Moov Money',
    'envoi argent Bénin',
    'transfert FCFA',
    'BENELYO',
  ],
  authors: [{ name: 'BENELYO', url: SITE_URL }],
  creator: 'BENELYO',
  publisher: 'BENELYO',

  // ✅ Canonical URL (évite le duplicate content)
  alternates: {
    canonical: '/',
  },

  // ✅ Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // ✅ Open Graph (WhatsApp, LinkedIn, Facebook, iMessage...)
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: SITE_URL,
    siteName: 'BENELYO',
    title: 'BENELYO — Transferts France → Bénin en quelques minutes',
    description:
      "Envoyez de l'argent au Bénin depuis la France. Paiement par carte, réception instantanée sur MTN MoMo ou Moov Money.",
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'BENELYO — Transferts France → Bénin',
      },
    ],
  },

  // ✅ Twitter / X Card
  twitter: {
    card: 'summary_large_image',
    title: 'BENELYO — Transferts France → Bénin',
    description:
      "Envoyez de l'argent au Bénin. Paiement par carte, réception Mobile Money instantanée.",
    images: ['/opengraph-image'],
    creator: '@benelyo',
  },

  // ✅ Icônes
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/apple-icon.png',
  },

  // ✅ App metadata
  applicationName: 'BENELYO',
  category: 'finance',
};

// ✅ Viewport séparé (Next.js 14+)
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

// ✅ JSON-LD Schema.org (rich snippets Google)
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FinancialService',
  name: 'BENELYO',
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  description:
    "Service de transfert d'argent France → Bénin. Paiement par carte bancaire, réception sur MTN MoMo ou Moov Money.",
  areaServed: [
    { '@type': 'Country', name: 'France' },
    { '@type': 'Country', name: 'Bénin' },
  ],
  currenciesAccepted: ['EUR', 'XOF'],
  paymentAccepted: 'Visa, Mastercard',
  priceRange: '€€',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* ✅ JSON-LD injecté une fois pour tout le site */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/* Preconnect pour les fonts (déjà chargées par geist, mais bon réflexe) */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}