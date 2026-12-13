import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Minimum 8 caractères')
  .regex(/[A-Z]/, 'Doit contenir une majuscule')
  .regex(/[a-z]/, 'Doit contenir une minuscule')
  .regex(/[0-9]/, 'Doit contenir un chiffre');

const antibotSchema = z.object({
  honeypot: z.string().optional(),
  mathA: z.number(),
  mathB: z.number(),
  mathAnswer: z.number(),
  formOpenedAt: z.number(),
});

export const registerSchema = antibotSchema.extend({
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(2).max(50),
  email: z.string().email('Email invalide'),
  phone: z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro invalide'),
  password: passwordSchema,
  acceptTerms: z.literal(true, {
    message: 'Vous devez accepter les conditions',
  }),
});

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Email invalide'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
});