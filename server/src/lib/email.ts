// Envoi d'emails via l'API HTTP de Brevo (port 443)

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_API_KEY = process.env.BREVO_API_KEY;

const rawFrom = process.env.EMAIL_FROM || 'contact@vortexa.monster';
const emailMatch = rawFrom.match(/<(.+)>/);
const SENDER_EMAIL = emailMatch ? emailMatch[1].trim() : rawFrom.trim();
const SENDER_NAME = 'BENELYO';

const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'benelyo.sa@gmail.com';
const CURRENT_YEAR = new Date().getFullYear();

if (!BREVO_API_KEY) {
  console.error('[EMAIL] ⚠️ BREVO_API_KEY manquante. Les emails ne partiront pas.');
} else {
  console.log(`[EMAIL] Brevo API configurée ✅ (sender: ${SENDER_EMAIL})`);
}

// ============================================================
// UTILITAIRES SÉCURITÉ & FORMATAGE
// ============================================================

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const shortRef = (reference: string): string => escapeHtml(reference.slice(0, 8));

const FONT_SANS =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const FONT_MONO =
  "ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation Mono',monospace";

// ============================================================
// FONCTION D'ENVOI
// ============================================================

async function sendViaBrevo(
  to: string,
  subject: string,
  htmlContent: string,
  textContent: string
): Promise<void> {
  if (!BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY non configurée');
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: SENDER_NAME, email: SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent,
      textContent,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[EMAIL] Erreur Brevo (${response.status}):`, errorBody);
    throw new Error(`Brevo API ${response.status}: ${errorBody}`);
  }

  const result = (await response.json()) as { messageId?: string };
  console.log(`[EMAIL] ✅ Envoyé à ${to} — id: ${result.messageId || 'n/a'}`);
}

// ============================================================
// COMPOSANTS DE TEMPLATE
// ============================================================

// Logo identique au Header du site : wordmark + carré accent arrondi
const LOGO_HTML = `
  <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
    <tr>
      <td style="padding:0 10px 0 0;vertical-align:middle;font-family:${FONT_SANS};font-size:15px;font-weight:700;letter-spacing:0.08em;color:#111111;line-height:1;">BENELYO</td>
      <td style="padding:0;vertical-align:middle;line-height:1;">
        <div style="width:8px;height:8px;border:1px solid #5266eb;background:rgba(82,102,235,0.22);border-radius:3px;"></div>
      </td>
    </tr>
  </table>
`;

type BadgeTone = 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

const BADGE_STYLES: Record<BadgeTone, { bg: string; border: string; text: string }> = {
  accent: { bg: '#eef0fd', border: '#c7cff9', text: '#3b4fd8' },
  success: { bg: '#ecfdf3', border: '#a7f3d0', text: '#166534' },
  warning: { bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
  danger: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
  neutral: { bg: '#f4f4f5', border: '#e4e4e7', text: '#3f3f46' },
};

const BADGE_HTML = (label: string, tone: BadgeTone = 'accent') => {
  const s = BADGE_STYLES[tone];
  return `
    <span style="display:inline-block;padding:5px 11px;border-radius:999px;background:${s.bg};border:1px solid ${s.border};color:${s.text};font-family:${FONT_MONO};font-size:11px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;margin:0 0 18px;">
      ${escapeHtml(label)}
    </span>
  `;
};

const TITLE_HTML = (text: string) =>
  `<h1 style="font-family:${FONT_SANS};font-size:24px;font-weight:600;line-height:1.25;letter-spacing:-0.025em;color:#0b0c10;margin:0 0 14px;">${text}</h1>`;

const PARAGRAPH_HTML = (html: string, marginBottom = 14) =>
  `<p style="font-family:${FONT_SANS};font-size:15px;line-height:1.65;color:#52525b;margin:0 0 ${marginBottom}px;">${html}</p>`;

const BUTTON_HTML = (
  href: string,
  label: string,
  variant: 'primary' | 'secondary' = 'primary',
  showFallbackUrl = false
) => {
  const isPrimary = variant === 'primary';
  const style = isPrimary
    ? `display:inline-block;background:#5266eb;color:#ffffff;font-family:${FONT_SANS};font-weight:600;font-size:14px;line-height:1;padding:14px 26px;border-radius:12px;text-decoration:none;`
    : `display:inline-block;background:#eef0fd;color:#5266eb;border:1px solid #c7cff9;font-family:${FONT_SANS};font-weight:600;font-size:14px;line-height:1;padding:13px 24px;border-radius:12px;text-decoration:none;`;

  const safeHref = escapeHtml(href);

  return `
    <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="margin:24px 0 16px;">
      <tr>
        <td>
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="${style}">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>
    ${
      showFallbackUrl
        ? `<p style="font-family:${FONT_SANS};font-size:12px;line-height:1.5;color:#71717a;margin:0 0 16px;word-break:break-all;">
            Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>
            <a href="${safeHref}" style="color:#5266eb;text-decoration:underline;">${safeHref}</a>
          </p>`
        : ''
    }
  `;
};

type InfoRow = {
  label: string;
  value: string;
  color?: string;
  mono?: boolean;
};

const INFO_TABLE = (
  rows: InfoRow[],
  bgColor = '#f7f7f8',
  borderColor = '#e5e7eb'
) => `
  <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;border-collapse:separate;border-spacing:0;margin:22px 0;background:${bgColor};border:1px solid ${borderColor};border-radius:14px;overflow:hidden;">
    ${rows
      .map(
        (r, i) => `
      <tr>
        <td style="padding:13px 16px;color:#52525b;font-family:${FONT_SANS};font-size:13px;line-height:1.4;${
          i > 0 ? `border-top:1px solid ${borderColor};` : ''
        }">${escapeHtml(r.label)}</td>
        <td style="padding:13px 16px;text-align:right;font-family:${
          r.mono ? FONT_MONO : FONT_SANS
        };font-size:13px;font-weight:600;line-height:1.4;color:${
          r.color || '#111111'
        };${i > 0 ? `border-top:1px solid ${borderColor};` : ''}">${escapeHtml(
          r.value
        )}</td>
      </tr>`
      )
      .join('')}
  </table>
`;

