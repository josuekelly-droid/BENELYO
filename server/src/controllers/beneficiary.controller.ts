import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import {
  beneficiarySchema,
  updateBeneficiarySchema,
  idParamSchema,
} from '../validators/beneficiary.validator';

export const createBeneficiary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = beneficiarySchema.parse(req.body);
    const beneficiary = await prisma.beneficiary.create({
      data: { ...data, userId: req.user!.userId },
    });
    res.status(201).json({ success: true, data: beneficiary });
  } catch (err) { next(err); }
};

export const listBeneficiaries = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const beneficiaries = await prisma.beneficiary.findMany({
      where: { userId: req.user!.userId, isDeleted: false },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: beneficiaries });
  } catch (err) { next(err); }
};

export const updateBeneficiary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // ✅ Validation du param d'URL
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
  } catch (err) { next(err); }
};

export const deleteBeneficiary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // ✅ Validation du param d'URL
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
  } catch (err) { next(err); }
};