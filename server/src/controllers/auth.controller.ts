import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken, storeSession, revokeSession } from '../utils/jwt';
import { AppError } from '../utils/errors';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/auth.validator';
import { AuthRequest } from '../middlewares/auth.middleware';
import { sendVerificationEmail, sendPasswordResetEmail } from '../lib/email';

const isProd = process.env.NODE_ENV === 'production';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  path: '/',
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

const hashToken = (token: string) =>
  crypto.createHash('sha256').update(token).digest('hex');

// ===== REGISTER =====
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) throw new AppError('Un compte existe déjà avec cet email', 409);

    const hashedPassword = await hashPassword(data.password);
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const verifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        emailVerifyToken: hashToken(verifyToken),
        emailVerifyExpiry: verifyExpiry,
      },
      select: { id: true, email: true, firstName: true },
    });

    sendVerificationEmail(user.email, user.firstName, verifyToken).catch(
      (err) => console.error('[EMAIL VERIFY]', err.message)
    );

    res.status(201).json({
      success: true,
      message: 'Compte créé. Vérifiez votre email pour activer votre compte.',
      data: { id: user.id, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

// ===== LOGIN =====
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });

    if (!user) throw new AppError('Identifiants invalides', 401);

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new AppError(
        `Compte temporairement verrouillé. Réessayez dans ${minutes} min.`,
        423
      );
    }

    const valid = await comparePassword(data.password, user.password);
    if (!valid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: attempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000)
            : null,
        },
      });
      if (shouldLock) {
        throw new AppError(
          `Trop de tentatives. Compte verrouillé ${LOCK_DURATION_MINUTES} min.`,
          423
        );
      }
      throw new AppError('Identifiants invalides', 401);
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    if (!user.isVerified) {
      // Renvoie un nouvel email de vérification
      const verifyToken = crypto.randomBytes(32).toString('hex');
      await prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerifyToken: hashToken(verifyToken),
          emailVerifyExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      sendVerificationEmail(user.email, user.firstName, verifyToken).catch(
        (err) => console.error('[EMAIL VERIFY]', err.message)
      );
      throw new AppError(
        'Compte non vérifié. Un nouvel email de vérification vous a été envoyé.',
        403
      );
    }

    const rememberMe = data.rememberMe;
    const token = signToken(user.id, user.role, rememberMe);
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString()
    );
    await storeSession(payload.jti, user.id, rememberMe);

    const maxAge = rememberMe
      ? 30 * 24 * 60 * 60 * 1000
      : 7 * 24 * 60 * 60 * 1000;

    res.cookie('token', token, { ...COOKIE_OPTIONS, maxAge });
    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        role: user.role,
        kycStatus: user.kycStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===== LOGOUT =====
export const logout = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.user?.jti) await revokeSession(req.user.jti);
    res.clearCookie('token', { path: '/' });
    res.json({ success: true, message: 'Déconnecté' });
  } catch (err) {
    next(err);
  }
};

// ===== ME =====
export const me = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isVerified: true,
        kycStatus: true,
      },
    });
    if (!user) throw new AppError('Utilisateur introuvable', 404);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// ===== VERIFY EMAIL =====
export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { token } = verifyEmailSchema.parse(req.params);
    const hashed = hashToken(token);

    const user = await prisma.user.findFirst({
      where: {
        emailVerifyToken: hashed,
        emailVerifyExpiry: { gt: new Date() },
      },
    });

    if (!user) throw new AppError('Lien invalide ou expiré', 400);
    if (user.isVerified) throw new AppError('Email déjà vérifié', 400);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        emailVerifyToken: null,
        emailVerifyExpiry: null,
      },
    });

    res.json({
      success: true,
      message: 'Email vérifié. Vous pouvez vous connecter.',
    });
  } catch (err) {
    next(err);
  }
};

// ===== FORGOT PASSWORD =====
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    // Réponse identique même si l'email n'existe pas (anti-enumeration)
    if (!user) {
      return res.json({
        success: true,
        message:
          'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashToken(resetToken),
        passwordResetExpiry: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    sendPasswordResetEmail(user.email, user.firstName, resetToken).catch(
      (err) => console.error('[EMAIL RESET]', err.message)
    );

    res.json({
      success: true,
      message:
        'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
    });
  } catch (err) {
    next(err);
  }
};

// ===== RESET PASSWORD =====
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const hashed = hashToken(token);

    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: hashed,
        passwordResetExpiry: { gt: new Date() },
      },
    });

    if (!user) throw new AppError('Lien invalide ou expiré', 400);

    const hashedPassword = await hashPassword(password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpiry: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    res.json({
      success: true,
      message: 'Mot de passe réinitialisé. Vous pouvez vous connecter.',
    });
  } catch (err) {
    next(err);
  }
};