import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import {
  beneficiarySchema,
  updateBeneficiarySchema,
  idParamSchema,
} from '../validators/beneficiary.validator';
import { sendBeneficiaryAddedEmail } from '../lib/email';

export const createBeneficiary = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = beneficiarySchema.parse(req.body);

    // ✅ On récupère l'email + prénom pour l'email de confirmation
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { email: true, firstName: true },
    });

    const beneficiary = await prisma.beneficiary.create({
      data: { ...data, userId: req.user!.userId },
    });

    // ✅ Email de confirmation (non bloquant)
    if (user) {
      sendBeneficiaryAddedEmail(
        user.email,
        user.firstName,
        `${beneficiary.firstName} ${beneficiary.lastName}`,
        beneficiary.phone,
        beneficiary.operator
      ).catch((err) => console.error('[EMAIL BENEF ADDED]', err.message));
    }

    res.status(201).json({ success: true, data: beneficiary });
  } catch (err) {
    next(err);
  }
};

export const listBeneficiaries = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const beneficiaries = await prisma.beneficiary.findMany({
      where: { userId: req.user!.userId, isDeleted: false },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: beneficiaries });
  } catch (err) {
    next(err);
  }
};

export const updateBeneficiary = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = updateBeneficiarySchema.parse(req.body);

    const existing = await prisma.beneficiary.findFirst({
      where: { id, userId: req.user!.userId, isDeleted: false },
    });
    if (!existing) throw new AppError('Bénéficiaire introuvable', 404);

    const updated = await prisma.beneficiary.update({
      where: { id },
      data,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteBeneficiary = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    const existing = await prisma.beneficiary.findFirst({
      where: { id, userId: req.user!.userId, isDeleted: false },
    });
    if (!existing) throw new AppError('Bénéficiaire introuvable', 404);

    // Soft delete (on garde l'historique des transactions)
    await prisma.beneficiary.update({
      where: { id },
      data: { isDeleted: true },
    });
    res.json({ success: true, message: 'Bénéficiaire supprimé' });
  } catch (err) {
    next(err);
  }
};