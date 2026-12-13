import { Request, Response, NextFunction } from 'express';
import { getSettings } from '../services/settings.service';

// Route publique : expose uniquement les paramètres non-sensibles
export const getPublicSettings = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const settings = await getSettings();
    res.json({
      success: true,
      data: {
        exchangeRate: Number(settings.exchangeRate),
        commissionRate: Number(settings.commissionRate),
        minAmount: Number(settings.minAmount),
        maxAmount: Number(settings.maxAmount),
      },
    });
  } catch (err) {
    next(err);
  }
};