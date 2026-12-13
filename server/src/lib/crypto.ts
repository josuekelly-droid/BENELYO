import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.KYC_ENCRYPTION_KEY || '', 'hex');

if (KEY.length !== 32) {
  console.error(
    '[CRYPTO] ⚠️ KYC_ENCRYPTION_KEY invalide. Elle doit être de 32 octets (64 hex).'
  );
}

export const encryptBuffer = (buffer: Buffer): Buffer => {
  const iv = crypto.randomBytes(12); // 12 octets pour GCM
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Format final : [IV (12)] + [AuthTag (16)] + [Données chiffrées (...)]
  return Buffer.concat([iv, authTag, encrypted]);
};

export const decryptBuffer = (encryptedBuffer: Buffer): Buffer => {
  const iv = encryptedBuffer.subarray(0, 12);
  const authTag = encryptedBuffer.subarray(12, 28);
  const encrypted = encryptedBuffer.subarray(28);

  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
};