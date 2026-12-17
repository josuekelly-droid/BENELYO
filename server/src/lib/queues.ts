import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { prisma } from './prisma';
import { createCinetPayPayout } from './cinetpay';

// ============================================================
// Connexion Redis (ioredis obligatoire pour BullMQ)
// ============================================================
const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error('REDIS_URL manquante dans .env');
}

const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

connection.on('error', (err) => {
  console.error('[Ioredis] Erreur:', err.message);
});

connection.on('ready', () => {
  console.log('[Ioredis] Connecté ✅');
});

// ============================================================
// Queue de payout
// ============================================================
export const payoutQueue = new Queue('payout-queue', { connection });

payoutQueue.on('error', (err) => {
  console.error('[PAYOUT QUEUE] Erreur:', err.message);
});

// ============================================================
// Helper : parse téléphone international en (prefix, local)
// Ex: "+2290151827718" → { prefix: "229", phone: "0151827718" }
// ============================================================
const parsePhoneForCinetPay = (rawPhone: string): {
  prefix: string;
  phone: string;
} => {
  const cleaned = rawPhone.replace(/[\s\-\(\)\.]/g, '').replace(/^\+/, '');

  // Préfixes pays connus (3 chiffres)
  const knownPrefixes = ['229', '225', '221', '228', '226', '227', '223'];

  for (const prefix of knownPrefixes) {
    if (cleaned.startsWith(prefix)) {
      return { prefix, phone: cleaned.slice(prefix.length) };
    }
  }

  // Fallback : on suppose +229 (Bénin) si rien ne matche
  console.warn(
    `[PAYOUT WORKER] Préfixe inconnu pour "${rawPhone}" → fallback BJ (229)`
  );
  return { prefix: '229', phone: cleaned };
};

// ============================================================
// Worker : traite les jobs de payout
// ============================================================
export const payoutWorker = new Worker(
  'payout-queue',
  async (job: Job) => {
    const { transactionId } = job.data;
    console.log(`[PAYOUT WORKER] Traitement ${transactionId}`);

    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { beneficiary: true },
    });

    if (!tx) throw new Error(`Transaction ${transactionId} introuvable`);
    if (!['PAYMENT_CONFIRMED', 'PROCESSING'].includes(tx.status)) {
      console.log(`[PAYOUT WORKER] Skip ${transactionId} - statut ${tx.status}`);
      return;
    }

    // Passe en PROCESSING avant l'appel API
    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: 'PROCESSING' },
    });

    try {
      // Parse le téléphone pour CinetPay (prefix + local séparés)
      const { prefix, phone } = parsePhoneForCinetPay(tx.beneficiary.phone);

      const backendUrl =
        process.env.BACKEND_URL || 'http://localhost:5000';

      // ✅ Appel CinetPay pour le payout
      // Note : CinetPay détecte automatiquement MTN vs Moov depuis le numéro
      const payout = await createCinetPayPayout({
        transactionId: `PAYOUT-${tx.reference}`,
        amountXof: Math.round(Number(tx.amountXof)),
        prefix,
        phone,
        name: tx.beneficiary.lastName,
        surname: tx.beneficiary.firstName,
        notifyUrl: `${backendUrl}/api/webhooks/cinetpay-payout`,
      });

      // ✅ CinetPay retourne un providerId (= transaction_id côté CinetPay)
      // Le statut final arrivera via webhook (payout.sent/failed)
      await prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: 'PAYOUT_IN_PROGRESS',
          fedapayPayoutId: payout.providerId, // réutilise le champ (à renommer plus tard)
        },
      });

      console.log(
        `[PAYOUT WORKER] ⏳ ${transactionId} PAYOUT_IN_PROGRESS (providerId: ${payout.providerId})`
      );
    } catch (err: any) {
      console.error(`[PAYOUT WORKER] ❌ ${transactionId}`, err.message);

      // Marque en FAILED si l'appel a échoué
      // Un remboursement manuel devra être envisagé (dashboard admin)
      await prisma.transaction.update({
        where: { id: transactionId },
        data: { status: 'FAILED' },
      });

      throw err; // BullMQ retry selon la config
    }
  },
  {
    connection,
    concurrency: 3,
    // ✅ Options optimisées pour réduire la conso Redis
    drainDelay: 30,
    stalledInterval: 120_000,
    lockDuration: 60_000,
  }
);

// ============================================================
// Logs & monitoring
// ============================================================
payoutWorker.on('error', (err) => {
  console.error('[PAYOUT WORKER] Erreur Redis:', err.message);
});

payoutWorker.on('failed', (job, err) => {
  console.error(
    `[PAYOUT WORKER] Job ${job?.id} échoué après ${job?.attemptsMade} tentatives:`,
    err.message
  );
});

payoutWorker.on('completed', (job) => {
  console.log(`[PAYOUT WORKER] Job ${job.id} terminé`);
});

console.log(
  '[BULLMQ] Payout queue & worker démarrés (drainDelay=30s, stalled=120s, CinetPay)'
);