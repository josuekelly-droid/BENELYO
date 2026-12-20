import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middlewares/auth.middleware';
import { getSettings } from '../services/settings.service';
import {
  sendAccountLockedEmail,
  sendAccountUnlockedEmail,
  sendRefundInitiatedEmail,
  sendRefundCompletedEmail,
} from '../lib/email';

// ===== STATS GLOBALES =====
export const getAdminStats = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const [
      totalUsers,
      usersByKyc,
      totalTransactions,
      txByStatus,
      successAgg,
      commissionAgg,
      recentTransactions,
      recentUsers,
      pendingKyc,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({
        by: ['kycStatus'],
        _count: true,
      }),
      prisma.transaction.count(),
      prisma.transaction.groupBy({
        by: ['status'],
        _count: true,
      }),
      prisma.transaction.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amountEur: true, amountXof: true, grossAmountXof: true },
        _count: true,
      }),
      prisma.transaction.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { commissionEur: true, cardFeeEur: true },
      }),
      prisma.transaction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { user: { select: { email: true, firstName: true, lastName: true } }, beneficiary: true },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { id: true, email: true, firstName: true, lastName: true, kycStatus: true, createdAt: true },
      }),
      prisma.user.count({ where: { kycStatus: 'PENDING' } }),
    ]);

    const failedCount = txByStatus.find((t) => t.status === 'FAILED')?._count ?? 0;
    const pendingCount = txByStatus
      .filter((t) => ['PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'PROCESSING', 'PAYOUT_IN_PROGRESS'].includes(t.status))
      .reduce((sum, t) => sum + t._count, 0);

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          byKyc: Object.fromEntries(usersByKyc.map((u) => [u.kycStatus, u._count])),
          pendingKyc,
        },
        transactions: {
          total: totalTransactions,
          success: successAgg._count,
          failed: failedCount,
          pending: pendingCount,
          byStatus: Object.fromEntries(txByStatus.map((t) => [t.status, t._count])),
        },
        revenue: {
          volumeEur: (successAgg._sum.amountEur ?? 0).toString(),
          volumeXof: (successAgg._sum.amountXof ?? 0).toString(),
          grossAmountXof: (successAgg._sum.grossAmountXof ?? 0).toString(),
          commissionEur: (commissionAgg._sum.commissionEur ?? 0).toString(),
          cardFeeEur: (commissionAgg._sum.cardFeeEur ?? 0).toString(),
        },
        recentTransactions,
        recentUsers,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===== LISTE DES UTILISATEURS =====
const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.string().optional(),
  kycStatus: z.string().optional(),
  isVerified: z.enum(['true', 'false']).optional(),
});

export const listUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { page, limit, search, role, kycStatus, isVerified } =
      listUsersQuerySchema.parse(req.query);

    const where: any = {};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }
    if (role) where.role = role;
    if (kycStatus) where.kycStatus = kycStatus;
    if (isVerified) where.isVerified = isVerified === 'true';

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isVerified: true,
          kycStatus: true,
          lockedUntil: true,
          createdAt: true,
          _count: { select: { transactions: true, beneficiaries: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// ===== DÉTAIL UTILISATEUR =====
export const getUserDetail = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = z.string().uuid().parse(req.params.id);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isVerified: true,
        kycStatus: true,
        kycSubmittedAt: true,
        dateOfBirth: true,
        address: true,
        city: true,
        postalCode: true,
        country: true,
        lockedUntil: true,
        failedLoginAttempts: true,
        createdAt: true,
        updatedAt: true,
        kycDocuments: {
          select: {
            id: true,
            type: true,
            status: true,
            rejectionReason: true,
            mimeType: true,
            sizeBytes: true,
            createdAt: true,
          },
        },
        beneficiaries: {
          where: { isDeleted: false },
          orderBy: { createdAt: 'desc' },
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { beneficiary: { select: { firstName: true, lastName: true, phone: true, operator: true } } },
        },
      },
    });
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== MODIFIER LE RÔLE (SUPER_ADMIN seulement) =====
export const updateUserRole = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = z.string().uuid().parse(req.params.id);
    const { role } = z
      .object({
        role: z.enum(['USER', 'ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT']),
      })
      .parse(req.body);

    if (userId === req.user!.userId) {
      throw new AppError('Vous ne pouvez pas modifier votre propre rôle', 400);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true },
    });

    console.log(`[ADMIN] Rôle modifié: ${userId} → ${role} par ${req.user!.userId}`);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== VERROUILLER / DÉVERROUILLER UN COMPTE =====
