import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { getSettings } from './settings.service';
import { AppError } from '../utils/errors';
import { FedaTransaction, OPERATOR_TO_FEDAPAY_MODE } from '../lib/fedapay';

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

  const commissionEur = amountEur.mul(settings.commissionRate).toDecimalPlaces(2);
  const netAmountEur = amountEur.sub(commissionEur);
  const amountXof = netAmountEur
    .mul(settings.exchangeRate)
    .toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);

  return {
    amountEur,
    commissionEur,
    netAmountEur,
    exchangeRate: settings.exchangeRate,
    amountXof,
  };
};

// Crée la transaction en BDD + initie le payin FedaPay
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

  // 3. Création en BDD (statut INITIATED)
  const transaction = await prisma.transaction.create({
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
    const fedaTx = await FedaTransaction.create({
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
    await prisma.transaction.update({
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
  } catch (err: any) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'FAILED' },
    });
    console.error('[FEDAPAY PAYIN ERROR]', err?.message || err);
    throw new AppError('Erreur lors de la création du paiement', 500);
  }
};