"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTransaction = exports.listTransactions = exports.createTransferHandler = exports.simulateTransfer = void 0;
const zod_1 = require("zod");
const errors_1 = require("../utils/errors");
const transaction_service_1 = require("../services/transaction.service");
const transaction_validator_1 = require("../validators/transaction.validator");
const prisma_1 = require("../lib/prisma");
// Schéma de validation pour la simulation (route publique)
const simulateSchema = zod_1.z.object({
    amountEur: zod_1.z
        .number({ message: 'Montant requis' })
        .positive('Montant invalide')
        .finite('Montant invalide'),
});
// ===== SIMULATION (publique, pas d'auth) =====
const simulateTransfer = async (req, res, next) => {
    try {
        const { amountEur } = simulateSchema.parse(req.body);
        const amounts = await (0, transaction_service_1.computeAmounts)(amountEur);
        res.json({
            success: true,
            data: {
                amountEur: amounts.amountEur.toString(),
                commissionEur: amounts.commissionEur.toString(),
                netAmountEur: amounts.netAmountEur.toString(),
                exchangeRate: amounts.exchangeRate.toString(),
                grossAmountXof: amounts.grossAmountXof.toString(),
                amountXof: amounts.amountXof.toString(),
            },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.simulateTransfer = simulateTransfer;
// ===== TRANSFERT RÉEL (protégé) =====
const createTransferHandler = async (req, res, next) => {
    try {
        const data = transaction_validator_1.createTransferSchema.parse(req.body);
        const result = await (0, transaction_service_1.createTransfer)(req.user.userId, data.beneficiaryId, data.amountEur);
        res.status(201).json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
};
exports.createTransferHandler = createTransferHandler;
// ===== LISTE (protégé) =====
const listTransactions = async (req, res, next) => {
    try {
        const transactions = await prisma_1.prisma.transaction.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: 'desc' },
            include: { beneficiary: true },
        });
        res.json({ success: true, data: transactions });
    }
    catch (err) {
        next(err);
    }
};
exports.listTransactions = listTransactions;
// ===== DÉTAIL (protégé) =====
const getTransaction = async (req, res, next) => {
    try {
        const { id } = transaction_validator_1.transactionIdParamSchema.parse(req.params);
        const transaction = await prisma_1.prisma.transaction.findFirst({
            where: { id, userId: req.user.userId },
            include: { beneficiary: true },
        });
        if (!transaction)
            throw new errors_1.AppError('Transaction introuvable', 404);
        res.json({ success: true, data: transaction });
    }
    catch (err) {
        next(err);
    }
};
exports.getTransaction = getTransaction;
//# sourceMappingURL=transaction.controller.js.map