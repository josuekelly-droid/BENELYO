import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  simulateTransfer,
  createTransferHandler,
  listTransactions,
  getTransaction,
} from '../controllers/transaction.controller';

const router = Router();

// ===== ROUTE PUBLIQUE =====
// Simulation : lecture seule, rate-limitée, aucune auth requise
const simulatorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 60, // 60 simulations / IP / 15 min
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Trop de simulations, réessayez dans quelques instants.',
  },
});

router.post('/simulate', simulatorLimiter, simulateTransfer);

// ===== ROUTES PROTÉGÉES =====
router.use(requireAuth);

router.post('/', createTransferHandler);
router.get('/', listTransactions);
router.get('/:id', getTransaction);

export default router;