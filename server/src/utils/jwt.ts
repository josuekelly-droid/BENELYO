import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { redis } from '../lib/redis';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = '7d';

export interface JwtPayload {
  userId: string;
  role: string;
  jti: string; // JWT ID unique pour révocation
}

export const signToken = (userId: string, role: string): string => {
  const jti = crypto.randomUUID();
  return jwt.sign({ userId, role, jti }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyToken = (token: string): JwtPayload => {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
};

// Stocke le jti dans Redis pour permettre la révocation
export const storeSession = async (jti: string, userId: string) => {
  const ttl = 7 * 24 * 60 * 60; // 7 jours en secondes
  await redis.setEx(`session:${jti}`, ttl, userId);
};

export const isSessionValid = async (jti: string): Promise<boolean> => {
  const exists = await redis.exists(`session:${jti}`);
  return exists === 1;
};

export const revokeSession = async (jti: string) => {
  await redis.del(`session:${jti}`);
};