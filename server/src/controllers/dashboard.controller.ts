import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getDashboardStats = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    // Stats en parallèle
    const [totalTransfers, totalSent, totalReceived, beneficiariesCount, recentTransactions] = await Promise.all([
      prisma.transaction.count({ where: { userId, status: 'SUCCESS' } }),
      prisma.transaction.aggregate({
        where: { userId, status: 'SUCCESS' },
        _sum: { amountEur: true },
      }),
      prisma.transaction.aggregate({
        where: { userId, status: 'SUCCESS' },
        _sum: { amountXof: true },
      }),
      prisma.beneficiary.count({ where: { userId, isDeleted: false } }),
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { beneficiary: true },
      }),
    ]);

    const pendingTransfers = await prisma.transaction.count({
      where: {
        userId,
        status: { in: ['PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'PROCESSING', 'PAYOUT_IN_PROGRESS'] },
      },
    });

    res.json({
      success: true,
      data: {
        totalTransfers,
        totalSentEur: (totalSent._sum.amountEur || 0).toString(),
        totalReceivedXof: (totalReceived._sum.amountXof || 0).toString(),
        beneficiariesCount,
        pendingTransfers,
        recentTransactions,
      },
    });
  } catch (err) {
    next(err);
  }
};