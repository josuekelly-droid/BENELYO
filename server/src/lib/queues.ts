import { Queue, Worker, Job } from 'bullmq';
import { prisma } from './prisma';
import { OPERATOR_TO_FEDAPAY_MODE } from './fedapay';

// Connexion BullMQ (Upstash-compatible)
const connection: any = {};

if (process.env.REDIS_URL) {
  const url = new URL(process.env.REDIS_URL);
  connection.host = url.hostname;
  connection.port = Number(url.port) || 6379;
  if (url.password) connection.password = decodeURIComponent(url.password);
  if (url.protocol === 'rediss:') connection.tls = {};
} else {
  connection.host = process.env.REDIS_HOST || '127.0.0.1';
  connection.port = Number(process.env.REDIS_PORT) || 6379;
}

export const payoutQueue = new Queue('payout-queue', { connection });

// Client REST FedaPay direct pour les payouts
const FEDAPAY_API_URL = 'https://api.fedapay.com/v1';

async function createFedaPayout(payload: {
  amount: number;
  currency: { iso: string };
  mode: string;
  customer: {
    firstname: string;
    lastname: string;
    phone_number: { number: string; country: string };
  };
  merchant_reference: string;
}) {
  const res = await fetch(`${FEDAPAY_API_URL}/payouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const json: any = await res.json();
  if (!res.ok) {
    console.error('[FEDAPAY PAYOUT ERROR]', res.status, JSON.stringify(json));
    throw new Error(
      `Payout error (${res.status}): ${json?.message || 'Unknown'}`
    );
  }
  return json['v1/payout'] ?? json;
}

// Worker : traite les jobs de payout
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

    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: 'PROCESSING' },
    });

    try {
      const mode = OPERATOR_TO_FEDAPAY_MODE[tx.beneficiary.operator];
      if (!mode) throw new Error(`Opérateur inconnu: ${tx.beneficiary.operator}`);

      const payout = await createFedaPayout({
        amount: Number(tx.amountXof),
        currency: { iso: 'XOF' },
        mode,
        merchant_reference: `BENELYO-${tx.reference}`,
        customer: {
          firstname: tx.beneficiary.firstName,
          lastname: tx.beneficiary.lastName,
          phone_number: {
            number: tx.beneficiary.phone.replace(/^\+229/, ''),
            country: 'bj',
          },
        },
      });

      if (payout.status === 'sent') {
        await prisma.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'SUCCESS',
            fedapayPayoutId: String(payout.id),
          },
        });
        console.log(`[PAYOUT WORKER] ✅ ${transactionId} SUCCESS`);
      } else {
        await prisma.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'PAYOUT_IN_PROGRESS',
            fedapayPayoutId: String(payout.id),
          },
        });
        console.log(`[PAYOUT WORKER] ⏳ ${transactionId} PAYOUT_IN_PROGRESS`);
      }
    } catch (err: any) {
      console.error(`[PAYOUT WORKER] ❌ ${transactionId}`, err.message);
      await prisma.transaction.update({
        where: { id: transactionId },
        data: { status: 'FAILED' },
      });
      throw err;
    }
  },
  { connection, concurrency: 3 }
);

payoutWorker.on('failed', (job, err) => {
  console.error(
    `[PAYOUT WORKER] Job ${job?.id} échoué après ${job?.attemptsMade} tentatives:`,
    err.message
  );
});

payoutWorker.on('completed', (job) => {
  console.log(`[PAYOUT WORKER] Job ${job.id} terminé`);
});

console.log('[BULLMQ] Payout queue & worker démarrés');