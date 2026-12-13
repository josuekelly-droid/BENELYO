import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  simulateTransfer, createTransferHandler, listTransactions, getTransaction,
} from '../controllers/transaction.controller';

const router = Router();
router.use(requireAuth);

router.post('/simulate', simulateTransfer);
router.post('/', createTransferHandler);
router.get('/', listTransactions);
router.get('/:id', getTransaction);

export default router;