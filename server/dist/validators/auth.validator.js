"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyEmailSchema = exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
const passwordSchema = zod_1.z
    .string()
    .min(8, 'Minimum 8 caractères')
    .regex(/[A-Z]/, 'Doit contenir une majuscule')
    .regex(/[a-z]/, 'Doit contenir une minuscule')
    .regex(/[0-9]/, 'Doit contenir un chiffre');
// ✅ Plus d'antibotSchema — c'est le rôle du middleware verifyAntiBot
exports.registerSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2, 'Prénom trop court').max(50),
    lastName: zod_1.z.string().min(2, 'Nom trop court').max(50),
    email: zod_1.z.string().email('Email invalide'),
    // ✅ Accepte "+33 6 12 34 56 78", "+33612345678", "+33-6-12-34-56-78"
    phone: zod_1.z
        .string()
        .transform((v) => v.replace(/[\s\-\(\)\.]/g, ''))
        .pipe(zod_1.z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro de téléphone invalide')),
    password: passwordSchema,
    acceptTerms: zod_1.z.literal(true, {
        message: 'Vous devez accepter les conditions',
    }),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide'),
    password: zod_1.z.string().min(1, 'Mot de passe requis'),
    rememberMe: zod_1.z.boolean().optional().default(false),
});
exports.forgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide'),
});
exports.resetPasswordSchema = zod_1.z.object({
    token: zod_1.z.string().min(1),
    password: passwordSchema,
});
exports.verifyEmailSchema = zod_1.z.object({
    token: zod_1.z.string().min(1),
});
//# sourceMappingURL=auth.validator.js.map