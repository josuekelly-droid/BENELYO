import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';
import { payoutQueue } from '../lib/queues';
import { checkCinetPayPayment } from '../lib/cinetpay';
import {
  sendTransferConfirmedEmail,
  sendTransferSuccessEmail,
  sendTransferFailedEmail,
} from '../lib/email';

// ============================================================================
// WEBHOOK PAYIN — Notification de paiement carte reçue
// ============================================================================
// CinetPay n'utilise pas de signature HMAC. À la place, on fait confiance
// au payload uniquement pour identifier la transaction (cpm_trans_id), PUIS
// on appelle l'API CinetPay (/payment/check) pour vérifier le statut réel.
// Pattern "trust but verify".
// ============================================================================
export const cinetpayWebhook = async (req: Request, res: Response) => {
  try {
    const payload = req.body || {};

    // Sanity check : le site_id doit correspondre au nôtre
    const siteId = payload.cpm_site_id;
    if (
      siteId &&
      process.env.CINETPAY_SITE_ID &&
      String(siteId) !== String(process.env.CINETPAY_SITE_ID)
    ) {
      console.warn(`[CINETPAY WEBHOOK] Site ID mismatch: ${siteId}`);
      return res.status(400).json({ error: 'Invalid site' });
    }

    // CinetPay envoie cpm_trans_id (= notre transaction.reference)
    const transactionRef =
      payload.cpm_trans_id ||
      payload.transaction_id ||
      payload.transactionId;

    if (!transactionRef) {
      console.warn('[CINETPAY WEBHOOK] cpm_trans_id manquant', payload);
      return res.status(400).json({ error: 'cpm_trans_id manquant' });
    }

    console.log(`[CINETPAY WEBHOOK] Reçu pour ${transactionRef}`);

    // ✅ Étape critique : on ne fait PAS confiance au payload reçu
    // On appelle l'API CinetPay pour vérifier le statut réel
    const verification = await checkCinetPayPayment(transactionRef);

    console.log(
      `[CINETPAY WEBHOOK] Vérification API → status=${verification.status}`
    );

    if (verification.status !== 'ACCEPTED') {
      console.log(
        `[CINETPAY WEBHOOK] Statut non-ACCEPTED (${verification.status}) → ignoré`
      );
      return res.status(200).json({ received: true, ignored: true });
    }

    // ✅ Idempotence (le webhook peut arriver plusieurs fois)
    const lockKey = `webhook:cinetpay:${transactionRef}`;
    const already = await redis.get(lockKey);
    if (already) {
      console.log(`[CINETPAY WEBHOOK] Duplicate ${transactionRef} → ignoré`);
      return res.status(200).json({ received: true, duplicate: true });
    }
    await redis.setEx(lockKey, 86400, '1');

    // Acknowledge rapide (CinetPay retry sinon)
    res.status(200).json({ received: true });

    // Traitement async
    setImmediate(() =>
      processApprovedPayment(transactionRef).catch((err) =>
        console.error(`[CINETPAY WEBHOOK] Erreur traitement:`, err.message)
      )
    );
  } catch (err: any) {
    console.error('[CINETPAY WEBHOOK] Exception:', err.message);
    // On retourne 200 quand même pour éviter que CinetPay ne retente indéfiniment
    return res.status(200).json({ received: true, error: true });
  }
};

const processApprovedPayment = async (transactionRef: string) => {
  const tx = await prisma.transaction.findFirst({
    where: { reference: transactionRef },
    include: { user: true, beneficiary: true },
  });

  if (!tx) {
    console.warn(`[CINETPAY WEBHOOK] Tx introuvable: ${transactionRef}`);
    return;
  }

  if (tx.status !== 'PENDING_PAYMENT') {
    console.log(`[CINETPAY WEBHOOK] Tx ${tx.id} déjà en ${tx.status}, skip`);
    return;
  }

  await prisma.transaction.update({
    where: { id: tx.id },
    data: { status: 'PAYMENT_CONFIRMED' },
  });
  console.log(`[CINETPAY WEBHOOK] ✅ ${tx.id} → PAYMENT_CONFIRMED`);

  // Email "paiement reçu, décaissement en cours"
  // Note : amountEur = montant envoyé (label "Montant envoyé" dans l'email) ✅
  sendTransferConfirmedEmail(
    tx.user.email,
    tx.user.firstName,
    tx.reference,
    tx.amountEur.toString(),
    tx.amountXof.toString(),
    `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`
  ).catch((err) => console.error('[EMAIL CONFIRMED]', err.message));

  // Queue le payout
  await payoutQueue.add(
    'payout',
    { transactionId: tx.id },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    }
  );
  console.log(`[CINETPAY WEBHOOK] 🚀 Payout queued pour ${tx.id}`);
};