export const toggleUserLock = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = z.string().uuid().parse(req.params.id);
    const { lock } = z.object({ lock: z.boolean() }).parse(req.body);

    if (userId === req.user!.userId) {
      throw new AppError('Vous ne pouvez pas vous verrouiller vous-même', 400);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: lock
        ? { lockedUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), failedLoginAttempts: 0 }
        : { lockedUntil: null, failedLoginAttempts: 0 },
      // ✅ firstName ajouté pour l'email
      select: { id: true, email: true, firstName: true, lockedUntil: true },
    });

    console.log(`[ADMIN] Compte ${lock ? 'verrouillé' : 'déverrouillé'}: ${userId} par ${req.user!.userId}`);

    // ✅ Email de notification (non bloquant)
    if (lock) {
      sendAccountLockedEmail(user.email, user.firstName).catch((err) =>
        console.error('[EMAIL ACCOUNT LOCKED]', err.message)
      );
    } else {
      sendAccountUnlockedEmail(user.email, user.firstName).catch((err) =>
        console.error('[EMAIL ACCOUNT UNLOCKED]', err.message)
      );
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== LISTE DES TRANSACTIONS (globale) =====
const listTxQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().optional(),
  userId: z.string().uuid().optional(),
  search: z.string().optional(),
});

export const listAllTransactions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { page, limit, status, userId, search } = listTxQuerySchema.parse(req.query);

    const where: any = {};
    if (status) where.status = status;
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { reference: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { beneficiary: { phone: { contains: search } } },
        { beneficiary: { firstName: { contains: search, mode: 'insensitive' } } },
        { beneficiary: { lastName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
          beneficiary: true,
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: transactions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// ===== PARAMÈTRES FINANCIERS =====
export const getAdminSettings = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const settings = await getSettings();
    res.json({
      success: true,
      data: {
        exchangeRate: settings.exchangeRate.toString(),
        commissionRate: settings.commissionRate.toString(),
        cardFeeRate: (settings.cardFeeRate ?? '0').toString(),
        minAmount: settings.minAmount.toString(),
        maxAmount: settings.maxAmount.toString(),
        updatedAt: settings.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateSettings = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = z
      .object({
        exchangeRate: z.number().positive().max(10000),
        commissionRate: z.number().min(0).max(0.5),
        cardFeeRate: z.number().min(0).max(0.5),
        minAmount: z.number().positive(),
        maxAmount: z.number().positive(),
      })
      .parse(req.body);

    if (data.maxAmount < data.minAmount) {
      throw new AppError('Le montant maximum doit être supérieur au minimum', 400);
    }
    if (data.commissionRate + data.cardFeeRate >= 1) {
      throw new AppError('La somme des taux ne peut pas dépasser 100 %', 400);
    }

    const updated = await prisma.settings.update({
      where: { id: 'global' },
      data: {
        exchangeRate: data.exchangeRate,
        commissionRate: data.commissionRate,
        cardFeeRate: data.cardFeeRate,
        minAmount: data.minAmount,
        maxAmount: data.maxAmount,
      },
    });

    console.log(`[ADMIN] Settings mis à jour par ${req.user!.userId}:`, data);
    res.json({
      success: true,
      data: {
        exchangeRate: updated.exchangeRate.toString(),
        commissionRate: updated.commissionRate.toString(),
        cardFeeRate: updated.cardFeeRate.toString(),
        minAmount: updated.minAmount.toString(),
        maxAmount: updated.maxAmount.toString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===== DÉTAIL D'UNE TRANSACTION =====
export const getTransactionDetail = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = z.string().uuid().parse(req.params.id);

    const tx = await prisma.transaction.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, phone: true },
        },
        beneficiary: true,
      },
    });
    if (!tx) throw new AppError('Transaction introuvable', 404);

    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
};

// ===== MARQUER UN REMBOURSEMENT EN COURS =====
const REFUNDABLE_STATUSES = [
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PAYOUT_IN_PROGRESS',
  'FAILED',
  'UNDER_REVIEW',
];

export const refundTransaction = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { reason } = z
      .object({ reason: z.string().min(10, 'Motif requis (min. 10 caractères)').max(500) })
      .parse(req.body);

    const tx = await prisma.transaction.findUnique({
      where: { id },
      include: { user: true, beneficiary: true },
    });
    if (!tx) throw new AppError('Transaction introuvable', 404);

    if (!REFUNDABLE_STATUSES.includes(tx.status)) {
      throw new AppError(
        `Refund impossible depuis le statut "${tx.status}". Statuts autorisés : ${REFUNDABLE_STATUSES.join(', ')}.`,
        400
      );
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        status: 'REFUND_IN_PROGRESS',
        refundReason: reason,
        refundedAt: new Date(),
        refundedBy: req.user!.userId,
      },
    });

    console.log(`[ADMIN REFUND] Tx ${tx.reference} → REFUND_IN_PROGRESS par ${req.user!.userId} — ${reason}`);

    // ✅ Email "remboursement initié" (non bloquant)
    sendRefundInitiatedEmail(
      tx.user.email,
      tx.user.firstName,
      tx.reference,
      tx.totalAmountEur.toString(),
      reason
    ).catch((err) => console.error('[EMAIL REFUND INIT]', err.message));

    // TODO : intégration CinetPay refund API quand disponible
    // Pour l'instant, le remboursement réel doit être effectué manuellement
    // depuis le dashboard CinetPay, puis l'admin passe la tx en REFUNDED.

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// ===== CONFIRMER UN REMBOURSEMENT (une fois effectué) =====
export const markTransactionRefunded = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = z.string().uuid().parse(req.params.id);

    // ✅ include user pour récupérer email + firstName
    const tx = await prisma.transaction.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!tx) throw new AppError('Transaction introuvable', 404);

    if (tx.status !== 'REFUND_IN_PROGRESS') {
      throw new AppError(
        `Statut actuel: ${tx.status}. Requis: REFUND_IN_PROGRESS`,
        400
      );
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data: { status: 'REFUNDED' },
    });

    console.log(`[ADMIN REFUND] Tx ${tx.reference} → REFUNDED par ${req.user!.userId}`);

    // ✅ Email "remboursement effectué" (non bloquant)
    sendRefundCompletedEmail(
      tx.user.email,
      tx.user.firstName,
      tx.reference,
      tx.totalAmountEur.toString()
    ).catch((err) => console.error('[EMAIL REFUND DONE]', err.message));

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// ===== EXPORT CSV — TRANSACTIONS =====
export const exportTransactionsCSV = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { email: true, firstName: true, lastName: true } },
        beneficiary: { select: { firstName: true, lastName: true, phone: true, operator: true } },
      },
    });

    const header = [
      'reference',
      'date',
      'status',
      'userEmail',
      'userName',
      'beneficiaryName',
      'beneficiaryPhone',
      'operator',
      'amountEur',
      'totalAmountEur',
      'cardFeeEur',
      'commissionEur',
      'netAmountEur',
      'exchangeRate',
      'amountXof',
      'refundReason',
      'refundedAt',
    ].join(';');

    const rows = transactions.map((tx) =>
      [
        tx.reference,
        tx.createdAt.toISOString(),
        tx.status,
        tx.user.email,
        `${tx.user.firstName} ${tx.user.lastName}`,
        `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`,
        tx.beneficiary.phone,
        tx.beneficiary.operator,
        tx.amountEur.toString(),
        tx.totalAmountEur.toString(),
        tx.cardFeeEur.toString(),
        tx.commissionEur.toString(),
        tx.netAmountEur.toString(),
        tx.exchangeRate.toString(),
        tx.amountXof.toString(),
        tx.refundReason ?? '',
        tx.refundedAt?.toISOString() ?? '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(';')
    );

    const csv = '\uFEFF' + header + '\n' + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="benelyo-transactions-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

// ===== EXPORT CSV — UTILISATEURS =====
export const exportUsersCSV = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isVerified: true,
        kycStatus: true,
        kycSubmittedAt: true,
        dateOfBirth: true,
        address: true,
        city: true,
        postalCode: true,
        country: true,
        createdAt: true,
        _count: { select: { transactions: true, beneficiaries: true } },
      },
    });

    const header = [
      'id',
      'email',
      'firstName',
      'lastName',
      'phone',
      'role',
      'isVerified',
      'kycStatus',
      'kycSubmittedAt',
      'dateOfBirth',
      'address',
      'city',
      'postalCode',
      'country',
      'transactionsCount',
      'beneficiariesCount',
      'createdAt',
    ].join(';');

    const rows = users.map((u) =>
      [
        u.id,
        u.email,
        u.firstName,
        u.lastName,
        u.phone,
        u.role,
        u.isVerified,
        u.kycStatus,
        u.kycSubmittedAt?.toISOString() ?? '',
        u.dateOfBirth?.toISOString() ?? '',
        u.address ?? '',
        u.city ?? '',
        u.postalCode ?? '',
        u.country ?? '',
        u._count.transactions,
        u._count.beneficiaries,
        u.createdAt.toISOString(),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(';')
    );

    const csv = '\uFEFF' + header + '\n' + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="benelyo-users-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

// ===== CHART DATA ADMIN (30 derniers jours) =====
export const getAdminChart = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const since = new Date();
    since.setDate(since.getDate() - 29);
    since.setHours(0, 0, 0, 0);

    const transactions = await prisma.transaction.findMany({
      where: { createdAt: { gte: since } },
      select: {
        amountEur: true,
        totalAmountEur: true,
        amountXof: true,
        commissionEur: true,
        cardFeeEur: true,
        status: true,
        createdAt: true,
        beneficiary: { select: { operator: true } },
      },
    });

    // Volume par jour
    const dailyMap = new Map<string, { eur: number; xof: number; count: number; commission: number }>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      dailyMap.set(d.toISOString().slice(0, 10), { eur: 0, xof: 0, count: 0, commission: 0 });
    }

    for (const tx of transactions) {
      if (tx.status !== 'SUCCESS') continue;
      const key = tx.createdAt.toISOString().slice(0, 10);
      const entry = dailyMap.get(key);
      if (entry) {
        entry.eur += Number(tx.amountEur);
        entry.xof += Number(tx.amountXof);
        entry.count += 1;
        entry.commission += Number(tx.commissionEur);
      }
    }

    const dailyVolume = Array.from(dailyMap.entries()).map(([date, v]) => ({
      date,
      eur: Math.round(v.eur * 100) / 100,
      xof: Math.round(v.xof),
      count: v.count,
      commission: Math.round(v.commission * 100) / 100,
    }));

    // Répartition par opérateur (SUCCESS)
    const byOperator = { MTN: 0, MOOV: 0 };
    for (const tx of transactions) {
      if (tx.status !== 'SUCCESS') continue;
      if (tx.beneficiary.operator === 'MTN') byOperator.MTN += 1;
      else byOperator.MOOV += 1;
    }

    // Répartition par statut (toutes)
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