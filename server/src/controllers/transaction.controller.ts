import { Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import { createTransfer, computeAmounts } from '../services/transaction.service';
import {
  createTransferSchema,
  transactionIdParamSchema,
} from '../validators/transaction.validator';
import { prisma } from '../lib/prisma';

// Simulation : calcule les montants sans créer de transaction
export const simulateTransfer = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { amountEur } = req.body;
    if (!amountEur) throw new AppError('Montant requis', 422);
    const amounts = await computeAmounts(Number(amountEur));
    res.json({
      success: true,
      data: {
        amountEur: amounts.amountEur.toString(),
        commissionEur: amounts.commissionEur.toString(),
        netAmountEur: amounts.netAmountEur.toString(),
        exchangeRate: amounts.exchangeRate.toString(),
        amountXof: amounts.amountXof.toString(),
      },
    });
  } catch (err) { next(err); }
};

export const createTransferHandler = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = createTransferSchema.parse(req.body);
    const result = await createTransfer(req.user!.userId, data.beneficiaryId, data.amountEur);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
};

export const listTransactions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: { beneficiary: true },
    });
    res.json({ success: true, data: transactions });
  } catch (err) { next(err); }
};

export const getTransaction = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // ✅ Validation du param d'URL
    const { id } = transactionIdParamSchema.parse(req.params);

    const transaction = await prisma.transaction.findFirst({
      where: { id, userId: req.user!.userId },
      include: { beneficiary: true },
    });
    if (!transaction) throw new AppError('Transaction introuvable', 404);
    res.json({ success: true, data: transaction });
  } catch (err) { next(err); }
};