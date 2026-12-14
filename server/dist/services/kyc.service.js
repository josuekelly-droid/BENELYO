"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getKycDocumentFile = exports.saveKycDocument = void 0;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../lib/prisma");
const crypto_2 = require("../lib/crypto");
const errors_1 = require("../utils/errors");
const KYC_DIR = '/data/kyc'; // Volume monté sur Railway
// ✅ Init robuste : crée le dossier, corrige les permissions, teste l'écriture
(async () => {
    try {
        await promises_1.default.mkdir(KYC_DIR, { recursive: true });
        // Force les permissions (Railway monte les volumes en root)
        try {
            await promises_1.default.chmod(KYC_DIR, 0o777);
            console.log(`[KYC] chmod 777 appliqué sur ${KYC_DIR}`);
        }
        catch (chmodErr) {
            console.warn(`[KYC] chmod impossible :`, chmodErr.message);
        }
        // Test d'écriture réel
        const testFile = path_1.default.join(KYC_DIR, '.write-test');
        await promises_1.default.writeFile(testFile, 'test');
        await promises_1.default.unlink(testFile);
        console.log(`[KYC] ✅ Dossier ${KYC_DIR} prêt, écriture OK`);
    }
    catch (err) {
        console.error(`[KYC] ❌ Erreur init ${KYC_DIR}:`, err.message);
        console.error(`[KYC] → Le volume Railway est-il bien monté sur /data/kyc ?`);
    }
})();
const saveKycDocument = async (userId, type, file) => {
    // ✅ Logs détaillés pour diagnostiquer
    console.log(`[KYC UPLOAD] userId=${userId}, type=${type}`);
    console.log(`[KYC UPLOAD] file=`, file
        ? {
            name: file.originalname,
            size: file.size,
            mime: file.mimetype,
            bufferLength: file.buffer?.length,
        }
        : 'MISSING');
    if (!file || !file.buffer) {
        throw new errors_1.AppError('Fichier manquant', 400);
    }
    // Validation du type MIME (sécurité)
    const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedMimes.includes(file.mimetype)) {
        throw new errors_1.AppError(`Format ${file.mimetype} non supporté (JPEG, PNG, PDF uniquement)`, 400);
    }
    // Chiffrement
    const encryptedData = (0, crypto_2.encryptBuffer)(file.buffer);
    // Chemin de stockage opaque (UUID, pas de nom original sur le disque)
    const storageFileName = `${crypto_1.default.randomUUID()}.enc`;
    const storagePath = path_1.default.join(KYC_DIR, storageFileName);
    // ✅ Écriture avec gestion d'erreur explicite
    try {
        await promises_1.default.writeFile(storagePath, encryptedData);
        console.log(`[KYC UPLOAD] ✅ Écrit: ${storagePath} (${encryptedData.length} bytes)`);
    }
    catch (err) {
        console.error(`[KYC UPLOAD] ❌ Échec écriture ${storagePath}:`, err.message);
        throw new errors_1.AppError(`Erreur stockage: ${err.message}`, 500);
    }
    // Enregistrement en BDD (sans le contenu binaire)
    return prisma_1.prisma.kycDocument.create({
        data: {
            userId,
            type,
            storagePath,
            originalName: file.originalname,
            mimeType: file.mimetype,
            sizeBytes: file.size,
            status: 'PENDING',
        },
    });
};
exports.saveKycDocument = saveKycDocument;
const getKycDocumentFile = async (documentId) => {
    const doc = await prisma_1.prisma.kycDocument.findUnique({
        where: { id: documentId },
    });
    if (!doc)
        throw new errors_1.AppError('Document introuvable', 404);
    // Lecture du fichier chiffré
    try {
        const encrypted = await promises_1.default.readFile(doc.storagePath);
        // Déchiffrement à la volée
        const decrypted = (0, crypto_2.decryptBuffer)(encrypted);
        return {
            buffer: decrypted,
            mimeType: doc.mimeType,
            originalName: doc.originalName,
        };
    }
    catch (err) {
        console.error(`[KYC READ] ❌ Impossible de lire ${doc.storagePath}:`, err.message);
        throw new errors_1.AppError('Document corrompu ou introuvable sur le disque', 500);
    }
};
exports.getKycDocumentFile = getKycDocumentFile;
//# sourceMappingURL=kyc.service.js.map