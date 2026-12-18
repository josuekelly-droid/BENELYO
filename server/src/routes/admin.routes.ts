import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  requireAdmin,
  requireSuperAdmin,
  requireFinance,
} from '../middlewares/admin.middleware';
import {
  getAdminStats,
  listUsers,
  getUserDetail,
  updateUserRole,
  toggleUserLock,
  listAllTransactions,
  getAdminSettings,
  updateSettings,
} from '../controllers/admin.controller';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

// Dashboard
router.get('/stats', getAdminStats);

// Users
router.get('/users', listUsers);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id/role', requireSuperAdmin, updateUserRole);
router.patch('/users/:id/lock', toggleUserLock);

// Transactions
router.get('/transactions', listAllTransactions);

// Settings
router.get('/settings', requireFinance, getAdminSettings);
router.put('/settings', requireFinance, updateSettings);

export default router;