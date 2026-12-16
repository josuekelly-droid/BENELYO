"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePassword = exports.updateProfile = exports.resetPassword = exports.forgotPassword = exports.verifyEmail = exports.me = exports.logout = exports.login = exports.register = void 0;
const crypto_1 = __importDefault(require("crypto"));
const zod_1 = require("zod"); // ✅ AJOUTÉ — manquait pour updateProfile/changePassword
const prisma_1 = require("../lib/prisma");
const password_1 = require("../utils/password");
const jwt_1 = require("../utils/jwt");
const errors_1 = require("../utils/errors");
const auth_validator_1 = require("../validators/auth.validator");
const email_1 = require("../lib/email");
const redis_1 = require("../lib/redis");
const isProd = process.env.NODE_ENV === 'production';
const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax'),
    path: '/',
};
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const hashToken = (token) => crypto_1.default.createHash('sha256').update(token).digest('hex');
// ===== REGISTER =====
const register = async (req, res, next) => {
    try {
        const data = auth_validator_1.registerSchema.parse(req.body);
        const existing = await prisma_1.prisma.user.findUnique({
            where: { email: data.email },
        });
        if (existing)
            throw new errors_1.AppError('Un compte existe déjà avec cet email', 409);
        const hashedPassword = await (0, password_1.hashPassword)(data.password);
        const verifyToken = crypto_1.default.randomBytes(32).toString('hex');
        const verifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const user = await prisma_1.prisma.user.create({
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
        (0, email_1.sendVerificationEmail)(user.email, user.firstName, verifyToken).catch((err) => console.error('[EMAIL VERIFY]', err.message));
        res.status(201).json({
            success: true,
            message: 'Compte créé. Vérifiez votre email pour activer votre compte.',
            data: { id: user.id, email: user.email },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.register = register;
// ===== LOGIN =====
const login = async (req, res, next) => {
    try {
        const data = auth_validator_1.loginSchema.parse(req.body);
        const user = await prisma_1.prisma.user.findUnique({ where: { email: data.email } });
        if (!user)
            throw new errors_1.AppError('Identifiants invalides', 401);
        if (user.lockedUntil && user.lockedUntil > new Date()) {
            const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
            throw new errors_1.AppError(`Compte temporairement verrouillé. Réessayez dans ${minutes} min.`, 423);
        }
        const valid = await (0, password_1.comparePassword)(data.password, user.password);
        if (!valid) {
            const attempts = user.failedLoginAttempts + 1;
            const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
            await prisma_1.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: attempts,
                    lockedUntil: shouldLock
                        ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000)
                        : null,
                },
            });
            if (shouldLock) {
                throw new errors_1.AppError(`Trop de tentatives. Compte verrouillé ${LOCK_DURATION_MINUTES} min.`, 423);
            }
            throw new errors_1.AppError('Identifiants invalides', 401);
        }
        if (user.failedLoginAttempts > 0 || user.lockedUntil) {
            await prisma_1.prisma.user.update({
                where: { id: user.id },
                data: { failedLoginAttempts: 0, lockedUntil: null },
            });
        }
        if (!user.isVerified) {
            const verifyToken = crypto_1.default.randomBytes(32).toString('hex');
            await prisma_1.prisma.user.update({
                where: { id: user.id },
                data: {
                    emailVerifyToken: hashToken(verifyToken),
                    emailVerifyExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
                },
            });
            (0, email_1.sendVerificationEmail)(user.email, user.firstName, verifyToken).catch((err) => console.error('[EMAIL VERIFY]', err.message));
            throw new errors_1.AppError('Compte non vérifié. Un nouvel email de vérification vous a été envoyé.', 403);
        }
        const rememberMe = data.rememberMe;
        const token = (0, jwt_1.signToken)(user.id, user.role, rememberMe);
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
        await (0, jwt_1.storeSession)(payload.jti, user.id, rememberMe);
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
    }
    catch (err) {
        next(err);
    }
};
exports.login = login;
// ===== LOGOUT =====
const logout = async (req, res, next) => {
    try {
        if (req.user?.jti)
            await (0, jwt_1.revokeSession)(req.user.jti);
        res.clearCookie('token', { path: '/' });
        res.json({ success: true, message: 'Déconnecté' });
    }
    catch (err) {
        next(err);
    }
};
exports.logout = logout;
// ===== ME =====
const me = async (req, res, next) => {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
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
        if (!user)
            throw new errors_1.AppError('Utilisateur introuvable', 404);
        res.json({ success: true, data: user });
    }
    catch (err) {
        next(err);
    }
};
exports.me = me;
// ===== VERIFY EMAIL =====
const verifyEmail = async (req, res, next) => {
    try {
        const { token } = auth_validator_1.verifyEmailSchema.parse(req.params);
        const hashed = hashToken(token);
        const user = await prisma_1.prisma.user.findFirst({
            where: {
                emailVerifyToken: hashed,
                emailVerifyExpiry: { gt: new Date() },
            },
        });
        if (!user)
            throw new errors_1.AppError('Lien invalide ou expiré', 400);
        if (user.isVerified)
            throw new errors_1.AppError('Email déjà vérifié', 400);
        await prisma_1.prisma.user.update({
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
    }
    catch (err) {
        next(err);
    }
};
exports.verifyEmail = verifyEmail;
// ===== FORGOT PASSWORD =====
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = auth_validator_1.forgotPasswordSchema.parse(req.body);
        const user = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.json({
                success: true,
                message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
            });
        }
        const resetToken = crypto_1.default.randomBytes(32).toString('hex');
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                passwordResetToken: hashToken(resetToken),
                passwordResetExpiry: new Date(Date.now() + 60 * 60 * 1000),
            },
        });
        (0, email_1.sendPasswordResetEmail)(user.email, user.firstName, resetToken).catch((err) => console.error('[EMAIL RESET]', err.message));
        res.json({
            success: true,
            message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
        });
    }
    catch (err) {
        next(err);
    }
};
exports.forgotPassword = forgotPassword;
// ===== RESET PASSWORD =====
const resetPassword = async (req, res, next) => {
    try {
        const { token, password } = auth_validator_1.resetPasswordSchema.parse(req.body);
        const hashed = hashToken(token);
        const user = await prisma_1.prisma.user.findFirst({
            where: {
                passwordResetToken: hashed,
                passwordResetExpiry: { gt: new Date() },
            },
        });
        if (!user)
            throw new errors_1.AppError('Lien invalide ou expiré', 400);
        const hashedPassword = await (0, password_1.hashPassword)(password);
        await prisma_1.prisma.user.update({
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
    }
    catch (err) {
        next(err);
    }
};
exports.resetPassword = resetPassword;
// ===== METTRE À JOUR LE PROFIL =====
const updateProfile = async (req, res, next) => {
    try {
        const data = zod_1.z
            .object({
            firstName: zod_1.z.string().min(2).max(50),
            lastName: zod_1.z.string().min(2).max(50),
            phone: zod_1.z
                .string()
                .transform((v) => v.replace(/[\s\-\(\)\.]/g, ''))
                .pipe(zod_1.z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro invalide')),
        })
            .parse(req.body);
        const user = await prisma_1.prisma.user.update({
            where: { id: req.user.userId },
            data,
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                kycStatus: true,
            },
        });
        res.json({ success: true, data: user });
    }
    catch (err) {
        next(err);
    }
};
exports.updateProfile = updateProfile;
// ===== CHANGER LE MOT DE PASSE =====
const changePassword = async (req, res, next) => {
    try {
        const data = zod_1.z
            .object({
            currentPassword: zod_1.z.string().min(1, 'Mot de passe actuel requis'),
            newPassword: zod_1.z
                .string()
                .min(8, 'Minimum 8 caractères')
                .regex(/[A-Z]/, 'Doit contenir une majuscule')
                .regex(/[a-z]/, 'Doit contenir une minuscule')
                .regex(/[0-9]/, 'Doit contenir un chiffre'),
        })
            .parse(req.body);
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
        });
        if (!user)
            throw new errors_1.AppError('Utilisateur introuvable', 404);
        const valid = await (0, password_1.comparePassword)(data.currentPassword, user.password);
        if (!valid)
            throw new errors_1.AppError('Mot de passe actuel incorrect', 401);
        const hashed = await (0, password_1.hashPassword)(data.newPassword);
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { password: hashed },
        });
        // ✅ Révocation de toutes les sessions avec SCAN (non-bloquant)
        // redis.keys() est à éviter en prod car il bloque Redis sur de gros volumes
        let cursor = '0';
        do {
            const result = await redis_1.redis.scan(cursor, {
                MATCH: 'session:*',
                COUNT: 100,
            });
            cursor = result.cursor;
            if (result.keys.length > 0) {
                const userSessions = await Promise.all(result.keys.map(async (k) => ({
                    key: k,
                    val: await redis_1.redis.get(k),
                })));
                const toDelete = userSessions
                    .filter((s) => s.val === user.id)
                    .map((s) => s.key);
                if (toDelete.length > 0)
                    await redis_1.redis.del(toDelete);
            }
        } while (cursor !== '0');
        res.json({
            success: true,
            message: 'Mot de passe modifié. Reconnectez-vous.',
        });
    }
    catch (err) {
        next(err);
    }
};
exports.changePassword = changePassword;
//# sourceMappingURL=auth.controller.js.map