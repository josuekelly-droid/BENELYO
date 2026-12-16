"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardChart = exports.getDashboardStats = void 0;
const prisma_1 = require("../lib/prisma");
const getDashboardStats = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        // Stats en parallèle
        const [totalTransfers, totalSent, totalReceived, beneficiariesCount, recentTransactions] = await Promise.all([
            prisma_1.prisma.transaction.count({ where: { userId, status: 'SUCCESS' } }),
            prisma_1.prisma.transaction.aggregate({
                where: { userId, status: 'SUCCESS' },
                _sum: { amountEur: true },
            }),
            prisma_1.prisma.transaction.aggregate({
                where: { userId, status: 'SUCCESS' },
                _sum: { amountXof: true },
            }),
            prisma_1.prisma.beneficiary.count({ where: { userId, isDeleted: false } }),
            prisma_1.prisma.transaction.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: 5,
                include: { beneficiary: true },
            }),
        ]);
        const pendingTransfers = await prisma_1.prisma.transaction.count({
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
    }
    catch (err) {
        next(err);
    }
};
exports.getDashboardStats = getDashboardStats;
const getDashboardChart = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        // Date il y a 30 jours
        const since = new Date();
        since.setDate(since.getDate() - 29);
        since.setHours(0, 0, 0, 0);
        // Toutes les transactions des 30 derniers jours
        const transactions = await prisma_1.prisma.transaction.findMany({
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
        const dailyMap = new Map();
        // Initialise les 30 jours à 0
        for (let i = 0; i < 30; i++) {
            const d = new Date(since);
            d.setDate(d.getDate() + i);
            const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
            dailyMap.set(key, { eur: 0, xof: 0, count: 0 });
        }
        // Agrège
        for (const tx of transactions) {
            if (tx.status !== 'SUCCESS')
                continue;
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
            if (tx.status !== 'SUCCESS')
                continue;
            if (tx.beneficiary.operator === 'MTN')
                byOperator.MTN += 1;
            else
                byOperator.MOOV += 1;
        }
        // === Répartition par statut ===
        const byStatus = {};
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
    }
    catch (err) {
        next(err);
    }
};
exports.getDashboardChart = getDashboardChart;
//# sourceMappingURL=dashboard.controller.js.map