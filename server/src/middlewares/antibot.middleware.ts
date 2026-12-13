import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';

interface AntiBotPayload {
  honeypot?: string;       // doit être vide
  mathA?: number;
  mathB?: number;
  mathAnswer?: number;
  formOpenedAt?: number;   // timestamp côté client
}

const MIN_FORM_TIME_MS = 2000;   // 2s minimum de réflexion
const MAX_FORM_TIME_MS = 30 * 60 * 1000; // 30 min max

export const verifyAntiBot = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body as AntiBotPayload;

    // --- 1. Honeypot : doit être vide ---
    if (data.honeypot && data.honeypot.trim() !== '') {
      console.warn('[ANTIBOT] Honeypot rempli');
      throw new AppError('Requête invalide', 400);
    }

    // --- 2. Time-trap ---
    const now = Date.now();
    const openedAt = Number(data.formOpenedAt);
    if (!openedAt || !Number.isFinite(openedAt)) {
      throw new AppError('Requête invalide', 400);
    }
    const elapsed = now - openedAt;
    if (elapsed < MIN_FORM_TIME_MS) {
      console.warn(`[ANTIBOT] Soumission trop rapide: ${elapsed}ms`);
      throw new AppError('Soumission trop rapide, réessayez', 400);
    }
    if (elapsed > MAX_FORM_TIME_MS) {
      throw new AppError('Formulaire expiré, rechargez la page', 400);
    }

    // --- 3. Math challenge ---
    const a = Number(data.mathA);
    const b = Number(data.mathB);
    const answer = Number(data.mathAnswer);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(answer)) {
      throw new AppError('Vérification anti-bot manquante', 400);
    }
    if (a < 1 || a > 20 || b < 1 || b > 20 || a + b !== answer) {
      console.warn(`[ANTIBOT] Math incorrect: ${a}+${b}=${answer}`);
      throw new AppError('Vérification anti-bot échouée', 400);
    }

    // Nettoyage : on ne stocke jamais ces champs en BDD
    delete (req.body as AntiBotPayload).honeypot;
    delete (req.body as AntiBotPayload).mathA;
    delete (req.body as AntiBotPayload).mathB;
    delete (req.body as AntiBotPayload).mathAnswer;
    delete (req.body as AntiBotPayload).formOpenedAt;

    next();
  } catch (err) {
    next(err);
  }
};