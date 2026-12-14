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

export const getDashboardChart = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.userId;

    // Date il y a 30 jours
    const since = new Date();
    since.setDate(since.getDate() - 29);
    since.setHours(0, 0, 0, 0);

    // Toutes les transactions des 30 derniers jours
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        createdAt: { gte: since },
      },
      select: {
        amountEur: true,
        amountXof: true,
        status: true,
        createdAt: true,
        beneficiary: { select: { operator: true } },
      },
    });

    // === Volume par jour ===
    const dailyMap = new Map<string, { eur: number; xof: number; count: number }>();
    
    // Initialise les 30 jours à 0
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
      dailyMap.set(key, { eur: 0, xof: 0, count: 0 });
    }

    // Agrège
    for (const tx of transactions) {
      if (tx.status !== 'SUCCESS') continue;
      const key = tx.createdAt.toISOString().slice(0, 10);
      const entry = dailyMap.get(key);
      if (entry) {
        entry.eur += Number(tx.amountEur);
        entry.xof += Number(tx.amountXof);
        entry.count += 1;
      }
    }

    const dailyVolume = Array.from(dailyMap.entries()).map(([date, v]) => ({
      date,
      eur: Math.round(v.eur * 100) / 100,
      xof: Math.round(v.xof),
      count: v.count,
    }));

    // === Répartition par opérateur (transactions SUCCESS) ===
    const byOperator = { MTN: 0, MOOV: 0 };
    for (const tx of transactions) {
      if (tx.status !== 'SUCCESS') continue;
      if (tx.beneficiary.operator === 'MTN') byOperator.MTN += 1;
      else byOperator.MOOV += 1;
    }

    // === Répartition par statut ===
    const byStatus: Record<string, number> = {};
    for (const tx of transactions) {
      byStatus[tx.status] = (byStatus[tx.status] || 0) + 1;
    }

    res.json({
      success: true,
      data: {
        dailyVolume,
        byOperator,
        byStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};