"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const auth_middleware_1 = require("../middlewares/auth.middleware");
const kyc_service_1 = require("../services/kyc.service");
const kyc_controller_1 = require("../controllers/kyc.controller");
const errors_1 = require("../utils/errors");
const router = (0, express_1.Router)();
// ✅ Configuration Multer : 10 Mo max, stockage en mémoire pour chiffrement
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
});
// ✅ Middleware pour intercepter les erreurs Multer proprement
const uploadSingle = (req, res, next) => {
    upload.single('document')(req, res, (err) => {
        if (err instanceof multer_1.default.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({
                    success: false,
                    message: 'Fichier trop volumineux (maximum 10 Mo)',
                });
            }
            return res.status(400).json({
                success: false,
                message: `Erreur upload : ${err.message}`,
            });
        }
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message || 'Erreur lors de l’upload',
            });
        }
        next();
    });
};
// ===== ROUTES UTILISATEUR =====
router.use(auth_middleware_1.requireAuth);
// Statut KYC
router.get('/status', kyc_controller_1.getKycStatus);
// Upload d'un document
router.post('/upload', uploadSingle, async (req, res, next) => {
    try {
        const { type } = req.body;
        if (!type)
            throw new errors_1.AppError('Type de document requis', 400);
        const validTypes = ['ID_FRONT', 'ID_BACK', 'SELFIE', 'PROOF_ADDRESS'];
        if (!validTypes.includes(type)) {
            throw new errors_1.AppError('Type de document invalide', 400);
        }
        const doc = await (0, kyc_service_1.saveKycDocument)(req.user.userId, type, req.file);
        res.status(201).json({ success: true, data: doc });
    }
    catch (err) {
        next(err);
    }
});
// Soumission finale du dossier
router.post('/submit', kyc_controller_1.submitKyc);
// ===== ROUTES ADMIN =====
router.get('/admin/pending', (0, auth_middleware_1.requireRole)('ADMIN', 'SUPER_ADMIN'), kyc_controller_1.listPendingKyc);
router.get('/admin/:documentId/file', (0, auth_middleware_1.requireRole)('ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
    try {
        const file = await (0, kyc_service_1.getKycDocumentFile)(req.params.documentId);
        res.setHeader('Content-Type', file.mimeType);
        res.setHeader('Content-Disposition', `inline; filename="${file.originalName}"`);
        res.send(file.buffer);
    }
    catch (err) {
        next(err);
    }
});
router.post('/admin/:userId/approve', (0, auth_middleware_1.requireRole)('ADMIN', 'SUPER_ADMIN'), kyc_controller_1.approveKyc);
router.post('/admin/:userId/reject', (0, auth_middleware_1.requireRole)('ADMIN', 'SUPER_ADMIN'), kyc_controller_1.rejectKyc);
exports.default = router;
//# sourceMappingURL=kyc.routes.js.map