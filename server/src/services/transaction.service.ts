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

// ✅ Détecte le pays + numéro local depuis le préfixe international
const parsePhoneNumber = (phone: string): { number: string; country: string } => {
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

  // 4. Payin FedaPay
  try {
    // ✅ Parse le téléphone pour extraire pays + numéro local
    const parsedPhone = parsePhoneNumber(user.phone);
    
    // ✅ Montant XOF forcé en entier
    const amountXofInt = Math.round(Number(amounts.amountXof));

    // ✅ Log du payload envoyé (utile pour debug)
    console.log('[FEDAPAY PAYIN] Envoi:', {
      amount: amountXofInt,
      currency: 'XOF',
      customer: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: parsedPhone,
      },
    });

    const fedaTx = await FedaTransaction.create({
      description: `Transfert BENELYO #${transaction.reference.slice(0, 8)}`,
      amount: amountXofInt,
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

    // ✅ Log ultra-détaillé de l'erreur FedaPay
    console.error('[FEDAPAY PAYIN ERROR]', {
      message: err?.message,
      httpStatus: err?.httpStatus,
      errorMessage: err?.errorMessage,
      errors: err?.errors,
      fullResponse: err?.httpResponse?.data,
    });

    throw new AppError('Erreur lors de la création du paiement', 500);
  }
};