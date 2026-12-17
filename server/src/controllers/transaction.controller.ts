import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import { createTransfer, computeAmountsFromTotal } from '../services/transaction.service';
import {
  createTransferSchema,
  transactionIdParamSchema,
} from '../validators/transaction.validator';
import { prisma } from '../lib/prisma';

// Schéma de validation pour la simulation (route publique)
// ✅ Modèle B : on attend totalEur (budget carte)
const simulateSchema = z.object({
  totalEur: z
    .number({ message: 'Montant requis' })
    .positive('Montant invalide')
    .finite('Montant invalide'),
});

// ===== SIMULATION (publique, pas d'auth) =====
export const simulateTransfer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { totalEur } = simulateSchema.parse(req.body);
    const amounts = await computeAmountsFromTotal(totalEur);

    res.json({
      success: true,
      data: {
        amountEur: amounts.amountEur.toString(),
        totalAmountEur: amounts.totalAmountEur.toString(),
        cardFeeRate: amounts.cardFeeRate.toString(),
        cardFeeEur: amounts.cardFeeEur.toString(),
        commissionEur: amounts.commissionEur.toString(),
        netAmountEur: amounts.netAmountEur.toString(),
        exchangeRate: amounts.exchangeRate.toString(),
        grossAmountXof: amounts.grossAmountXof.toString(),
        amountXof: amounts.amountXof.toString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===== TRANSFERT RÉEL (protégé) =====
export const createTransferHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = createTransferSchema.parse(req.body);
    const result = await createTransfer(
      req.user!.userId,
      data.beneficiaryId,
      data.totalEur   // ✅ Modèle B
    );
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// ===== LISTE (protégé) =====
export const listTransactions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: { beneficiary: true },
    });
    res.json({ success: true, data: transactions });
  } catch (err) {
    next(err);
  }
};

// ===== DÉTAIL (protégé) =====
export const getTransaction = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = transactionIdParamSchema.parse(req.params);
    const transaction = await prisma.transaction.findFirst({
      where: { id, userId: req.user!.userId },
      include: { beneficiary: true },
    });
    if (!transaction) throw new AppError('Transaction introuvable', 404);
    res.json({ success: true, data: transaction });
  } catch (err) {
    next(err);
  }
};