import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { getSettings } from './settings.service';
import { AppError } from '../utils/errors';
import { createCinetPayPayment } from '../lib/cinetpay';

// Calcule tous les montants côté serveur (JAMAIS depuis le front)
export const computeAmounts = async (amountEurInput: number) => {
  const settings = await getSettings();
  const amountEur = new Prisma.Decimal(amountEurInput);

  if (amountEur.lt(settings.minAmount)) {
    throw new AppError(`Montant minimum: ${settings.minAmount} €`, 422);
  }
  if (amountEur.gt(settings.maxAmount)) {
    throw new AppError(`Montant maximum: ${settings.maxAmount} €`, 422);
  }

  // ===== Commission BENELYO =====
  const commissionEur = amountEur
    .mul(settings.commissionRate)
    .toDecimalPlaces(2);
  const netAmountEur = amountEur.sub(commissionEur);

  // ===== Net reçu par le bénéficiaire (XOF) =====
  const amountXof = netAmountEur
    .mul(settings.exchangeRate)
    .toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);

  // ===== Gross-up : frais carte à la charge du client =====
  const cardFeeRate = settings.cardFeeRate ?? new Prisma.Decimal(0);
  const oneMinusFee = new Prisma.Decimal(1).sub(cardFeeRate);

  let totalAmountEur: Prisma.Decimal;
  let cardFeeEur: Prisma.Decimal;
  let grossAmountXof: Prisma.Decimal;

  if (cardFeeRate.gt(0) && oneMinusFee.gt(0)) {
    // totalAmountEur = amountEur / (1 - cardFeeRate)
    // Exemple : 50 € / 0.965 = 51.81 €
    totalAmountEur = amountEur
      .div(oneMinusFee)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_UP);
    cardFeeEur = totalAmountEur.sub(amountEur);
    grossAmountXof = totalAmountEur
      .mul(settings.exchangeRate)
      .toDecimalPlaces(0, Prisma.Decimal.ROUND_UP);
  } else {
    // Pas de gross-up (cardFeeRate = 0 ou mal configuré)
    totalAmountEur = amountEur;
    cardFeeEur = new Prisma.Decimal(0);
    grossAmountXof = amountEur
      .mul(settings.exchangeRate)
      .toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);
  }

  return {
    amountEur,        // 50.00 € — ce que l'utilisateur "envoie"
    commissionEur,    // 2.75 € — marge BENELYO (5.5 %)
    netAmountEur,     // 47.25 € — montant converti
    exchangeRate: settings.exchangeRate,
    amountXof,        // 30 712 XOF — reçu par le bénéficiaire
    cardFeeRate,      // 0.035 — snapshot du taux
    cardFeeEur,       // 1.81 € — frais carte facturés au client
    totalAmountEur,   // 51.81 € — total à payer par le client
    grossAmountXof,   // 33 677 XOF — montant envoyé à CinetPay
  };
};

// Crée la transaction en BDD + initie le payin CinetPay
export const createTransfer = async (
  userId: string,
  beneficiaryId: string,
  amountEurInput: number
) => {
  // 1. Vérifications
  const beneficiary = await prisma.beneficiary.findFirst({
    where: { id: beneficiaryId, userId, isDeleted: false },
  });
  if (!beneficiary) throw new AppError('Bénéficiaire introuvable', 404);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('Utilisateur introuvable', 404);

  // 2. Calcul serveur
  const amounts = await computeAmounts(amountEurInput);

  // 3. Création en BDD
  const transaction = await prisma.transaction.create({
    data: {
      userId,
      beneficiaryId,
      amountEur: amounts.amountEur,
      commissionEur: amounts.commissionEur,
      netAmountEur: amounts.netAmountEur,
      exchangeRate: amounts.exchangeRate,
      amountXof: amounts.amountXof,
      cardFeeRate: amounts.cardFeeRate,
      cardFeeEur: amounts.cardFeeEur,
      totalAmountEur: amounts.totalAmountEur,
      grossAmountXof: amounts.grossAmountXof,
      status: 'INITIATED',
    },
  });

  // 4. Payin CinetPay
  try {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const backendUrl =
      process.env.BACKEND_URL || 'http://localhost:5000';

    const grossXofInt = Math.round(Number(amounts.grossAmountXof));

    console.log('[CINETPAY PAYIN] Envoi:', {
      transactionId: transaction.reference,
      amountXof: grossXofInt,
      customer: {
        name: user.firstName,
        surname: user.lastName,
        email: user.email,
        phone: user.phone,
      },
      breakdown: {
        amountEur: amounts.amountEur.toString(),
        cardFeeEur: amounts.cardFeeEur.toString(),
        totalAmountEur: amounts.totalAmountEur.toString(),
        commissionEur: amounts.commissionEur.toString(),
        netAmountEur: amounts.netAmountEur.toString(),
        exchangeRate: amounts.exchangeRate.toString(),
        grossAmountXof: amounts.grossAmountXof.toString(),
        amountXof: amounts.amountXof.toString(),
      },
    });

    const { paymentUrl, paymentToken } = await createCinetPayPayment({
      transactionId: transaction.reference,
      amountXof: grossXofInt,
      description: `Transfert BENELYO #${transaction.reference.slice(0, 8)}`,
      customerName: user.firstName,
      customerSurname: user.lastName,
      customerEmail: user.email,
      customerPhone: user.phone.replace(/^\+/, ''),
      notifyUrl: `${backendUrl}/api/webhooks/cinetpay`,
      returnUrl: `${frontendUrl}/transfer/callback`,
    });

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        fedapayTransactionId: paymentToken, // stocke le token CinetPay (à renommer plus tard)
        status: 'PENDING_PAYMENT',
      },
    });

    return {
      transactionId: transaction.id,
      reference: transaction.reference,
      paymentUrl,
      amounts: {
        amountEur: amounts.amountEur.toString(),
        commissionEur: amounts.commissionEur.toString(),
        netAmountEur: amounts.netAmountEur.toString(),
        exchangeRate: amounts.exchangeRate.toString(),
        cardFeeRate: amounts.cardFeeRate.toString(),
        cardFeeEur: amounts.cardFeeEur.toString(),
        totalAmountEur: amounts.totalAmountEur.toString(),
        grossAmountXof: amounts.grossAmountXof.toString(),
        amountXof: amounts.amountXof.toString(),
      },
    };
  } catch (err: any) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'FAILED' },
    });

    console.error('[CINETPAY PAYIN ERROR]', {
      message: err?.message,
      stack: err?.stack,
    });

    throw new AppError('Erreur lors de la création du paiement', 500);
  }
};