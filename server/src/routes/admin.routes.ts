import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  requireAdmin,
  requireSuperAdmin,
  requireFinance,
} from '../middlewares/admin.middleware';
import {
  getAdminStats,
  getAdminChart,
  listUsers,
  getUserDetail,
  updateUserRole,
  toggleUserLock,
  listAllTransactions,
  getTransactionDetail,
  refundTransaction,
  markTransactionRefunded,
  exportTransactionsCSV,
  exportUsersCSV,
  getAdminSettings,
  updateSettings,
} from '../controllers/admin.controller';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

// Dashboard
router.get('/stats', getAdminStats);
router.get('/chart', getAdminChart);

// Users
router.get('/users', listUsers);
router.get('/users/export.csv', exportUsersCSV);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id/role', requireSuperAdmin, updateUserRole);
router.patch('/users/:id/lock', toggleUserLock);

// Transactions
router.get('/transactions', listAllTransactions);
router.get('/transactions/export.csv', exportTransactionsCSV);
router.get('/transactions/:id', getTransactionDetail);
router.post('/transactions/:id/refund', refundTransaction);
router.post('/transactions/:id/mark-refunded', markTransactionRefunded);

// Settings
router.get('/settings', requireFinance, getAdminSettings);
router.put('/settings', requireFinance, updateSettings);

export default router;