import Link from 'next/link';
import { LegalLayout } from '@/components/layout/LegalLayout';

export default function PrivacyPage() {
  const sections = [
    {
      id: 'responsable',
      title: 'Responsable du traitement',
      content: (
        <p>
          Le responsable du traitement des données personnelles est{' '}
          <strong>Corie Marie Hélène Berclaz</strong>, dont le siège social est
          situé à <strong>PARIS</strong>. Contact DPO :{' '}
          <a href="mailto:benelyo.sa@gmail.com">benelyo.sa@gmail.com</a>.
        </p>
      ),
    },
    {
      id: 'donnees',
      title: 'Données collectées',
      content: (
        <>
          <p>BENELYO collecte les catégories de données suivantes :</p>
          <ul>
            <li>
              <strong>Identité :</strong> nom, prénom, date de naissance, pièce
              d&apos;identité (KYC)
            </li>
            <li>
              <strong>Coordonnées :</strong> email, téléphone, adresse postale
            </li>
            <li>
              <strong>Données financières :</strong> transactions, montants,
              moyen de paiement, bénéficiaires
            </li>
            <li>
              <strong>Données techniques :</strong> adresse IP, logs de
              connexion, empreinte navigateur
            </li>
          </ul>
        </>
      ),
    },
    {
      id: 'finalites',
      title: 'Finalités du traitement',
      content: (
        <>
          <p>Vos données sont traitées pour :</p>
          <ul>
            <li>Exécuter vos transferts et gérer votre compte</li>
            <li>Vérifier votre identité (obligation LCB-FT)</li>
            <li>Détecter et prévenir la fraude</li>
            <li>Respecter nos obligations légales et comptables</li>
            <li>Vous envoyer des communications transactionnelles</li>
          </ul>
        </>
      ),
    },
    {
      id: 'base-legale',
      title: 'Base légale',
      content: (
        <>
          <p>Les traitements reposent sur :</p>
          <ul>
            <li>
              <strong>L&apos;exécution du contrat</strong> (gestion du compte et
              des transferts, régie par les{' '}
              <Link href="/terms">Conditions générales d&apos;utilisation</Link>)
            </li>
            <li>
              <strong>L&apos;obligation légale</strong> (KYC, LCB-FT, conservation
              comptable)
            </li>
            <li>
              <strong>L&apos;intérêt légitime</strong> (prévention fraude,
              sécurité)
            </li>
            <li>
              <strong>Le consentement</strong> (communications marketing
              optionnelles)
            </li>
          </ul>
        </>
      ),
    },
    {
      id: 'duree',
      title: 'Durée de conservation',
      content: (
        <ul>
          <li>
            <strong>Données KYC :</strong> 5 ans après la fin de la relation
            contractuelle (obligation LCB-FT)
          </li>
          <li>
            <strong>Données transactionnelles :</strong> 10 ans (obligation
            comptable)
          </li>
          <li>
            <strong>Logs techniques :</strong> 12 mois
          </li>
          <li>
            <strong>Compte inactif :</strong> suppression après 3 ans
            d&apos;inactivité
          </li>
        </ul>
      ),
    },
    {
      id: 'destinataires',
      title: 'Destinataires',
      content: (
        <>
          <p>Vos données peuvent être transmises à :</p>
          <ul>
            <li>
              <strong>Visa/Mastercard</strong> (réseau de paiement) pour le
              traitement des transactions
            </li>
            <li>
              <strong>Opérateurs Mobile Money</strong> (MTN, Moov) pour
              l&apos;exécution des décaissements
            </li>
            <li>
              <strong>Autorités compétentes</strong> sur réquisition légale
            </li>
          </ul>
          <p>
            Aucune donnée n&apos;est revendue à des tiers à des fins
            publicitaires.
          </p>
        </>
      ),
    },
    {
      id: 'transferts',
      title: 'Transferts hors UE',
      content: (
        <p>
          L&apos;exécution des transferts implique la transmission de certaines
          données (nom, téléphone du bénéficiaire) aux opérateurs Mobile Money
          situés au Bénin. Ces transferts sont encadrés par des garanties
          appropriées conformément au RGPD (article 46).
        </p>
      ),
    },
    {
      id: 'droits',
      title: 'Vos droits',
      content: (
        <>
          <p>Conformément au RGPD, vous disposez des droits suivants :</p>
          <ul>
            <li>Droit d&apos;accès à vos données</li>
            <li>Droit de rectification</li>
            <li>
              Droit à l&apos;effacement (dans les limites des obligations
              légales)
            </li>
            <li>Droit à la limitation du traitement</li>
            <li>Droit à la portabilité</li>
            <li>Droit d&apos;opposition</li>
          </ul>
          <p>
            Exercez ces droits à{' '}
            <a href="mailto:benelyo.sa@gmail.com">benelyo.sa@gmail.com</a>. Vous
            pouvez également introduire une réclamation auprès de la{' '}
            <a
              href="https://www.cnil.fr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="CNIL (ouvre un nouvel onglet)"
            >
              CNIL
            </a>
            .
          </p>
        </>
      ),
    },
    {
      id: 'securite',
      title: 'Sécurité',
      content: (
        <p>
          BENELYO met en œuvre des mesures techniques et organisationnelles pour
          protéger vos données : chiffrement TLS, hachage des mots de passe
          (bcrypt), sessions révocables, journalisation des accès, contrôle
          d&apos;accès par rôle.
        </p>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookies',
      content: (
        <p>
          BENELYO utilise uniquement des cookies strictement nécessaires au
          fonctionnement du service (session d&apos;authentification). Aucun
          cookie publicitaire ou de traçage tiers n&apos;est utilisé.
        </p>
      ),
    },
  ];

  return (
    <LegalLayout
      title="Politique de confidentialité"
      subtitle="Comment nous collectons, utilisons et protégeons vos données personnelles. Conforme au RGPD."
      lastUpdated="13 décembre 2026"
      sections={sections}
    />
  );
}