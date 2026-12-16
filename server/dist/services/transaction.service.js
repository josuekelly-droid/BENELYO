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
    // ✅ BRUT XOF : ce que le client paie réellement à FedaPay (50€ × 650 = 32 500 XOF)
    // C'est sur ce montant que FedaPay prélève ses 3,60 % de frais carte
    const grossAmountXof = amountEur
        .mul(settings.exchangeRate)
        .toDecimalPlaces(0, client_1.Prisma.Decimal.ROUND_DOWN);
    // ✅ NET XOF : ce que le bénéficiaire reçoit (46,50€ × 650 = 30 225 XOF à 7%)
    const amountXof = netAmountEur
        .mul(settings.exchangeRate)
        .toDecimalPlaces(0, client_1.Prisma.Decimal.ROUND_DOWN);
    return {
        amountEur,
        commissionEur,
        netAmountEur,
        exchangeRate: settings.exchangeRate,
        grossAmountXof, // ← NOUVEAU : montant brut pour FedaPay
        amountXof, // ← NET : montant reçu par le bénéficiaire
    };
};
exports.computeAmounts = computeAmounts;
// ✅ Détecte le pays + numéro local depuis le préfixe international
const parsePhoneNumber = (phone) => {
    const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
    // Côte d'Ivoire
    if (cleaned.startsWith('+225')) {
        return { number: cleaned.replace(/^\+225/, ''), country: 'ci' };
    }
    // Bénin
    if (cleaned.startsWith('+229')) {
        return { number: cleaned.replace(/^\+229/, ''), country: 'bj' };
    }
    // Sénégal
    if (cleaned.startsWith('+221')) {
        return { number: cleaned.replace(/^\+221/, ''), country: 'sn' };
    }
    // Togo
    if (cleaned.startsWith('+228')) {
        return { number: cleaned.replace(/^\+228/, ''), country: 'tg' };
    }
    // France (par défaut pour les expéditeurs)
    if (cleaned.startsWith('+33')) {
        return { number: cleaned.replace(/^\+33/, ''), country: 'fr' };
    }
    // Fallback : on retire juste le +
    return { number: cleaned.replace(/^\+/, ''), country: 'fr' };
};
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
            grossAmountXof: amounts.grossAmountXof,
            amountXof: amounts.amountXof,
            status: 'INITIATED',
        },
    });
    // 4. Payin FedaPay
    try {
        // ✅ Parse le téléphone pour extraire pays + numéro local
        const parsedPhone = parsePhoneNumber(user.phone);
        // ✅ CRITIQUE : on envoie le BRUT XOF à FedaPay (50€ = 32 500 XOF)
        // Pas le net (46,50€ = 30 225 XOF). Sinon on perd notre commission.
        const grossXofInt = Math.round(Number(amounts.grossAmountXof));
        // ✅ Log du payload envoyé (utile pour debug)
        console.log('[FEDAPAY PAYIN] Envoi:', {
            amount: grossXofInt,
            netToBeneficiary: Number(amounts.amountXof),
            currency: 'XOF',
            customer: {
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                phone: parsedPhone,
            },
            breakdown: {
                amountEur: amounts.amountEur.toString(),
                commissionEur: amounts.commissionEur.toString(),
                netAmountEur: amounts.netAmountEur.toString(),
                exchangeRate: amounts.exchangeRate.toString(),
                grossAmountXof: amounts.grossAmountXof.toString(),
                netAmountXof: amounts.amountXof.toString(),
            },
        });
        const fedaTx = await fedapay_1.FedaTransaction.create({
            description: `Transfert BENELYO #${transaction.reference.slice(0, 8)}`,
            amount: grossXofInt, // ✅ BRUT (32 500 XOF pour 50€)
            currency: { iso: 'XOF' },
            callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/transfer/callback`,
            customer: {
                firstname: user.firstName,
                lastname: user.lastName,
                email: user.email,
                phone_number: {
                    number: parsedPhone.number,
                    country: parsedPhone.country,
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
                grossAmountXof: amounts.grossAmountXof.toString(), // ← ce que le client paie
                amountXof: amounts.amountXof.toString(), // ← ce que le bénéficiaire reçoit
            },
        };
    }
    catch (err) {
        await prisma_1.prisma.transaction.update({
            where: { id: transaction.id },
            data: { status: 'FAILED' },
        });
        // ✅ Log ultra-détaillé de l'erreur FedaPay
        console.error('[FEDAPAY PAYIN ERROR]', {
            message: err?.message,
            httpStatus: err?.httpStatus,
            errorMessage: err?.errorMessage,
            errors: err?.errors,
            fullResponse: err?.httpResponse?.data,
        });
        throw new errors_1.AppError('Erreur lors de la création du paiement', 500);
    }
};
exports.createTransfer = createTransfer;
//# sourceMappingURL=transaction.service.js.map