const CALLOUT_HTML = (html: string, tone: 'neutral' | 'warning' | 'danger' | 'accent' = 'neutral') => {
  const palette = {
    neutral: { bg: '#f7f7f8', border: '#e5e7eb', text: '#52525b' },
    warning: { bg: '#fffbeb', border: '#fde68a', text: '#78350f' },
    danger: { bg: '#fef2f2', border: '#fecaca', text: '#7f1d1d' },
    accent: { bg: '#eef0fd', border: '#c7cff9', text: '#312e81' },
  }[tone];

  return `
    <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0;">
      <tr>
        <td style="background:${palette.bg};border:1px solid ${palette.border};border-radius:12px;padding:14px 16px;font-family:${FONT_SANS};font-size:13px;line-height:1.6;color:${palette.text};">
          ${html}
        </td>
      </tr>
    </table>
  `;
};

const STEPS_HTML = (steps: Array<{ title: string; desc: string }>) => `
  <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0;">
    ${steps
      .map(
        (step, i) => `
      <tr>
        <td style="width:28px;vertical-align:top;padding:0 12px ${
          i < steps.length - 1 ? '14px' : '0'
        } 0;">
          <div style="width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#eef0fd;border:1px solid #c7cff9;color:#5266eb;font-family:${FONT_MONO};font-size:11px;font-weight:700;">${
            i + 1
          }</div>
        </td>
        <td style="vertical-align:top;padding:0 0 ${
          i < steps.length - 1 ? '14px' : '0'
        } 0;font-family:${FONT_SANS};">
          <div style="font-size:14px;font-weight:600;color:#111111;margin:0 0 2px;">${escapeHtml(
            step.title
          )}</div>
          <div style="font-size:13px;line-height:1.5;color:#52525b;">${escapeHtml(
            step.desc
          )}</div>
        </td>
      </tr>`
      )
      .join('')}
  </table>
`;

