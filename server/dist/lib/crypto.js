"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decryptBuffer = exports.encryptBuffer = void 0;
const crypto_1 = __importDefault(require("crypto"));
const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.KYC_ENCRYPTION_KEY || '', 'hex');
if (KEY.length !== 32) {
    console.error('[CRYPTO] ⚠️ KYC_ENCRYPTION_KEY invalide. Elle doit être de 32 octets (64 hex).');
}
const encryptBuffer = (buffer) => {
    const iv = crypto_1.default.randomBytes(12); // 12 octets pour GCM
    const cipher = crypto_1.default.createCipheriv(ALGORITHM, KEY, iv);
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();
    // Format final : [IV (12)] + [AuthTag (16)] + [Données chiffrées (...)]
    return Buffer.concat([iv, authTag, encrypted]);
};
exports.encryptBuffer = encryptBuffer;
const decryptBuffer = (encryptedBuffer) => {
    const iv = encryptedBuffer.subarray(0, 12);
    const authTag = encryptedBuffer.subarray(12, 28);
    const encrypted = encryptedBuffer.subarray(28);
    const decipher = crypto_1.default.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
};
exports.decryptBuffer = decryptBuffer;
//# sourceMappingURL=crypto.js.map