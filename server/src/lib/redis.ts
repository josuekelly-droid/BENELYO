import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  console.warn('[REDIS] ⚠️ REDIS_URL is not set. Redis will try localhost:6379.');
}

export const redis = redisUrl
  ? createClient({ url: redisUrl })
  : createClient({
      socket: {
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: Number(process.env.REDIS_PORT) || 6379,
        reconnectStrategy: (retries) => {
          if (retries > 3) return new Error('Redis unreachable');
          return 500;
        },
      },
    });

redis.on('error', (err) => console.error('[REDIS ERROR]', err.message));
redis.on('ready', () => console.log('[REDIS] Ready ✅'));

export const connectRedis = async () => {
  try {
    if (!redis.isOpen) await redis.connect();
  } catch (err: any) {
    console.error('[REDIS] ❌ Impossible de se connecter :', err.message);
    console.error('[REDIS] → Vérifie REDIS_URL dans .env');
  }
};