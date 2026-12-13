"use strict";
// Envoi d'emails via l'API HTTP de Brevo (port 443)
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = exports.sendVerificationEmail = void 0;
const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_API_KEY = process.env.BREVO_API_KEY;
// ✅ On nettoie EMAIL_FROM pour gérer les deux formats :
// - "contact@vortexa.monster"
// - "BENELYO <contact@vortexa.monster>"
const rawFrom = process.env.EMAIL_FROM || 'contact@vortexa.monster';
const emailMatch = rawFrom.match(/<(.+)>/);
const SENDER_EMAIL = emailMatch ? emailMatch[1].trim() : rawFrom.trim();
const SENDER_NAME = 'BENELYO';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
// Vérification au démarrage
if (!BREVO_API_KEY) {
    console.error('[EMAIL] ⚠️ BREVO_API_KEY manquante. Les emails ne partiront pas.');
}
else {
    console.log(`[EMAIL] Brevo API configurée ✅ (sender: ${SENDER_EMAIL})`);
}
// --- Fonction d'envoi générique via Brevo ---
async function sendViaBrevo(to, subject, htmlContent) {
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
        }),
    });
    if (!response.ok) {
        const errorBody = await response.text();
        console.error(`[EMAIL] Erreur Brevo (${response.status}):`, errorBody);
        throw new Error(`Brevo API ${response.status}: ${errorBody}`);
    }
    const result = (await response.json());
    console.log(`[EMAIL] ✅ Envoyé à ${to} — id: ${result.messageId || 'n/a'}`);
}
// --- Templates HTML (inchangés) ---
const BASE_HTML = (content) => `
<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#ffffff;color:#111111;padding:40px 20px;max-width:560px;margin:0 auto;">
  <div style="border-bottom:1px solid #e5e7eb;padding-bottom:20px;margin-bottom:32px;">
    <span style="font-size:15px;font-weight:700;letter-spacing:0.08em;">BENELYO</span>
  </div>
  ${content}
  <div style="border-top:1px solid #e5e7eb;padding-top:20px;margin-top:40px;font-size:12px;color:#71717a;">
    BENELYO — Corridor France → Bénin<br>
    Cet email a été envoyé automatiquement. Ne répondez pas.
  </div>
</body></html>
`;
const BUTTON_HTML = (href, label) => `
<a href="${href}" style="display:inline-block;background:#5266eb;color:#ffffff;font-weight:600;font-size:14px;padding:14px 24px;border-radius:12px;text-decoration:none;margin:24px 0;">
  ${label}
</a>
`;
// --- Emails ---
const sendVerificationEmail = async (to, firstName, token) => {
    const url = `${FRONTEND_URL}/verify-email/${token}`;
    await sendViaBrevo(to, 'Vérifiez votre compte BENELYO', BASE_HTML(`
      <h1 style="font-size:24px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px;">Bonjour ${firstName},</h1>
      <p style="color:#52525b;line-height:1.6;margin:0 0 8px;">
        Merci d'avoir créé votre compte BENELYO. Cliquez sur le bouton ci-dessous pour vérifier votre adresse email et activer votre compte.
      </p>
      ${BUTTON_HTML(url, 'Vérifier mon compte')}
      <p style="color:#71717a;font-size:13px;line-height:1.6;margin:16px 0 0;">
        Ce lien expire dans 24 heures. Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.
      </p>
    `));
};
exports.sendVerificationEmail = sendVerificationEmail;
const sendPasswordResetEmail = async (to, firstName, token) => {
    const url = `${FRONTEND_URL}/reset-password/${token}`;
    await sendViaBrevo(to, 'Réinitialisation de votre mot de passe BENELYO', BASE_HTML(`
      <h1 style="font-size:24px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px;">Bonjour ${firstName},</h1>
      <p style="color:#52525b;line-height:1.6;margin:0 0 8px;">
        Vous avez demandé à réinitialiser votre mot de passe BENELYO. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.
      </p>
      ${BUTTON_HTML(url, 'Réinitialiser mon mot de passe')}
      <p style="color:#71717a;font-size:13px;line-height:1.6;margin:16px 0 0;">
        Ce lien expire dans 1 heure. Si vous n'avez pas demandé cette réinitialisation, ignorez cet email — votre mot de passe reste inchangé.
      </p>
    `));
};
exports.sendPasswordResetEmail = sendPasswordResetEmail;
//# sourceMappingURL=email.js.map