// ============================================================================
// WEBHOOK PAYOUT — Notification de décaissement Mobile Money
// ============================================================================
// CinetPay envoie un POST avec :
//   - transaction_id : ID côté CinetPay
//   - merchant_transaction_id : notre PAYOUT-<reference>
//   - status : SUCCESS | FAILED | PENDING
// ============================================================================
export const cinetpayPayoutWebhook = async (req: Request, res: Response) => {
  try {
    const payload = req.body || {};

    const providerId =
      payload.transaction_id || payload.transactionId || null;
    const merchantRef =
      payload.merchant_transaction_id || payload.merchantTransactionId || null;
    const status = String(payload.status || '').toUpperCase();

    console.log(
      `[CINETPAY PAYOUT WEBHOOK] providerId=${providerId} merchantRef=${merchantRef} status=${status}`
    );

    if (!providerId && !merchantRef) {
      console.warn('[CINETPAY PAYOUT WEBHOOK] Identifiants manquants');
      return res.status(400).json({ error: 'Identifiants manquants' });
    }

    // Idempotence
    const lockKey = `webhook:cinetpay:payout:${providerId || merchantRef}`;
    const already = await redis.get(lockKey);
    if (already) {
      console.log('[CINETPAY PAYOUT WEBHOOK] Duplicate → ignoré');
      return res.status(200).json({ received: true, duplicate: true });
    }
    await redis.setEx(lockKey, 86400, '1');

    res.status(200).json({ received: true });

    setImmediate(() =>
      processPayoutEvent(providerId, merchantRef, status).catch((err) =>
        console.error('[CINETPAY PAYOUT WEBHOOK] Erreur:', err.message)
      )
    );
  } catch (err: any) {
    console.error('[CINETPAY PAYOUT WEBHOOK] Exception:', err.message);
    return res.status(200).json({ received: true, error: true });
  }
};

const processPayoutEvent = async (
  providerId: string | null,
  merchantRef: string | null,
  status: string
) => {
  // On cherche la transaction par plusieurs moyens :
  // 1. fedapayPayoutId = providerId (stocké par le worker)
  // 2. reference = merchantRef sans le préfixe "PAYOUT-"
  let tx = null;

  if (providerId) {
    tx = await prisma.transaction.findFirst({
      where: { fedapayPayoutId: providerId },
      include: { user: true, beneficiary: true },
    });
  }

  if (!tx && merchantRef) {
    const cleanRef = merchantRef.replace(/^PAYOUT-/, '');
    tx = await prisma.transaction.findFirst({
      where: { reference: cleanRef },
      include: { user: true, beneficiary: true },
    });
  }

  if (!tx) {
    console.warn(
      `[CINETPAY PAYOUT WEBHOOK] Tx introuvable (providerId=${providerId}, merchantRef=${merchantRef})`
    );
    return;
  }

  if (!['PAYOUT_IN_PROGRESS', 'PROCESSING'].includes(tx.status)) {
    console.log(
      `[CINETPAY PAYOUT WEBHOOK] Tx ${tx.id} en statut ${tx.status}, skip`
    );
    return;
  }

  if (status === 'SUCCESS' || status === 'COMPLETED' || status === 'ACCEPTED') {
    await prisma.transaction.update({
      where: { id: tx.id },
      data: { status: 'SUCCESS' },
    });
    console.log(`[CINETPAY PAYOUT WEBHOOK] 🎉 ${tx.id} → SUCCESS`);

    sendTransferSuccessEmail(
      tx.user.email,
      tx.user.firstName,
      tx.reference,
      tx.amountXof.toString(),
      `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`,
      tx.beneficiary.phone
    ).catch((err) => console.error('[EMAIL SUCCESS]', err.message));
  } else if (
    status === 'FAILED' ||
    status === 'REFUSED' ||
    status === 'CANCELED'
  ) {
    await prisma.transaction.update({
      where: { id: tx.id },
      data: { status: 'FAILED' },
    });
    console.log(`[CINETPAY PAYOUT WEBHOOK] ⚠️ ${tx.id} → FAILED`);

    // ✅ FIX : le client a payé `totalAmountEur` (avec frais carte) — c'est
    // ce montant qui doit être remboursé, pas le montant envoyé `amountEur`.
    sendTransferFailedEmail(
      tx.user.email,
      tx.user.firstName,
      tx.reference,
      tx.totalAmountEur.toString(),
      `Le bénéficiaire ${tx.beneficiary.firstName} ${tx.beneficiary.lastName} n'a pas pu recevoir les fonds (numéro invalide ou opérateur indisponible).`
    ).catch((err) => console.error('[EMAIL FAILED]', err.message));
  } else {
    console.log(
      `[CINETPAY PAYOUT WEBHOOK] Statut intermédiaire (${status}) → ignoré`
    );
  }
};