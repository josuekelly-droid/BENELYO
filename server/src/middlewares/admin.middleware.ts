import { Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { AuthRequest } from './auth.middleware';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCIAL_MANAGER', 'SUPPORT'];
const SUPER_ADMIN_ROLES = ['SUPER_ADMIN'];
const FINANCE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'FINANCIAL_MANAGER'];

export const requireAdmin = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    return next(new AppError('Accès administrateur requis', 403));
  }
  next();
};

export const requireSuperAdmin = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  if (!req.user || !SUPER_ADMIN_ROLES.includes(req.user.role)) {
    return next(new AppError('Accès super administrateur requis', 403));
  }
  next();
};

export const requireFinance = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  if (!req.user || !FINANCE_ROLES.includes(req.user.role)) {
    return next(new AppError('Accès financier requis', 403));
  }
  next();
};