import { Router } from 'express';
import { fedapayWebhook } from '../controllers/webhook.controller';

const router = Router();

// Route publique mais protégée par signature HMAC
router.post('/fedapay', fedapayWebhook);

export default router;