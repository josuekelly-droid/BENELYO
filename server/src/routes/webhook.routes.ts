import { Router } from 'express';
import {
  cinetpayWebhook,
  cinetpayPayoutWebhook,
} from '../controllers/webhook.controller';

const router = Router();

// CinetPay — notification de paiement carte
router.post('/cinetpay', cinetpayWebhook);

// CinetPay — notification de décaissement Mobile Money
router.post('/cinetpay-payout', cinetpayPayoutWebhook);

export default router;