const BASE_HTML = (preheader: string, content: string) => `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>BENELYO</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f6f8;color:#111111;-webkit-font-smoothing:antialiased;">
  <!-- Préheader invisible pour l'aperçu boîte de réception -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;background-color:#f5f6f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;max-width:580px;">
          <!-- En-tête -->
          <tr>
            <td style="padding:0 4px 18px;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%;">
                <tr>
                  <td style="vertical-align:middle;">
                    <a href="${escapeHtml(FRONTEND_URL)}" style="text-decoration:none;">
                      ${LOGO_HTML}
                    </a>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#ffffff;border:1px solid #e5e7eb;font-family:${FONT_MONO};font-size:10px;font-weight:600;letter-spacing:0.08em;color:#52525b;">
                      EU &rarr; BJ
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Carte principale -->
          <tr>
            <td style="background:#ffffff;border:1px solid #e5e7eb;border-radius:20px;padding:36px 32px;">
              ${content}
            </td>
          </tr>

          <!-- Pied de page -->
          <tr>
            <td style="padding:22px 8px 0;text-align:center;font-family:${FONT_SANS};font-size:12px;line-height:1.6;color:#71717a;">
              <div style="margin-bottom:8px;">
                <a href="${escapeHtml(FRONTEND_URL)}/dashboard" style="color:#52525b;text-decoration:none;margin:0 8px;">Tableau de bord</a>
                &middot;
                <a href="${escapeHtml(FRONTEND_URL)}/pricing" style="color:#52525b;text-decoration:none;margin:0 8px;">Tarifs</a>
                &middot;
                <a href="${escapeHtml(FRONTEND_URL)}/terms" style="color:#52525b;text-decoration:none;margin:0 8px;">CGU</a>
                &middot;
                <a href="${escapeHtml(FRONTEND_URL)}/privacy" style="color:#52525b;text-decoration:none;margin:0 8px;">Confidentialité</a>
              </div>
              <div style="color:#71717a;">
                BENELYO &mdash; Transferts Europe &rarr; Bénin<br />
                Une question ? Contactez <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#5266eb;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a>.<br />
                Cet email a été envoyé automatiquement. Merci de ne pas y répondre.<br />
                &copy; ${CURRENT_YEAR} BENELYO. Tous droits réservés.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

// ============================================================
// AUTH
// ============================================================

export const sendVerificationEmail = async (
  to: string,
  firstName: string,
  token: string
) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/verify-email/${token}`;
  const subject = 'Vérifiez votre compte BENELYO';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Confirmez votre adresse email pour activer votre compte BENELYO (lien valable 24 h).',
      `
        ${BADGE_HTML('Activation de compte', 'accent')}
        ${TITLE_HTML(`Bonjour ${safeName},`)}
        ${PARAGRAPH_HTML(
          "Merci d'avoir créé votre compte BENELYO. Confirmez votre adresse email en cliquant sur le bouton ci-dessous pour activer votre accès."
        )}
        ${BUTTON_HTML(url, 'Vérifier mon compte', 'primary', true)}
        ${CALLOUT_HTML(
          "<strong>Durée de validité :</strong> ce lien expire dans <strong>24 heures</strong>. Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet email en toute sécurité.",
          'neutral'
        )}
      `
    ),
    `Bonjour ${firstName},\n\nMerci d'avoir créé votre compte BENELYO. Confirmez votre adresse email en ouvrant ce lien (valable 24 h) :\n${url}\n\nSi vous n'êtes pas à l'origine de cette inscription, ignorez cet email.\n\n— BENELYO`
  );
};

