import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { getSettings } from './settings.service';
import { AppError } from '../utils/errors';
import { createCinetPayPayment } from '../lib/cinetpay';

// Calcule tous les montants à partir du TOTAL payé par le client (modèle B)
// Le client saisit son budget carte (ex: 500 €), et on remonte tout :
//   - amountEur    : montant envoyé (ex: 482,50 €)
//   - cardFeeEur   : frais carte inclus dans le total (ex: 17,50 €)
//   - commissionEur: frais de service BENELYO sur amountEur (ex: 26,54 €)
//   - netAmountEur : montant converti (ex: 455,96 €)
//   - amountXof    : reçu par le bénéficiaire
export const computeAmountsFromTotal = async (totalEurInput: number) => {
  const settings = await getSettings();
  const totalAmountEur = new Prisma.Decimal(totalEurInput);

  if (totalAmountEur.lte(0)) {
    throw new AppError('Montant invalide', 422);
  }

  const cardFeeRate = settings.cardFeeRate ?? new Prisma.Decimal(0);
  const oneMinusCardFee = new Prisma.Decimal(1).sub(cardFeeRate);

  if (oneMinusCardFee.lte(0)) {
    throw new AppError('Configuration des frais carte invalide', 500);
  }

  // ===== A = T × (1 − c) — montant envoyé =====
  const amountEur = totalAmountEur
    .mul(oneMinusCardFee)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN);
  const cardFeeEur = totalAmountEur.sub(amountEur);

  // ===== Validation sur le montant envoyé (les bornes Settings portent sur amountEur) =====
  if (amountEur.lt(settings.minAmount)) {
    const minTotal = new Prisma.Decimal(settings.minAmount)
      .div(oneMinusCardFee)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_UP);
    throw new AppError(
      `Montant total minimum : ${minTotal.toFixed(2)} € (pour envoyer ${settings.minAmount} €)`,
      422
    );
  }
  if (amountEur.gt(settings.maxAmount)) {
    const maxTotal = new Prisma.Decimal(settings.maxAmount)
      .div(oneMinusCardFee)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN);
    throw new AppError(
      `Montant total maximum : ${maxTotal.toFixed(2)} € (pour envoyer ${settings.maxAmount} €)`,
      422
    );
  }

  // ===== Commission BENELYO (sur le montant envoyé) =====
  const commissionEur = amountEur
    .mul(settings.commissionRate)
    .toDecimalPlaces(2);
  const netAmountEur = amountEur.sub(commissionEur);

  // ===== Brut XOF = total × taux (ce que CinetPay encaisse) =====
  const grossAmountXof = totalAmountEur
    .mul(settings.exchangeRate)
    .toDecimalPlaces(0, Prisma.Decimal.ROUND_UP);

  // ===== Net XOF = net × taux (ce que reçoit le bénéficiaire) =====
  const amountXof = netAmountEur
    .mul(settings.exchangeRate)
    .toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);

  return {
    amountEur,        // 482,50 € — montant envoyé
    totalAmountEur,   // 500,00 € — total débité carte
    cardFeeRate,      // 0.035 — taux frais carte (snapshot)
    cardFeeEur,       // 17,50 € — frais carte
    commissionEur,    // 26,54 € — marge BENELYO (5,5 % de 482,50)
    netAmountEur,     // 455,96 € — montant converti
    exchangeRate: settings.exchangeRate,
    grossAmountXof,   // 325 000 XOF — envoyé à CinetPay
    amountXof,        // 296 374 XOF — reçu par le bénéficiaire
  };
};

// Crée la transaction en BDD + initie le payin CinetPay (modèle B)
export const createTransfer = async (
  userId: string,
  beneficiaryId: string,
  totalEurInput: number   // ✅ Modèle B : total payé par le client
) => {
  // 1. Vérifications
  const beneficiary = await prisma.beneficiary.findFirst({
    where: { id: beneficiaryId, userId, isDeleted: false },
  });
  if (!beneficiary) throw new AppError('Bénéficiaire introuvable', 404);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('Utilisateur introuvable', 404);

  // 2. Calcul serveur (modèle B)
  const amounts = await computeAmountsFromTotal(totalEurInput);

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
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';

    const grossXofInt = Math.round(Number(amounts.grossAmountXof));

    console.log('[CINETPAY PAYIN] Envoi (modèle B):', {
      transactionId: transaction.reference,
      amountXof: grossXofInt,
      customer: {
        name: user.firstName,
        surname: user.lastName,
        email: user.email,
        phone: user.phone,
      },
      breakdown: {
        totalAmountEur: amounts.totalAmountEur.toString(),
        cardFeeEur: amounts.cardFeeEur.toString(),
        amountEur: amounts.amountEur.toString(),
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
        fedapayTransactionId: paymentToken,
        status: 'PENDING_PAYMENT',
      },
    });

    return {
      transactionId: transaction.id,
      reference: transaction.reference,
      paymentUrl,
      amounts: {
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