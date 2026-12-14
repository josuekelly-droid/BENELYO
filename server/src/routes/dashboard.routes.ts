import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { getDashboardStats } from '../controllers/dashboard.controller';

const router = Router();
router.use(requireAuth);

router.get('/stats', getDashboardStats);

export default router;