export const sendPasswordResetEmail = async (
  to: string,
  firstName: string,
  token: string
) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/reset-password/${token}`;
  const subject = 'Réinitialisation de votre mot de passe BENELYO';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Choisissez un nouveau mot de passe pour votre compte BENELYO (lien valable 1 h).',
      `
        ${BADGE_HTML('Sécurité', 'warning')}
        ${TITLE_HTML(`Bonjour ${safeName},`)}
        ${PARAGRAPH_HTML(
          'Nous avons reçu une demande de réinitialisation du mot de passe associé à votre compte BENELYO. Cliquez sur le bouton ci-dessous pour en définir un nouveau.'
        )}
        ${BUTTON_HTML(url, 'Réinitialiser mon mot de passe', 'primary', true)}
        ${CALLOUT_HTML(
          "<strong>Important :</strong> ce lien expire dans <strong>1 heure</strong> et ne peut être utilisé qu'une seule fois. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre mot de passe actuel reste inchangé.",
          'warning'
        )}
      `
    ),
    `Bonjour ${firstName},\n\nVous avez demandé à réinitialiser votre mot de passe BENELYO. Ouvrez ce lien (valable 1 h) :\n${url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\n— BENELYO`
  );
};

export const sendWelcomeEmail = async (to: string, firstName: string) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/kyc`;
  const subject = 'Bienvenue sur BENELYO';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Votre compte est actif. Finalisez votre vérification d’identité pour commencer à envoyer.',
      `
        ${BADGE_HTML('Compte activé', 'success')}
        ${TITLE_HTML(`Bienvenue ${safeName},`)}
        ${PARAGRAPH_HTML(
          'Votre adresse email est confirmée et votre compte BENELYO est désormais actif. Voici les étapes pour effectuer votre premier transfert vers le Bénin :'
        )}
        ${STEPS_HTML([
          {
            title: 'Vérifiez votre identité (KYC)',
            desc: 'Environ 2 minutes avec une pièce d’identité valide.',
          },
          {
            title: 'Ajoutez un bénéficiaire',
            desc: 'Un numéro MTN MoMo ou Moov Money au Bénin.',
          },
          {
            title: 'Envoyez en toute transparence',
            desc: 'Taux verrouillé et frais affichés avant validation par carte.',
          },
        ])}
        ${BUTTON_HTML(url, 'Vérifier mon identité')}
        ${PARAGRAPH_HTML(
          'Une fois votre identité validée par notre équipe, vous pourrez lancer votre premier transfert immédiatement.',
          0
        )}
      `
    ),
    `Bienvenue ${firstName},\n\nVotre adresse email est confirmée et votre compte BENELYO est actif.\nProchaine étape : vérifiez votre identité (KYC) pour activer les transferts :\n${url}\n\n— BENELYO`
  );
};

export const sendAccountAutoLockedEmail = async (
  to: string,
  firstName: string,
  minutes: number
) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/forgot-password`;
  const subject = 'Alerte sécurité — tentatives de connexion détectées';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `Votre compte est temporairement verrouillé pendant ${minutes} minutes par sécurité.`,
      `
        ${BADGE_HTML('Alerte sécurité', 'danger')}
        ${TITLE_HTML('Tentatives de connexion inhabituelles')}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, nous avons détecté plusieurs tentatives de connexion échouées sur votre compte BENELYO.`
        )}
        ${INFO_TABLE(
          [
            { label: 'Statut du compte', value: 'Verrouillé temporairement', color: '#991b1b' },
            { label: 'Durée du blocage', value: `${minutes} minutes`, mono: true },
          ],
          '#fef2f2',
          '#fecaca'
        )}
        ${PARAGRAPH_HTML(
          "Si vous êtes à l'origine de ces essais, patientez jusqu'à la fin du délai avant de vous reconnecter. Si ce n'est pas vous, nous vous recommandons de réinitialiser votre mot de passe dès maintenant."
        )}
        ${BUTTON_HTML(url, 'Changer mon mot de passe')}
      `
    ),
    `Bonjour ${firstName},\n\nPlusieurs tentatives de connexion échouées ont été détectées sur votre compte BENELYO.\nPar sécurité, votre compte est verrouillé pendant ${minutes} minutes.\n\nSi ce n'est pas vous, changez votre mot de passe dès maintenant :\n${url}\n\n— BENELYO`
  );
};

