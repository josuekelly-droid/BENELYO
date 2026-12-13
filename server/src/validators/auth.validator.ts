import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Minimum 8 caractères')
  .regex(/[A-Z]/, 'Doit contenir une majuscule')
  .regex(/[a-z]/, 'Doit contenir une minuscule')
  .regex(/[0-9]/, 'Doit contenir un chiffre');

// ✅ Plus d'antibotSchema — c'est le rôle du middleware verifyAntiBot
export const registerSchema = z.object({
  firstName: z.string().min(2, 'Prénom trop court').max(50),
  lastName: z.string().min(2, 'Nom trop court').max(50),
  email: z.string().email('Email invalide'),
  // ✅ Accepte "+33 6 12 34 56 78", "+33612345678", "+33-6-12-34-56-78"
  phone: z
    .string()
    .transform((v) => v.replace(/[\s\-\(\)\.]/g, ''))
    .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro de téléphone invalide')),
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