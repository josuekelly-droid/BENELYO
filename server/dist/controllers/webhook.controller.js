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
const email_1 = require("../lib/email");
const WEBHOOK_SECRET = process.env.FEDAPAY_WEBHOOK_SECRET;
// 🔒 Vérification signature HMAC-SHA256 — supporte 2 formats
// Format 1 (FedaPay standard) : "t=<timestamp>,s=<signature>"
// Format 2 (fallback) : signature hex brute sur rawBody
const verifySignature = (rawBody, signatureHeader) => {
    if (!WEBHOOK_SECRET) {
        console.error('[WEBHOOK] FEDAPAY_WEBHOOK_SECRET manquant');
        return false;
    }
    // ✅ Format 1 : t=<timestamp>,s=<signature>
    const match = signatureHeader.match(/t=([^,]+),s=([^,]+)/);
    if (match) {
        const [, timestamp, signature] = match;
        // Replay protection : rejeter si timestamp > 5 min
        const ts = parseInt(timestamp, 10);
        const now = Math.floor(Date.now() / 1000);
        if (Number.isNaN(ts) || Math.abs(now - ts) > 300) {
            console.warn('[WEBHOOK] Timestamp invalide ou trop ancien:', timestamp);
            return false;
        }
        // ✅ Le payload signé est "timestamp.rawBody"
        const signedPayload = `${timestamp}.${rawBody}`;
        const expected = crypto_1.default
            .createHmac('sha256', WEBHOOK_SECRET)
            .update(signedPayload)
            .digest('hex');
        try {
            return crypto_1.default.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
        }
        catch {
            return false;
        }
    }
    // ✅ Format 2 : signature hex brute sur rawBody
    const expected = crypto_1.default
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');
    try {
        return crypto_1.default.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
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
            // ✅ Log le header reçu pour debug (tronqué pour ne pas exposer le secret)
            console.warn('[WEBHOOK] Invalid signature. Header reçu:', signature.slice(0, 30) + '...');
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
            await prisma_1.prisma.transaction.update({
                where: { id: tx.id },
                data: { status: 'PAYMENT_CONFIRMED' },
            });
            console.log(`[WEBHOOK] ✅ ${tx.id} → PAYMENT_CONFIRMED`);
            (0, email_1.sendTransferConfirmedEmail)(tx.user.email, tx.user.firstName, tx.reference, tx.amountEur.toString(), tx.amountXof.toString(), `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`).catch((err) => console.error('[EMAIL CONFIRMED]', err.message));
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
            const tx = await prisma_1.prisma.transaction.findFirst({
                where: {
                    fedapayTransactionId: String(entity.id),
                    status: 'PENDING_PAYMENT',
                },
                include: { user: true },
            });
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayTransactionId: String(entity.id),
                    status: 'PENDING_PAYMENT',
                },
                data: { status: 'FAILED' },
            });
            console.log(`[WEBHOOK] ❌ Transaction ${entity.id} → FAILED`);
            if (tx) {
                (0, email_1.sendTransferFailedEmail)(tx.user.email, tx.user.firstName, tx.reference, tx.amountEur.toString(), 'Le paiement par carte a été refusé ou annulé.').catch((err) => console.error('[EMAIL DECLINED]', err.message));
            }
            break;
        }
        case 'payout.sent': {
            const tx = await prisma_1.prisma.transaction.findFirst({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: 'PAYOUT_IN_PROGRESS',
                },
                include: { user: true, beneficiary: true },
            });
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: 'PAYOUT_IN_PROGRESS',
                },
                data: { status: 'SUCCESS' },
            });
            console.log(`[WEBHOOK] 🎉 Payout ${entity.id} → SUCCESS`);
            if (tx) {
                (0, email_1.sendTransferSuccessEmail)(tx.user.email, tx.user.firstName, tx.reference, tx.amountXof.toString(), `${tx.beneficiary.firstName} ${tx.beneficiary.lastName}`, tx.beneficiary.phone).catch((err) => console.error('[EMAIL SUCCESS]', err.message));
            }
            break;
        }
        case 'payout.failed':
        case 'payout.canceled': {
            const tx = await prisma_1.prisma.transaction.findFirst({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: { in: ['PAYOUT_IN_PROGRESS', 'PROCESSING'] },
                },
                include: { user: true, beneficiary: true },
            });
            await prisma_1.prisma.transaction.updateMany({
                where: {
                    fedapayPayoutId: String(entity.id),
                    status: { in: ['PAYOUT_IN_PROGRESS', 'PROCESSING'] },
                },
                data: { status: 'FAILED' },
            });
            console.log(`[WEBHOOK] ⚠️ Payout ${entity.id} → FAILED`);
            if (tx) {
                (0, email_1.sendTransferFailedEmail)(tx.user.email, tx.user.firstName, tx.reference, tx.amountEur.toString(), `Le bénéficiaire ${tx.beneficiary.firstName} ${tx.beneficiary.lastName} n'a pas pu recevoir les fonds (numéro invalide ou opérateur indisponible).`).catch((err) => console.error('[EMAIL FAILED]', err.message));
            }
            break;
        }
        default:
            console.log(`[WEBHOOK] Event ignoré: ${eventType}`);
    }
};
//# sourceMappingURL=webhook.controller.js.map