// ============================================================
// KYC
// ============================================================

export const sendKycApprovedEmail = async (to: string, firstName: string) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/dashboard/transfer`;
  const subject = 'Votre identité est vérifiée — transferts activés';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Bonne nouvelle : votre dossier KYC est validé. Vous pouvez envoyer vers le Bénin.',
      `
        ${BADGE_HTML('Identité vérifiée', 'success')}
        ${TITLE_HTML(`Tout est prêt, ${safeName}`)}
        ${PARAGRAPH_HTML(
          'Bonne nouvelle : votre dossier de vérification d’identité (KYC) a été validé par notre équipe. Les transferts Europe → Bénin sont désormais activés sur votre compte.'
        )}
        ${CALLOUT_HTML(
          'Les frais exacts et le montant reçu en XOF sont toujours affichés et verrouillés avant votre paiement par carte.',
          'accent'
        )}
        ${BUTTON_HTML(url, 'Faire un transfert')}
      `
    ),
    `Bonjour ${firstName},\n\nBonne nouvelle : votre dossier KYC a été validé. Vous pouvez désormais effectuer des transferts vers le Bénin :\n${url}\n\n— BENELYO`
  );
};

export const sendKycRejectedEmail = async (
  to: string,
  firstName: string,
  reason: string
) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/kyc`;
  const subject = 'Votre dossier KYC nécessite une correction';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Votre dossier KYC requiert une mise à jour avant validation.',
      `
        ${BADGE_HTML('Action requise', 'danger')}
        ${TITLE_HTML('Votre dossier KYC doit être corrigé')}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, notre équipe a examiné votre dossier KYC mais ne peut pas le valider en l'état.`
        )}
        ${INFO_TABLE(
          [{ label: 'Motif du rejet', value: reason, color: '#991b1b' }],
          '#fef2f2',
          '#fecaca'
        )}
        ${PARAGRAPH_HTML(
          'Vérifiez que vos documents sont nets, non expirés et parfaitement lisibles, puis que vos informations personnelles correspondent exactement à votre pièce d’identité.'
        )}
        ${BUTTON_HTML(url, 'Corriger mon dossier')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre dossier KYC ne peut pas être validé en l'état.\nMotif : ${reason}\n\nCorrigez et soumettez à nouveau votre dossier :\n${url}\n\n— BENELYO`
  );
};

// ============================================================
// BÉNÉFICIAIRES
// ============================================================

