import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import {
  sendKycApprovedEmail,
  sendKycRejectedEmail,
} from '../lib/email';

// Schéma de validation du formulaire KYC
const kycProfileSchema = z.object({
  dateOfBirth: z.string().refine((v) => !isNaN(Date.parse(v)), 'Date invalide'),
  address: z.string().min(5, 'Adresse trop courte').max(200),
  city: z.string().min(2, 'Ville requise').max(100),
  postalCode: z.string().regex(/^[0-9]{5}$/, 'Code postal invalide (5 chiffres)'),
  country: z.string().length(2).default('FR'),
});

// ✅ Validation des paramètres d'URL (Zero Trust)
const userIdParamSchema = z.object({
  userId: z.string().uuid('Identifiant utilisateur invalide'),
});

// ===== STATUT KYC (user) =====
export const getKycStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        kycStatus: true,
        kycSubmittedAt: true,
        dateOfBirth: true,
        address: true,
        city: true,
        postalCode: true,
        country: true,
        kycDocuments: {
          select: {
            id: true,
            type: true,
            status: true,
            rejectionReason: true,
            createdAt: true,
          },
        },
      },
    });
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== SOUMETTRE LE KYC (user) =====
export const submitKyc = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = kycProfileSchema.parse(req.body);
    const userId = req.user!.userId;

    // Vérifie que tous les documents requis sont bien présents
    const docs = await prisma.kycDocument.findMany({
      where: { userId },
    });

    const requiredTypes = ['ID_FRONT', 'ID_BACK', 'SELFIE'];
    const presentTypes = docs.map((d) => d.type);
    const missing = requiredTypes.filter((t) => !presentTypes.includes(t));

    if (missing.length > 0) {
      throw new AppError(
        `Documents manquants : ${missing.join(', ')}`,
        400
      );
    }

    // Met à jour le profil + passe le statut en PENDING
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        dateOfBirth: new Date(data.dateOfBirth),
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        country: data.country,
        kycStatus: 'PENDING',
        kycSubmittedAt: new Date(),
      },
      select: {
        id: true,
        kycStatus: true,
        kycSubmittedAt: true,
      },
    });

    // Repasse les documents en PENDING aussi
    await prisma.kycDocument.updateMany({
      where: { userId },
      data: { status: 'PENDING' },
    });

    console.log(`[KYC] Soumission soumise par ${userId}`);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== ADMIN : LISTER LES KYC EN ATTENTE =====
export const listPendingKyc = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const users = await prisma.user.findMany({
      where: { kycStatus: 'PENDING' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        dateOfBirth: true,
        address: true,
        city: true,
        postalCode: true,
        country: true,
        kycSubmittedAt: true,
        kycDocuments: {
          select: {
            id: true,
            type: true,
            status: true,
            mimeType: true,
            createdAt: true,
          },
        },
      },
      orderBy: { kycSubmittedAt: 'asc' },
    });

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

// ===== ADMIN : APPROUVER =====
export const approveKyc = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = userIdParamSchema.parse(req.params);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Utilisateur introuvable', 404);
    if (user.kycStatus !== 'PENDING') {
      throw new AppError(
        `Statut actuel: ${user.kycStatus}, attendu: PENDING`,
        400
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { kycStatus: 'APPROVED' },
    });

    await prisma.kycDocument.updateMany({
      where: { userId },
      data: {
        status: 'APPROVED',
        reviewedAt: new Date(),
        reviewedBy: req.user!.userId,
      },
    });

    console.log(`[KYC ADMIN] Approuvé: ${userId} par ${req.user!.userId}`);

    // ✅ Email d'approbation (non bloquant)
    sendKycApprovedEmail(user.email, user.firstName).catch((err) =>
      console.error('[EMAIL KYC APPROVED]', err.message)
    );

    res.json({ success: true, message: 'KYC approuvé' });
  } catch (err) {
    next(err);
  }
};

// ===== ADMIN : REJETER =====
export const rejectKyc = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = userIdParamSchema.parse(req.params);

    const { reason } = z
      .object({ reason: z.string().min(5, 'Motif requis').max(500) })
      .parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Utilisateur introuvable', 404);
    if (user.kycStatus !== 'PENDING') {
      throw new AppError(
        `Statut actuel: ${user.kycStatus}, attendu: PENDING`,
        400
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { kycStatus: 'REJECTED' },
    });

    await prisma.kycDocument.updateMany({
      where: { userId },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
        reviewedAt: new Date(),
        reviewedBy: req.user!.userId,
      },
    });

    console.log(`[KYC ADMIN] Rejeté: ${userId} — ${reason}`);

    // ✅ Email de rejet avec motif (non bloquant)
    sendKycRejectedEmail(user.email, user.firstName, reason).catch((err) =>
      console.error('[EMAIL KYC REJECTED]', err.message)
    );

    res.json({ success: true, message: 'KYC rejeté' });
  } catch (err) {
    next(err);
  }
};