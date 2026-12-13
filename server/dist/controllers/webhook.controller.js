"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fedapayWebhook = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../lib/prisma");
const redis_1 = require("../lib/redis");
const queues_1 = require("../lib/queues");
const WEBHOOK_SECRET = process.env.FEDAPAY_WEBHOOK_SECRET;
// 🔒 Vérification signature HMAC-SHA256 (Zero Trust)
const verifySignature = (rawBody, signature) => {
    if (!WEBHOOK_SECRET) {
        console.error('[WEBHOOK] FEDAPAY_WEBHOOK_SECRET manquant');
        return false;
    }
    const expected = crypto_1.default
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');
    try {
        return crypto_1.default.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    }
    catch {
        return false;
    }
};
const fedapayWebhook = async (req, res, next) => {
    try {
        const signature = req.headers['x-fedapay-signature'];
        if (!signature) {
            console.warn('[WEBHOOK] Missing signature');
            return res.status(401).json({ error: 'Missing signature' });
        }
        const rawBody = req.rawBody;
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
        const alreadyProcessed = await redis_1.redis.get(lockKey);
        if (alreadyProcessed) {
            console.log(`[WEBHOOK] Duplicate event ${eventId} → ignoré`);
            return res.status(200).json({ received: true, duplicate: true });
        }
        await redis_1.redis.setEx(lockKey, 86400, '1');
        // Acknowledge rapide (sinon FedaPay retry)
        res.status(200).json({ received: true });
        setImmediate(() => processEvent(eventType, event.entity || event.data?.object).catch((err) => console.error(`[WEBHOOK] Erreur traitement ${eventId}:`, err.message)));
    }
    catch (err) {
        next(err);
    }
};
exports.fedapayWebhook = fedapayWebhook;
const processEvent = async (eventType, entity) => {
    if (!entity)
        return;
    switch (eventType) {
        case 'transaction.approved': {
            const tx = await prisma_1.prisma.transaction.findFirst({
                where: { fedapayTransactionId: String(entity.id) },
            });
            if (!tx) {
                console.warn(`[WEBHOOK] Tx introuvable pour fedaId=${entity.id}`);
                return;
            }
            if (tx.status !== 'PENDING_PAYMENT') {
                console.log(`[WEBHOOK] Tx ${tx.id} déjà en ${tx.status}, skip`);
                return;
            }
            await prisma_1.prisma.transaction.update({
                where: { id: tx.id },
                data: { status: 'PAYMENT_CONFIRMED' },
            });
            console.log(`[WEBHOOK] ✅ ${tx.id} → PAYMENT_CONFIRMED`);
            await queues_1.payoutQueue.add('payout', { transactionId: tx.id }, {
                attempts: 3,
                backoff: { type: 'exponential', delay: 5000 },
                removeOnComplete: 100,
                removeOnFail: 500,
            });
            console.log(`[WEBHOOK] 🚀 Payout queued pour ${tx.id}`);
            break;
        }
        case 'transaction.declined':
        case 'transaction.canceled': {
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayTransactionId: String(entity.id),
                    status: 'PENDING_PAYMENT',
                },
                data: { status: 'FAILED' },
            });
            console.log(`[WEBHOOK] ❌ Transaction ${entity.id} → FAILED`);
            break;
        }
        case 'payout.sent': {
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: 'PAYOUT_IN_PROGRESS',
                },
                data: { status: 'SUCCESS' },
            });
            console.log(`[WEBHOOK] 🎉 Payout ${entity.id} → SUCCESS`);
            break;
        }
        case 'payout.failed':
        case 'payout.canceled': {
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: { in: ['PAYOUT_IN_PROGRESS', 'PROCESSING'] },
                },
                data: { status: 'FAILED' },
            });
            console.log(`[WEBHOOK] ⚠️ Payout ${entity.id} → FAILED`);
            break;
        }
        default:
            console.log(`[WEBHOOK] Event ignoré: ${eventType}`);
    }
};
//# sourceMappingURL=webhook.controller.js.map