export const sendBeneficiaryAddedEmail = async (
  to: string,
  firstName: string,
  benefName: string,
  benefPhone: string,
  operator: 'MTN' | 'MOOV'
) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/dashboard/beneficiaries`;
  const operatorLabel = operator === 'MTN' ? 'MTN MoMo' : 'Moov Money';
  const subject = `Bénéficiaire ajouté — ${benefName}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `${benefName} (${operatorLabel}) a été ajouté à votre carnet de bénéficiaires.`,
      `
        ${BADGE_HTML('Carnet mis à jour', 'neutral')}
        ${TITLE_HTML('Nouveau bénéficiaire ajouté')}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, un nouveau bénéficiaire a bien été enregistré dans votre carnet BENELYO.`
        )}
        ${INFO_TABLE([
          { label: 'Nom', value: benefName },
          { label: 'Numéro', value: benefPhone, mono: true },
          { label: 'Opérateur', value: operatorLabel },
        ])}
        ${CALLOUT_HTML(
          `Si vous n'êtes pas à l'origine de cet ajout, contactez immédiatement notre support à <a href="mailto:${escapeHtml(
            SUPPORT_EMAIL
          )}" style="color:#5266eb;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a>.`,
          'neutral'
        )}
        ${BUTTON_HTML(url, 'Voir mes bénéficiaires', 'secondary')}
      `
    ),
    `Bonjour ${firstName},\n\nVous avez ajouté un nouveau bénéficiaire :\n- Nom : ${benefName}\n- Numéro : ${benefPhone}\n- Opérateur : ${operatorLabel}\n\nVoir mes bénéficiaires : ${url}\n\n— BENELYO`
  );
};

// ============================================================
// TRANSFERTS
// ============================================================

export const sendTransferConfirmedEmail = async (
  to: string,
  firstName: string,
  reference: string,
  amountEur: string,
  amountXof: string,
  beneficiaryName: string
) => {
  const safeName = escapeHtml(firstName);
  const safeBenef = escapeHtml(beneficiaryName);
  const ref = shortRef(reference);
  const url = `${FRONTEND_URL}/dashboard/transactions`;
  const subject = `Paiement reçu — Transfert #${reference.slice(0, 8)}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `Paiement confirmé pour #${reference.slice(0, 8)}. Décaissement en cours vers ${beneficiaryName}.`,
      `
        ${BADGE_HTML('Paiement reçu', 'accent')}
        ${TITLE_HTML(`Transfert #${ref} en cours`)}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, votre paiement a bien été confirmé. Nous procédons maintenant au décaissement vers <strong>${safeBenef}</strong>.`
        )}
        ${INFO_TABLE([
          { label: 'Référence', value: `#${reference.slice(0, 8)}`, mono: true },
          { label: 'Bénéficiaire', value: beneficiaryName },
          { label: 'Montant envoyé', value: `${amountEur} €`, mono: true },
          { label: 'Bénéficiaire reçoit', value: `${amountXof} XOF`, color: '#5266eb', mono: true },
        ])}
        ${PARAGRAPH_HTML(
          'Vous recevrez une nouvelle notification dès que les fonds seront disponibles sur le portefeuille Mobile Money du bénéficiaire.'
        )}
        ${BUTTON_HTML(url, 'Suivre mon transfert')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre paiement pour le transfert #${reference.slice(0, 8)} est reçu.\n- Bénéficiaire : ${beneficiaryName}\n- Montant envoyé : ${amountEur} €\n- Bénéficiaire reçoit : ${amountXof} XOF\n\nSuivre le transfert : ${url}\n\n— BENELYO`
  );
};

export const sendTransferSuccessEmail = async (
  to: string,
  firstName: string,
  reference: string,
  amountXof: string,
  beneficiaryName: string,
  beneficiaryPhone: string
) => {
  const safeName = escapeHtml(firstName);
  const ref = shortRef(reference);
  const url = `${FRONTEND_URL}/dashboard/transactions`;
  const subject = `Transfert livré — #${reference.slice(0, 8)}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `${amountXof} XOF ont bien été livrés à ${beneficiaryName}.`,
      `
        ${BADGE_HTML('Livré', 'success')}
        ${TITLE_HTML(`Transfert #${ref} livré`)}
        ${PARAGRAPH_HTML(
          `Bonne nouvelle ${safeName} : les fonds ont bien été crédités sur le compte Mobile Money de votre bénéficiaire.`
        )}
        ${INFO_TABLE(
          [
            { label: 'Référence', value: `#${reference.slice(0, 8)}`, mono: true },
            { label: 'Bénéficiaire', value: beneficiaryName },
            { label: 'Numéro', value: beneficiaryPhone, mono: true },
            { label: 'Montant reçu', value: `${amountXof} XOF`, color: '#166534', mono: true },
          ],
          '#f0fdf4',
          '#a7f3d0'
        )}
        ${PARAGRAPH_HTML(
          'Votre reçu détaillé est disponible à tout moment dans votre historique de transactions.'
        )}
        ${BUTTON_HTML(url, 'Voir le reçu')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre transfert #${reference.slice(0, 8)} a bien été livré.\n- Bénéficiaire : ${beneficiaryName}\n- Numéro : ${beneficiaryPhone}\n- Montant reçu : ${amountXof} XOF\n\nVoir le reçu : ${url}\n\n— BENELYO`
  );
};

