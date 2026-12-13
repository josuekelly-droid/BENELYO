"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.revokeSession = exports.isSessionValid = exports.storeSession = exports.verifyToken = exports.signToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const redis_1 = require("../lib/redis");
const JWT_SECRET = process.env.JWT_SECRET;
const signToken = (userId, role, rememberMe = false) => {
    const jti = crypto_1.default.randomUUID();
    const expiresIn = rememberMe ? '30d' : '7d';
    return jsonwebtoken_1.default.sign({ userId, role, jti }, JWT_SECRET, { expiresIn });
};
exports.signToken = signToken;
const verifyToken = (token) => {
    return jsonwebtoken_1.default.verify(token, JWT_SECRET);
};
exports.verifyToken = verifyToken;
const storeSession = async (jti, userId, rememberMe = false) => {
    const ttl = rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
    await redis_1.redis.setEx(`session:${jti}`, ttl, userId);
};
exports.storeSession = storeSession;
const isSessionValid = async (jti) => {
    const exists = await redis_1.redis.exists(`session:${jti}`);
    return exists === 1;
};
exports.isSessionValid = isSessionValid;
const revokeSession = async (jti) => {
    await redis_1.redis.del(`session:${jti}`);
};
exports.revokeSession = revokeSession;
//# sourceMappingURL=jwt.js.map