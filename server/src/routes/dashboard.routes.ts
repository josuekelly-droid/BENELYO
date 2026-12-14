import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { getDashboardStats, getDashboardChart } from '../controllers/dashboard.controller';


const router = Router();
router.use(requireAuth);

router.get('/stats', getDashboardStats);
router.get('/chart', getDashboardChart);

export default router;