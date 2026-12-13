"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = exports.sendVerificationEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const transporter = nodemailer_1.default.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
    },
});
const FROM = process.env.EMAIL_FROM || process.env.GMAIL_USER;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
// Vérifie la connexion au démarrage (log seulement, non bloquant)
transporter.verify().then(() => console.log('[EMAIL] Gmail SMTP prêt ✅'), (err) => console.error('[EMAIL] Gmail SMTP erreur:', err.message));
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
const sendVerificationEmail = async (to, firstName, token) => {
    const url = `${FRONTEND_URL}/verify-email/${token}`;
    await transporter.sendMail({
        from: FROM,
        to,
        subject: 'Vérifiez votre compte BENELYO',
        html: BASE_HTML(`
      <h1 style="font-size:24px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px;">Bonjour ${firstName},</h1>
      <p style="color:#52525b;line-height:1.6;margin:0 0 8px;">
        Merci d'avoir créé votre compte BENELYO. Cliquez sur le bouton ci-dessous pour vérifier votre adresse email et activer votre compte.
      </p>
      ${BUTTON_HTML(url, 'Vérifier mon compte')}
      <p style="color:#71717a;font-size:13px;line-height:1.6;margin:16px 0 0;">
        Ce lien expire dans 24 heures. Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.
      </p>
    `),
    });
};
exports.sendVerificationEmail = sendVerificationEmail;
const sendPasswordResetEmail = async (to, firstName, token) => {
    const url = `${FRONTEND_URL}/reset-password/${token}`;
    await transporter.sendMail({
        from: FROM,
        to,
        subject: 'Réinitialisation de votre mot de passe BENELYO',
        html: BASE_HTML(`
      <h1 style="font-size:24px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px;">Bonjour ${firstName},</h1>
      <p style="color:#52525b;line-height:1.6;margin:0 0 8px;">
        Vous avez demandé à réinitialiser votre mot de passe BENELYO. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.
      </p>
      ${BUTTON_HTML(url, 'Réinitialiser mon mot de passe')}
      <p style="color:#71717a;font-size:13px;line-height:1.6;margin:16px 0 0;">
        Ce lien expire dans 1 heure. Si vous n'avez pas demandé cette réinitialisation, ignorez cet email — votre mot de passe reste inchangé.
      </p>
    `),
    });
};
exports.sendPasswordResetEmail = sendPasswordResetEmail;
//# sourceMappingURL=email.js.map