"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rejectKyc = exports.approveKyc = exports.listPendingKyc = exports.submitKyc = exports.getKycStatus = void 0;
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errors_1 = require("../utils/errors");
// Schéma de validation du formulaire KYC
const kycProfileSchema = zod_1.z.object({
    dateOfBirth: zod_1.z.string().refine((v) => !isNaN(Date.parse(v)), 'Date invalide'),
    address: zod_1.z.string().min(5, 'Adresse trop courte').max(200),
    city: zod_1.z.string().min(2, 'Ville requise').max(100),
    postalCode: zod_1.z.string().regex(/^[0-9]{5}$/, 'Code postal invalide (5 chiffres)'),
    country: zod_1.z.string().length(2).default('FR'),
});
// ✅ Validation des paramètres d'URL (Zero Trust)
const userIdParamSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid('Identifiant utilisateur invalide'),
});
// ===== STATUT KYC (user) =====
const getKycStatus = async (req, res, next) => {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
            select: {
                kycStatus: true,
                kycSubmittedAt: true,
                dateOfBirth: true,
                address: true,
                city: true,
                postalCode: true,
                country: true,
                kycDocuments: {
                    select: {
                        id: true,
                        type: true,
                        status: true,
                        rejectionReason: true,
                        createdAt: true,
                    },
                },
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
exports.getKycStatus = getKycStatus;
// ===== SOUMETTRE LE KYC (user) =====
const submitKyc = async (req, res, next) => {
    try {
        const data = kycProfileSchema.parse(req.body);
        const userId = req.user.userId;
        // Vérifie que tous les documents requis sont bien présents
        const docs = await prisma_1.prisma.kycDocument.findMany({
            where: { userId },
        });
        const requiredTypes = ['ID_FRONT', 'ID_BACK', 'SELFIE'];
        const presentTypes = docs.map((d) => d.type);
        const missing = requiredTypes.filter((t) => !presentTypes.includes(t));
        if (missing.length > 0) {
            throw new errors_1.AppError(`Documents manquants : ${missing.join(', ')}`, 400);
        }
        // Met à jour le profil + passe le statut en PENDING
        const user = await prisma_1.prisma.user.update({
            where: { id: userId },
            data: {
                dateOfBirth: new Date(data.dateOfBirth),
                address: data.address,
                city: data.city,
                postalCode: data.postalCode,
                country: data.country,
                kycStatus: 'PENDING',
                kycSubmittedAt: new Date(),
            },
            select: {
                id: true,
                kycStatus: true,
                kycSubmittedAt: true,
            },
        });
        // Repasse les documents en PENDING aussi
        await prisma_1.prisma.kycDocument.updateMany({
            where: { userId },
            data: { status: 'PENDING' },
        });
        console.log(`[KYC] Soumission soumise par ${userId}`);
        res.json({ success: true, data: user });
    }
    catch (err) {
        next(err);
    }
};
exports.submitKyc = submitKyc;
// ===== ADMIN : LISTER LES KYC EN ATTENTE =====
const listPendingKyc = async (_req, res, next) => {
    try {
        const users = await prisma_1.prisma.user.findMany({
            where: { kycStatus: 'PENDING' },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                dateOfBirth: true,
                address: true,
                city: true,
                postalCode: true,
                country: true,
                kycSubmittedAt: true,
                kycDocuments: {
                    select: {
                        id: true,
                        type: true,
                        status: true,
                        mimeType: true,
                        createdAt: true,
                    },
                },
            },
            orderBy: { kycSubmittedAt: 'asc' },
        });
        res.json({ success: true, data: users });
    }
    catch (err) {
        next(err);
    }
};
exports.listPendingKyc = listPendingKyc;
// ===== ADMIN : APPROUVER =====
const approveKyc = async (req, res, next) => {
    try {
        // ✅ Validation du param d'URL (string au lieu de string | string[])
        const { userId } = userIdParamSchema.parse(req.params);
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new errors_1.AppError('Utilisateur introuvable', 404);
        if (user.kycStatus !== 'PENDING') {
            throw new errors_1.AppError(`Statut actuel: ${user.kycStatus}, attendu: PENDING`, 400);
        }
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { kycStatus: 'APPROVED' },
        });
        await prisma_1.prisma.kycDocument.updateMany({
            where: { userId },
            data: {
                status: 'APPROVED',
                reviewedAt: new Date(),
                reviewedBy: req.user.userId,
            },
        });
        console.log(`[KYC ADMIN] Approuvé: ${userId} par ${req.user.userId}`);
        res.json({ success: true, message: 'KYC approuvé' });
    }
    catch (err) {
        next(err);
    }
};
exports.approveKyc = approveKyc;
// ===== ADMIN : REJETER =====
const rejectKyc = async (req, res, next) => {
    try {
        // ✅ Validation du param d'URL
        const { userId } = userIdParamSchema.parse(req.params);
        const { reason } = zod_1.z
            .object({ reason: zod_1.z.string().min(5, 'Motif requis').max(500) })
            .parse(req.body);
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new errors_1.AppError('Utilisateur introuvable', 404);
        if (user.kycStatus !== 'PENDING') {
            throw new errors_1.AppError(`Statut actuel: ${user.kycStatus}, attendu: PENDING`, 400);
        }
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { kycStatus: 'REJECTED' },
        });
        await prisma_1.prisma.kycDocument.updateMany({
            where: { userId },
            data: {
                status: 'REJECTED',
                rejectionReason: reason,
                reviewedAt: new Date(),
                reviewedBy: req.user.userId,
            },
        });
        console.log(`[KYC ADMIN] Rejeté: ${userId} — ${reason}`);
        res.json({ success: true, message: 'KYC rejeté' });
    }
    catch (err) {
        next(err);
    }
};
exports.rejectKyc = rejectKyc;
//# sourceMappingURL=kyc.controller.js.map