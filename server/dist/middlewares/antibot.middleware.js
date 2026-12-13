"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyAntiBot = void 0;
const errors_1 = require("../utils/errors");
const MIN_FORM_TIME_MS = 2000; // 2s minimum de réflexion
const MAX_FORM_TIME_MS = 30 * 60 * 1000; // 30 min max
const verifyAntiBot = (req, _res, next) => {
    try {
        const data = req.body;
        // --- 1. Honeypot : doit être vide ---
        if (data.honeypot && data.honeypot.trim() !== '') {
            console.warn('[ANTIBOT] Honeypot rempli');
            throw new errors_1.AppError('Requête invalide', 400);
        }
        // --- 2. Time-trap ---
        const now = Date.now();
        const openedAt = Number(data.formOpenedAt);
        if (!openedAt || !Number.isFinite(openedAt)) {
            throw new errors_1.AppError('Requête invalide', 400);
        }
        const elapsed = now - openedAt;
        if (elapsed < MIN_FORM_TIME_MS) {
            console.warn(`[ANTIBOT] Soumission trop rapide: ${elapsed}ms`);
            throw new errors_1.AppError('Soumission trop rapide, réessayez', 400);
        }
        if (elapsed > MAX_FORM_TIME_MS) {
            throw new errors_1.AppError('Formulaire expiré, rechargez la page', 400);
        }
        // --- 3. Math challenge ---
        const a = Number(data.mathA);
        const b = Number(data.mathB);
        const answer = Number(data.mathAnswer);
        if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(answer)) {
            throw new errors_1.AppError('Vérification anti-bot manquante', 400);
        }
        if (a < 1 || a > 20 || b < 1 || b > 20 || a + b !== answer) {
            console.warn(`[ANTIBOT] Math incorrect: ${a}+${b}=${answer}`);
            throw new errors_1.AppError('Vérification anti-bot échouée', 400);
        }
        // ✅ Les champs restent dans req.body — Zod les revalide (double sécurité)
        // Ils ne vont PAS en BDD car prisma.user.create ne les liste pas
        next();
    }
    catch (err) {
        next(err);
    }
};
exports.verifyAntiBot = verifyAntiBot;
//# sourceMappingURL=antibot.middleware.js.map