import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { encryptBuffer, decryptBuffer } from '../lib/crypto';
import { AppError } from '../utils/errors';

const KYC_DIR = '/data/kyc'; // Volume monté sur Railway

// ✅ Init robuste : crée le dossier, corrige les permissions, teste l'écriture
(async () => {
  try {
    await fs.mkdir(KYC_DIR, { recursive: true });

    // Force les permissions (Railway monte les volumes en root)
    try {
      await fs.chmod(KYC_DIR, 0o777);
      console.log(`[KYC] chmod 777 appliqué sur ${KYC_DIR}`);
    } catch (chmodErr: any) {
      console.warn(`[KYC] chmod impossible :`, chmodErr.message);
    }

    // Test d'écriture réel
    const testFile = path.join(KYC_DIR, '.write-test');
    await fs.writeFile(testFile, 'test');
    await fs.unlink(testFile);

    console.log(`[KYC] ✅ Dossier ${KYC_DIR} prêt, écriture OK`);
  } catch (err: any) {
    console.error(`[KYC] ❌ Erreur init ${KYC_DIR}:`, err.message);
    console.error(`[KYC] → Le volume Railway est-il bien monté sur /data/kyc ?`);
  }
})();

export const saveKycDocument = async (
  userId: string,
  type: string,
  file: Express.Multer.File
) => {
  // ✅ Logs détaillés pour diagnostiquer
  console.log(`[KYC UPLOAD] userId=${userId}, type=${type}`);
  console.log(
    `[KYC UPLOAD] file=`,
    file
      ? {
          name: file.originalname,
          size: file.size,
          mime: file.mimetype,
          bufferLength: file.buffer?.length,
        }
      : 'MISSING'
  );

  if (!file || !file.buffer) {
    throw new AppError('Fichier manquant', 400);
  }

  // Validation du type MIME (sécurité)
  const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
  if (!allowedMimes.includes(file.mimetype)) {
    throw new AppError(
      `Format ${file.mimetype} non supporté (JPEG, PNG, PDF uniquement)`,
      400
    );
  }

  // Chiffrement
  const encryptedData = encryptBuffer(file.buffer);

  // Chemin de stockage opaque (UUID, pas de nom original sur le disque)
  const storageFileName = `${crypto.randomUUID()}.enc`;
  const storagePath = path.join(KYC_DIR, storageFileName);

  // ✅ Écriture avec gestion d'erreur explicite
  try {
    await fs.writeFile(storagePath, encryptedData);
    console.log(
      `[KYC UPLOAD] ✅ Écrit: ${storagePath} (${encryptedData.length} bytes)`
    );
  } catch (err: any) {
    console.error(`[KYC UPLOAD] ❌ Échec écriture ${storagePath}:`, err.message);
    throw new AppError(`Erreur stockage: ${err.message}`, 500);
  }

  // Enregistrement en BDD (sans le contenu binaire)
  return prisma.kycDocument.create({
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

export const getKycDocumentFile = async (documentId: string) => {
  const doc = await prisma.kycDocument.findUnique({
    where: { id: documentId },
  });
  if (!doc) throw new AppError('Document introuvable', 404);

  // Lecture du fichier chiffré
  try {
    const encrypted = await fs.readFile(doc.storagePath);
    // Déchiffrement à la volée
    const decrypted = decryptBuffer(encrypted);
    return {
      buffer: decrypted,
      mimeType: doc.mimeType,
      originalName: doc.originalName,
    };
  } catch (err: any) {
    console.error(
      `[KYC READ] ❌ Impossible de lire ${doc.storagePath}:`,
      err.message
    );
    throw new AppError('Document corrompu ou introuvable sur le disque', 500);
  }
};