export const sendTransferFailedEmail = async (
  to: string,
  firstName: string,
  reference: string,
  amountEur: string,
  reason: string
) => {
  const safeName = escapeHtml(firstName);
  const ref = shortRef(reference);
  const url = `${FRONTEND_URL}/dashboard/transactions`;
  const subject = `Transfert échoué — #${reference.slice(0, 8)}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `Le transfert #${reference.slice(0, 8)} n'a pas pu aboutir. Remboursement prévu.`,
      `
        ${BADGE_HTML('Échoué', 'danger')}
        ${TITLE_HTML(`Transfert #${ref} interrompu`)}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, votre transfert <strong>#${ref}</strong> n'a pas pu être finalisé.`
        )}
        ${INFO_TABLE(
          [
            { label: 'Référence', value: `#${reference.slice(0, 8)}`, mono: true },
            { label: 'Motif', value: reason, color: '#991b1b' },
            { label: 'Montant à rembourser', value: `${amountEur} €`, color: '#991b1b', mono: true },
          ],
          '#fef2f2',
          '#fecaca'
        )}
        ${PARAGRAPH_HTML(
          `Le remboursement sera traité vers votre carte bancaire d'origine sous un délai indicatif de <strong>3 à 5 jours ouvrés</strong> (selon votre banque). Si rien n'apparaît passé ce délai, contactez <a href="mailto:${escapeHtml(
            SUPPORT_EMAIL
          )}" style="color:#5266eb;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a>.`
        )}
        ${BUTTON_HTML(url, 'Voir la transaction', 'secondary')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre transfert #${reference.slice(0, 8)} n'a pas pu aboutir.\n- Motif : ${reason}\n- Montant à rembourser : ${amountEur} €\n\nLe remboursement sera traité sous 3 à 5 jours ouvrés vers votre carte d'origine.\nVoir la transaction : ${url}\n\n— BENELYO`
  );
};

export const sendRefundInitiatedEmail = async (
  to: string,
  firstName: string,
  reference: string,
  totalAmountEur: string,
  reason: string
) => {
  const safeName = escapeHtml(firstName);
  const ref = shortRef(reference);
  const url = `${FRONTEND_URL}/dashboard/transactions`;
  const subject = `Remboursement initié — #${reference.slice(0, 8)}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `Remboursement de ${totalAmountEur} € initié pour le transfert #${reference.slice(0, 8)}.`,
      `
        ${BADGE_HTML('Remboursement en cours', 'warning')}
        ${TITLE_HTML(`Remboursement initié · #${ref}`)}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, nous avons déclenché le remboursement pour votre transfert <strong>#${ref}</strong>.`
        )}
        ${INFO_TABLE(
          [
            { label: 'Référence', value: `#${reference.slice(0, 8)}`, mono: true },
            { label: 'Montant remboursé', value: `${totalAmountEur} €`, color: '#166534', mono: true },
            { label: 'Motif', value: reason },
            { label: 'Délai indicatif', value: '3 à 5 jours ouvrés' },
          ],
          '#fffbeb',
          '#fde68a'
        )}
        ${PARAGRAPH_HTML(
          "Le montant sera recrédité sur votre carte bancaire d'origine. Vous recevrez une confirmation par email dès la finalisation."
        )}
        ${BUTTON_HTML(url, 'Voir la transaction', 'secondary')}
      `
    ),
    `Bonjour ${firstName},\n\nLe remboursement pour le transfert #${reference.slice(0, 8)} a été initié.\n- Montant : ${totalAmountEur} €\n- Motif : ${reason}\n- Délai indicatif : 3 à 5 jours ouvrés\n\nVoir la transaction : ${url}\n\n— BENELYO`
  );
};

