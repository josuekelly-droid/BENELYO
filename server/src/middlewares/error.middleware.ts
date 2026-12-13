import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { ZodError } from 'zod';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: 'Données invalides',
      errors: err.issues.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }
  console.error('[UNHANDLED ERROR]', err);
  return res.status(500).json({ success: false, message: 'Erreur interne du serveur' });
};