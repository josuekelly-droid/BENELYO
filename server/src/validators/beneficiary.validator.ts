import { z } from 'zod';

export const beneficiarySchema = z.object({
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(2).max(50),
  phone: z.string().regex(/^\+229[0-9]{8,10}$/, 'Numéro béninois invalide (+229...)'),
  operator: z.enum(['MTN', 'MOOV']),
});

export const idParamSchema = z.object({
  id: z.string().uuid('Identifiant invalide'),
});

export const updateBeneficiarySchema = beneficiarySchema.partial();