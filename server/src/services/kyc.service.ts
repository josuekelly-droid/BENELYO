import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { encryptBuffer, decryptBuffer } from '../lib/crypto';
import { AppError } from '../utils/errors';

const KYC_DIR = '/data/kyc'; // Le volume monté sur Railway

// Assure que le dossier existe
fs.mkdir(KYC_DIR, { recursive: true }).catch(console.error);

export const saveKycDocument = async (
  userId: string,
  type: string,
  file: Express.Multer.File
) => {
  if (!file || !file.buffer) throw new AppError('Fichier manquant', 400);

  // Validation du type MIME (sécurité)
  const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
  if (!allowedMimes.includes(file.mimetype)) {
    throw new AppError('Format non supporté (JPEG, PNG, PDF uniquement)', 400);
  }

  // Chiffrement
  const encryptedData = encryptBuffer(file.buffer);

  // Chemin de stockage opaque (UUID, pas de nom original sur le disque)
  const storageFileName = `${crypto.randomUUID()}.enc`;
  const storagePath = path.join(KYC_DIR, storageFileName);

  // Écriture sur le disque
  await fs.writeFile(storagePath, encryptedData);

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
  const encrypted = await fs.readFile(doc.storagePath);

  // Déchiffrement à la volée
  const decrypted = decryptBuffer(encrypted);

  return { buffer: decrypted, mimeType: doc.mimeType, originalName: doc.originalName };
};