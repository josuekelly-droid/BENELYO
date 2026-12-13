import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { redis } from '../lib/redis';

const JWT_SECRET = process.env.JWT_SECRET!;

export interface JwtPayload {
  userId: string;
  role: string;
  jti: string;
}

export const signToken = (
  userId: string,
  role: string,
  rememberMe = false
): string => {
  const jti = crypto.randomUUID();
  const expiresIn = rememberMe ? '30d' : '7d';
  return jwt.sign({ userId, role, jti }, JWT_SECRET, { expiresIn });
};

export const verifyToken = (token: string): JwtPayload => {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
};

export const storeSession = async (
  jti: string,
  userId: string,
  rememberMe = false
) => {
  const ttl = rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
  await redis.setEx(`session:${jti}`, ttl, userId);
};

export const isSessionValid = async (jti: string): Promise<boolean> => {
  const exists = await redis.exists(`session:${jti}`);
  return exists === 1;
};

export const revokeSession = async (jti: string) => {
  await redis.del(`session:${jti}`);
};