import { Request, Response, NextFunction } from 'express';
import { verifyToken, isSessionValid } from '../utils/jwt';
import { AppError } from '../utils/errors';

export interface AuthRequest extends Request {
  user?: { userId: string; role: string; jti: string };
}

export const requireAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies?.token;
    if (!token) throw new AppError('Non authentifié', 401);

    const payload = verifyToken(token);
    const validSession = await isSessionValid(payload.jti);
    if (!validSession) throw new AppError('Session expirée ou révoquée', 401);

    req.user = payload;
    next();
  } catch (err: any) {
    // ✅ Si c'est déjà une AppError (Non authentifié, Session expirée...),
    // on la laisse passer telle quelle au errorHandler
    if (err instanceof AppError) {
      return next(err);
    }
    // Sinon (jwt expired, jwt malformed, jwt invalid...) → Token invalide
    next(new AppError('Token invalide', 401));
  }
};

export const requireRole = (...roles: string[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Accès refusé', 403));
    }
    next();
  };
};