export const sendRefundCompletedEmail = async (
  to: string,
  firstName: string,
  reference: string,
  totalAmountEur: string
) => {
  const safeName = escapeHtml(firstName);
  const ref = shortRef(reference);
  const url = `${FRONTEND_URL}/dashboard/transactions`;
  const subject = `Remboursement effectué — #${reference.slice(0, 8)}`;

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      `Votre remboursement de ${totalAmountEur} € a bien été effectué.`,
      `
        ${BADGE_HTML('Remboursé', 'success')}
        ${TITLE_HTML(`Remboursement effectué · #${ref}`)}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, votre remboursement pour le transfert <strong>#${ref}</strong> est désormais finalisé.`
        )}
        ${INFO_TABLE(
          [
            { label: 'Référence', value: `#${reference.slice(0, 8)}`, mono: true },
            { label: 'Montant remboursé', value: `${totalAmountEur} €`, color: '#166534', mono: true },
            { label: 'Moyen de retour', value: "Carte d'origine" },
          ],
          '#f0fdf4',
          '#a7f3d0'
        )}
        ${PARAGRAPH_HTML(
          'Selon les délais de traitement de votre banque, le crédit peut mettre quelques jours ouvrés à apparaître sur votre relevé.'
        )}
        ${BUTTON_HTML(url, 'Voir la transaction')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre remboursement de ${totalAmountEur} € pour le transfert #${reference.slice(0, 8)} a bien été effectué.\n\nVoir la transaction : ${url}\n\n— BENELYO`
  );
};

// ============================================================
// ADMIN — Compte verrouillé / déverrouillé par admin
// ============================================================

export const sendAccountLockedEmail = async (to: string, firstName: string) => {
  const safeName = escapeHtml(firstName);
  const subject = 'Votre compte BENELYO a été verrouillé';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Votre compte BENELYO a été temporairement verrouillé par notre équipe.',
      `
        ${BADGE_HTML('Compte suspendu', 'danger')}
        ${TITLE_HTML('Compte temporairement verrouillé')}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, votre compte BENELYO a été temporairement verrouillé par notre équipe.`
        )}
        ${PARAGRAPH_HTML(
          'Cette mesure peut faire suite à une vérification de sécurité, à un contrôle de conformité ou à une activité inhabituelle.'
        )}
        ${CALLOUT_HTML(
          `Pour en connaître la raison et demander le déblocage de votre accès, contactez notre support à <a href="mailto:${escapeHtml(
            SUPPORT_EMAIL
          )}" style="color:#5266eb;font-weight:600;text-decoration:none;">${escapeHtml(
            SUPPORT_EMAIL
          )}</a>.`,
          'neutral'
        )}
      `
    ),
    `Bonjour ${firstName},\n\nVotre compte BENELYO a été temporairement verrouillé par notre équipe.\nPour en savoir plus et demander le déblocage, contactez notre support : ${SUPPORT_EMAIL}\n\n— BENELYO`
  );
};

export const sendAccountUnlockedEmail = async (to: string, firstName: string) => {
  const safeName = escapeHtml(firstName);
  const url = `${FRONTEND_URL}/login`;
  const subject = 'Votre compte BENELYO est déverrouillé';

  await sendViaBrevo(
    to,
    subject,
    BASE_HTML(
      'Votre accès à BENELYO est rétabli. Vous pouvez vous reconnecter.',
      `
        ${BADGE_HTML('Accès rétabli', 'success')}
        ${TITLE_HTML('Votre compte est déverrouillé')}
        ${PARAGRAPH_HTML(
          `Bonjour ${safeName}, notre équipe a levé le verrouillage de votre compte BENELYO. Votre accès est désormais rétabli.`
        )}
        ${BUTTON_HTML(url, 'Se connecter')}
      `
    ),
    `Bonjour ${firstName},\n\nVotre compte BENELYO a été déverrouillé par notre équipe. Vous pouvez vous reconnecter dès maintenant :\n${url}\n\n— BENELYO`
  );
};