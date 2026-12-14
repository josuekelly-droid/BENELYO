import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { verifyAntiBot } from '../middlewares/antibot.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  register,
  login,
  logout,
  me,
  verifyEmail,
  forgotPassword,
  resetPassword,
} from '../controllers/auth.controller';
import { updateProfile, changePassword } from '../controllers/auth.controller';

const router = Router();

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Trop de tentatives, réessayez plus tard.' },
});

const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Trop de demandes de réinitialisation, réessayez dans 1h.',
  },
});

router.post('/register', strictLimiter, verifyAntiBot, register);
router.post('/login', strictLimiter, login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);
router.get('/verify-email/:token', verifyEmail);
router.post('/forgot-password', resetLimiter, forgotPassword);
router.post('/reset-password', strictLimiter, resetPassword);
router.patch('/profile', requireAuth, updateProfile);
router.post('/change-password', requireAuth, changePassword);

export default router;