import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken, storeSession, revokeSession } from '../utils/jwt';
import { AppError } from '../utils/errors';
import { registerSchema, loginSchema } from '../validators/auth.validator';
import { AuthRequest } from '../middlewares/auth.middleware';

const isProd = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,                                        // HTTPS obligatoire en prod
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax', // 'none' en prod (cross-domain), 'lax' en local
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError('Un compte existe déjà avec cet email', 409);

    const hashedPassword = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });

    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) throw new AppError('Identifiants invalides', 401);

    const valid = await comparePassword(data.password, user.password);
    if (!valid) throw new AppError('Identifiants invalides', 401);

    const token = signToken(user.id, user.role);
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    await storeSession(payload.jti, user.id);

    res.cookie('token', token, COOKIE_OPTIONS);
    res.json({
      success: true,
      data: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (req.user?.jti) await revokeSession(req.user.jti);
    res.clearCookie('token', { path: '/' });
    res.json({ success: true, message: 'Déconnecté' });
  } catch (err) {
    next(err);
  }
};

export const me = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, role: true, isVerified: true },
    });
    if (!user) throw new AppError('Utilisateur introuvable', 404);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};