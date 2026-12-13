"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.payoutWorker = exports.payoutQueue = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const prisma_1 = require("./prisma");
const fedapay_1 = require("./fedapay");
// Connexion ioredis (obligatoire pour BullMQ)
const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
    throw new Error('REDIS_URL manquante dans .env');
}
// ioredis gère le rediss:// + TLS automatiquement
const connection = new ioredis_1.default(redisUrl, {
    maxRetriesPerRequest: null, // requis par BullMQ
    enableReadyCheck: false,
});
connection.on('error', (err) => {
    console.error('[Ioredis] Erreur:', err.message);
});
connection.on('ready', () => {
    console.log('[Ioredis] Connecté ✅');
});
exports.payoutQueue = new bullmq_1.Queue('payout-queue', { connection });
// Client REST FedaPay direct pour les payouts
const FEDAPAY_API_URL = 'https://api.fedapay.com/v1';
async function createFedaPayout(payload) {
    const res = await fetch(`${FEDAPAY_API_URL}/payouts`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
        console.error('[FEDAPAY PAYOUT ERROR]', res.status, JSON.stringify(json));
        throw new Error(`Payout error (${res.status}): ${json?.message || 'Unknown'}`);
    }
    return json['v1/payout'] ?? json;
}
// Worker : traite les jobs de payout
exports.payoutWorker = new bullmq_1.Worker('payout-queue', async (job) => {
    const { transactionId } = job.data;
    console.log(`[PAYOUT WORKER] Traitement ${transactionId}`);
    const tx = await prisma_1.prisma.transaction.findUnique({
        where: { id: transactionId },
        include: { beneficiary: true },
    });
    if (!tx)
        throw new Error(`Transaction ${transactionId} introuvable`);
    if (!['PAYMENT_CONFIRMED', 'PROCESSING'].includes(tx.status)) {
        console.log(`[PAYOUT WORKER] Skip ${transactionId} - statut ${tx.status}`);
        return;
    }
    await prisma_1.prisma.transaction.update({
        where: { id: transactionId },
        data: { status: 'PROCESSING' },
    });
    try {
        const mode = fedapay_1.OPERATOR_TO_FEDAPAY_MODE[tx.beneficiary.operator];
        if (!mode)
            throw new Error(`Opérateur inconnu: ${tx.beneficiary.operator}`);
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
            await prisma_1.prisma.transaction.update({
                where: { id: transactionId },
                data: {
                    status: 'SUCCESS',
                    fedapayPayoutId: String(payout.id),
                },
            });
            console.log(`[PAYOUT WORKER] ✅ ${transactionId} SUCCESS`);
        }
        else {
            await prisma_1.prisma.transaction.update({
                where: { id: transactionId },
                data: {
                    status: 'PAYOUT_IN_PROGRESS',
                    fedapayPayoutId: String(payout.id),
                },
            });
            console.log(`[PAYOUT WORKER] ⏳ ${transactionId} PAYOUT_IN_PROGRESS`);
        }
    }
    catch (err) {
        console.error(`[PAYOUT WORKER] ❌ ${transactionId}`, err.message);
        await prisma_1.prisma.transaction.update({
            where: { id: transactionId },
            data: { status: 'FAILED' },
        });
        throw err;
    }
}, { connection, concurrency: 3 });
exports.payoutWorker.on('failed', (job, err) => {
    console.error(`[PAYOUT WORKER] Job ${job?.id} échoué après ${job?.attemptsMade} tentatives:`, err.message);
});
exports.payoutWorker.on('completed', (job) => {
    console.log(`[PAYOUT WORKER] Job ${job.id} terminé`);
});
console.log('[BULLMQ] Payout queue & worker démarrés');
//# sourceMappingURL=queues.js.map