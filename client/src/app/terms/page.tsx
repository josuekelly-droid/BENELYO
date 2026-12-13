'use client';

import { LegalLayout } from '@/components/layout/LegalLayout';
import { usePublicSettings } from '@/hooks/usePublicSettings';

export default function TermsPage() {
  const settings = usePublicSettings();

  // ✅ Valeurs dynamiques depuis la DB (fallback en cas de panne API)
  const rate = settings?.exchangeRate ?? 650;
  const commissionRate = settings?.commissionRate ?? 0.02;
  const commissionPercent = Math.round(commissionRate * 100);
  const minAmount = settings?.minAmount ?? 50;
  const maxAmount = settings?.maxAmount ?? 3000;

  const fmt = (n: number) => n.toLocaleString('fr-FR');

  const sections = [
    {
      id: 'objet',
      title: 'Objet du service',
      content: (
        <>
          <p>
            BENELYO est un service numérique permettant l&apos;envoi de fonds
            depuis la France vers le Bénin.
          </p>
          <p>
            Le corridor France → Bénin est le seul couvert par la présente
            version du service. Toute autre destination est exclue.
          </p>
        </>
      ),
    },
    {
      id: 'conditions',
      title: 'Conditions d\u2019accès',
      content: (
        <>
          <p>Pour utiliser BENELYO, vous devez :</p>
          <ul>
            <li>Être âgé de 18 ans révolus</li>
            <li>Résider en France métropolitaine</li>
            <li>
              Disposer d&apos;un compte bancaire éligible aux paiements par carte
            </li>
            <li>
              Compléter la vérification d&apos;identité (KYC) imposée par la
              réglementation
            </li>
          </ul>
          <p>
            L&apos;utilisation du service est strictement personnelle. Toute
            tentative de contournement des contrôles entraîne la suspension
            immédiate du compte.
          </p>
        </>
      ),
    },
    {
      id: 'tarifs',
      title: 'Frais et taux de change',
      content: (
        <>
          <p>
            BENELYO prélève une commission fixe de{' '}
            <strong>{commissionPercent} %</strong> sur le montant de chaque
            transfert, déduite du montant initial avant conversion.
          </p>
          <p>
            Le taux de change commercial est fixé à{' '}
            <strong>{fmt(rate)} XOF/€</strong> et verrouillé au moment de la
            validation du transfert. Ce taux est affiché à l&apos;utilisateur
            avant paiement et ne peut être modifié postérieurement.
          </p>
          <p>
            Montant minimum par transfert :{' '}
            <strong>{fmt(minAmount)} €</strong>. Montant maximum :{' '}
            <strong>{fmt(maxAmount)} €</strong>.
          </p>
        </>
      ),
    },
    {
      id: 'kyc',
      title: 'Vérification d\u2019identité (KYC)',
      content: (
        <>
          <p>
            Conformément à la réglementation LCB-FT (Lutte contre le blanchiment
            de capitaux et le financement du terrorisme), BENELYO procède à la
            vérification de l&apos;identité de chaque utilisateur avant tout
            transfert.
          </p>
          <p>
            Le défaut de vérification entraîne la suspension des fonctionnalités
            de transfert. Les documents collectés sont traités dans les
            conditions décrites dans la{' '}
            <a href="/privacy">Politique de confidentialité</a>.
          </p>
        </>
      ),
    },
    {
      id: 'delais',
      title: 'Délais et exécution',
      content: (
        <>
          <p>
            Les transferts sont exécutés vers les portefeuilles Mobile Money MTN
            MoMo ou Moov Money au Bénin. Le délai moyen constaté est de{' '}
            <strong>45 secondes</strong> après confirmation du paiement par
            carte.
          </p>
          <p>
            Certains transferts peuvent être retardés pour des raisons de
            vérification, de conformité ou de disponibilité des réseaux
            opérateurs. Aucun délai garanti ne peut être contractuellement
            annoncé.
          </p>
        </>
      ),
    },
    {
      id: 'echec',
      title: 'Échec et remboursement',
      content: (
        <>
          <p>
            En cas d&apos;échec de décaissement vers le bénéficiaire (numéro
            invalide, opérateur indisponible, rejet Mobile Money), BENELYO
            procède au remboursement du montant débité sur la carte bancaire de
            l&apos;expéditeur, sous un délai indicatif de{' '}
            <strong>30 jours ouvrés</strong>.
          </p>
          <p>
            Le remboursement peut faire l&apos;objet d&apos;une vérification
            préalable via le service client.
          </p>
        </>
      ),
    },
    {
      id: 'resiliation',
      title: 'Résiliation',
      content: (
        <>
          <p>
            Vous pouvez demander la clôture de votre compte à tout moment par
            email à{' '}
            <a href="mailto:benelyo.sa@gmail.com">benelyo.sa@gmail.com</a>. La
            clôture ne supprime pas les obligations légales de conservation des
            données (voir Politique de confidentialité).
          </p>
          <p>
            BENELYO peut suspendre ou résilier un compte en cas de fraude
            suspectée, de non-conformité KYC, ou de violation des présentes
            conditions.
          </p>
        </>
      ),
    },
    {
      id: 'responsabilite',
      title: 'Responsabilité',
      content: (
        <>
          <p>
            BENELYO met en œuvre les moyens raisonnables pour assurer la
            disponibilité et la sécurité du service. La responsabilité de
            BENELYO ne saurait être engagée en cas de force majeure, de
            défaillance d&apos;un opérateur Mobile Money, ou d&apos;utilisation
            frauduleuse des identifiants par un tiers.
          </p>
        </>
      ),
    },
    {
      id: 'droit',
      title: 'Droit applicable',
      content: (
        <>
          <p>
            Les présentes conditions sont soumises au droit français. Tout
            litige relève de la compétence des tribunaux.
          </p>
        </>
      ),
    },
    {
      id: 'contact',
      title: 'Contact',
      content: (
        <>
          <p>
            Pour toute question relative aux présentes conditions :{' '}
            <a href="mailto:benelyo.sa@gmail.com">benelyo.sa@gmail.com</a>.
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalLayout
      title="Conditions générales d'utilisation"
      subtitle="Les règles qui encadrent votre utilisation de BENELYO. Rédigées pour être lues, pas contournées."
      lastUpdated="13 décembre 2026"
      sections={sections}
    />
  );
}