import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';
import { payoutQueue } from '../lib/queues';
import {
  sendTransferConfirmedEmail,
  sendTransferSuccessEmail,
  sendTransferFailedEmail,
} from '../lib/email';

const WEBHOOK_SECRET = process.env.FEDAPAY_WEBHOOK_SECRET;

// 🔒 Vérification signature HMAC-SHA256 (Zero Trust)
const verifySignature = (rawBody: string, signature: string): boolean => {
  if (!WEBHOOK_SECRET) {
    console.error('[WEBHOOK] FEDAPAY_WEBHOOK_SECRET manquant');
    return false;
  }
  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
};

export const fedapayWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const signature = req.headers['x-fedapay-signature'] as string;
    if (!signature) {
      console.warn('[WEBHOOK] Missing signature');
      return res.status(401).json({ error: 'Missing signature' });
    }

    const rawBody = (req as any).rawBody;
    if (!rawBody || !verifySignature(rawBody, signature)) {
      console.warn('[WEBHOOK] Invalid signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const event = req.body;
    const eventId = event.id || `${event.name}_${event.entity?.id}`;
    const eventType = event.name;

    console.log(`[WEBHOOK] Received: ${eventType} (${eventId})`);

    // 🔒 IDEMPOTENCE : si l'événement a déjà été traité, on ignore
    const lockKey = `webhook:event:${eventId}`;
    const alreadyProcessed = await redis.get(lockKey);
    if (alreadyProcessed) {
      console.log(`[WEBHOOK] Duplicate event ${eventId} → ignoré`);
      return res.status(200).json({ received: true, duplicate: true });
    }

    await redis.setEx(lockKey, 86400, '1');

    // Acknowledge rapide (sinon FedaPay retry)
    res.status(200).json({ received: true });

    setImmediate(() =>
      processEvent(eventType, event.entity || event.data?.object).catch((err) =>
        console.error(`[WEBHOOK] Erreur traitement ${eventId}:`, err.message)
      )
    );
  } catch (err) {
    next(err);
  }
};

const processEvent = async (eventType: string, entity: any) => {
  if (!entity) return;

  switch (eventType) {
    case 'transaction.approved': {
      const tx = await prisma.transaction.findFirst({
        where: { fedapayTransactionId: String(entity.id) },
        include: { user: true, beneficiary: true },
      });
      if (!tx) {
        console.warn(`[WEBHOOK] Tx introuvable pour fedaId=${entity.id}`);
        return;
      }
      if (tx.status !== 'PENDING_PAYMENT') {
        console.log(`[WEBHOOK] Tx ${tx.id} déjà en ${tx.status}, skip`);
        return;
      }

      await prisma.transaction.update({
        where: { id: tx.id },
        data: { status: 'PAYMENT_CONFIRMED' },
      });
      console.log(`[WEBHOOK] ✅ ${tx.id} → PAYMENT_CONFIRMED`);

      // ✅ Email : "paiement reçu, décaissement en cours"
      sendTransferConfirmedEmail(
        tx.user.email,
        tx.user.firstName,
        tx.reference,
        tx.amountEur.toString(),
        tx.amountXof.toString(),
        `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`
      ).catch((err) => console.error('[EMAIL CONFIRMED]', err.message));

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
      console.log(`[WEBHOOK] 🚀 Payout queued pour ${tx.id}`);
      break;
    }

    case 'transaction.declined':
    case 'transaction.canceled': {
      const tx = await prisma.transaction.findFirst({
        where: {
          fedapayTransactionId: String(entity.id),
          status: 'PENDING_PAYMENT',
        },
        include: { user: true },
      });

      await prisma.transaction.updateMany({
        where: {
          fedapayTransactionId: String(entity.id),
          status: 'PENDING_PAYMENT',
        },
        data: { status: 'FAILED' },
      });
      console.log(`[WEBHOOK] ❌ Transaction ${entity.id} → FAILED`);

      // ✅ Email : "paiement refusé"
      if (tx) {
        sendTransferFailedEmail(
          tx.user.email,
          tx.user.firstName,
          tx.reference,
          tx.amountEur.toString(),
          'Le paiement par carte a été refusé ou annulé.'
        ).catch((err) => console.error('[EMAIL DECLINED]', err.message));
      }
      break;
    }

    case 'payout.sent': {
      const tx = await prisma.transaction.findFirst({
        where: {
          fedapayPayoutId: String(entity.id),
          status: 'PAYOUT_IN_PROGRESS',
        },
        include: { user: true, beneficiary: true },
      });

      await prisma.transaction.updateMany({
        where: {
          fedapayPayoutId: String(entity.id),
          status: 'PAYOUT_IN_PROGRESS',
        },
        data: { status: 'SUCCESS' },
      });
      console.log(`[WEBHOOK] 🎉 Payout ${entity.id} → SUCCESS`);

      // ✅ Email : "transfert livré"
      if (tx) {
        sendTransferSuccessEmail(
          tx.user.email,
          tx.user.firstName,
          tx.reference,
          tx.amountXof.toString(),
          `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`,
          tx.beneficiary.phone
        ).catch((err) => console.error('[EMAIL SUCCESS]', err.message));
      }
      break;
    }

    case 'payout.failed':
    case 'payout.canceled': {
      const tx = await prisma.transaction.findFirst({
        where: {
          fedapayPayoutId: String(entity.id),
          status: { in: ['PAYOUT_IN_PROGRESS', 'PROCESSING'] },
        },
        include: { user: true, beneficiary: true },
      });

      await prisma.transaction.updateMany({
        where: {
          fedapayPayoutId: String(entity.id),
          status: { in: ['PAYOUT_IN_PROGRESS', 'PROCESSING'] },
        },
        data: { status: 'FAILED' },
      });
      console.log(`[WEBHOOK] ⚠️ Payout ${entity.id} → FAILED`);

      // ✅ Email : "transfert échoué, remboursement en cours"
      if (tx) {
        sendTransferFailedEmail(
          tx.user.email,
          tx.user.firstName,
          tx.reference,
          tx.amountEur.toString(),
          `Le bénéficiaire ${tx.beneficiary.firstName} ${tx.beneficiary.lastName} n'a pas pu recevoir les fonds (numéro invalide ou opérateur indisponible).`
        ).catch((err) => console.error('[EMAIL FAILED]', err.message));
      }
      break;
    }

    default:
      console.log(`[WEBHOOK] Event ignoré: ${eventType}`);
  }
};