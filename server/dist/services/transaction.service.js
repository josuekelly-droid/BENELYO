"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTransfer = exports.computeAmounts = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../lib/prisma");
const settings_service_1 = require("./settings.service");
const errors_1 = require("../utils/errors");
const fedapay_1 = require("../lib/fedapay");
// Calcule tous les montants côté serveur (JAMAIS depuis le front)
const computeAmounts = async (amountEurInput) => {
    const settings = await (0, settings_service_1.getSettings)();
    const amountEur = new client_1.Prisma.Decimal(amountEurInput);
    if (amountEur.lt(settings.minAmount)) {
        throw new errors_1.AppError(`Montant minimum: ${settings.minAmount} €`, 422);
    }
    if (amountEur.gt(settings.maxAmount)) {
        throw new errors_1.AppError(`Montant maximum: ${settings.maxAmount} €`, 422);
    }
    const commissionEur = amountEur.mul(settings.commissionRate).toDecimalPlaces(2);
    const netAmountEur = amountEur.sub(commissionEur);
    const amountXof = netAmountEur
        .mul(settings.exchangeRate)
        .toDecimalPlaces(0, client_1.Prisma.Decimal.ROUND_DOWN);
    return {
        amountEur,
        commissionEur,
        netAmountEur,
        exchangeRate: settings.exchangeRate,
        amountXof,
    };
};
exports.computeAmounts = computeAmounts;
// Crée la transaction en BDD + initie le payin FedaPay
const createTransfer = async (userId, beneficiaryId, amountEurInput) => {
    // 1. Vérifications
    const beneficiary = await prisma_1.prisma.beneficiary.findFirst({
        where: { id: beneficiaryId, userId, isDeleted: false },
    });
    if (!beneficiary)
        throw new errors_1.AppError('Bénéficiaire introuvable', 404);
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    if (!user)
        throw new errors_1.AppError('Utilisateur introuvable', 404);
    // 2. Calcul serveur
    const amounts = await (0, exports.computeAmounts)(amountEurInput);
    // 3. Création en BDD (statut INITIATED)
    const transaction = await prisma_1.prisma.transaction.create({
        data: {
            userId,
            beneficiaryId,
            amountEur: amounts.amountEur,
            commissionEur: amounts.commissionEur,
            netAmountEur: amounts.netAmountEur,
            exchangeRate: amounts.exchangeRate,
            amountXof: amounts.amountXof,
            status: 'INITIATED',
        },
    });
    // 4. Payin FedaPay (côté serveur, avec la clé secrète)
    try {
        const fedaTx = await fedapay_1.FedaTransaction.create({
            description: `Transfert BENELYO #${transaction.reference.slice(0, 8)}`,
            amount: Number(amounts.amountXof), // ✅ COHÉRENT avec currency XOF
            currency: { iso: 'XOF' },
            callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/transfer/callback`,
            customer: {
                firstname: user.firstName,
                lastname: user.lastName,
                email: user.email,
                phone_number: {
                    number: user.phone.replace(/^\+/, ''), // sans le "+"
                    country: 'bj', // ⚠️ le client est en France mais le compte Mobile Money est béninois — à valider avec FedaPay
                },
            },
        });
        const token = await fedaTx.generateToken();
        // Met à jour avec l'ID FedaPay
        await prisma_1.prisma.transaction.update({
            where: { id: transaction.id },
            data: {
                fedapayTransactionId: String(fedaTx.id),
                status: 'PENDING_PAYMENT',
            },
        });
        return {
            transactionId: transaction.id,
            reference: transaction.reference,
            paymentUrl: token.url,
            amounts: {
                amountEur: amounts.amountEur.toString(),
                commissionEur: amounts.commissionEur.toString(),
                netAmountEur: amounts.netAmountEur.toString(),
                exchangeRate: amounts.exchangeRate.toString(),
                amountXof: amounts.amountXof.toString(),
            },
        };
    }
    catch (err) {
        await prisma_1.prisma.transaction.update({
            where: { id: transaction.id },
            data: { status: 'FAILED' },
        });
        console.error('[FEDAPAY PAYIN ERROR]', err?.message || err);
        throw new errors_1.AppError('Erreur lors de la création du paiement', 500);
    }
};
exports.createTransfer = createTransfer;
//# sourceMappingURL=transaction.service.js.map