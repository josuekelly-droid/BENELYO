"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRedis = exports.redis = void 0;
const redis_1 = require("redis");
const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
    console.warn('[REDIS] ⚠️ REDIS_URL is not set. Redis will try localhost:6379.');
}
exports.redis = redisUrl
    ? (0, redis_1.createClient)({ url: redisUrl })
    : (0, redis_1.createClient)({
        socket: {
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: Number(process.env.REDIS_PORT) || 6379,
            reconnectStrategy: (retries) => {
                if (retries > 3)
                    return new Error('Redis unreachable');
                return 500;
            },
        },
    });
exports.redis.on('error', (err) => console.error('[REDIS ERROR]', err.message));
exports.redis.on('ready', () => console.log('[REDIS] Ready ✅'));
const connectRedis = async () => {
    try {
        if (!exports.redis.isOpen)
            await exports.redis.connect();
    }
    catch (err) {
        console.error('[REDIS] ❌ Impossible de se connecter :', err.message);
        console.error('[REDIS] → Vérifie REDIS_URL dans .env');
    }
};
exports.connectRedis = connectRedis;
//# sourceMappingURL=redis.js.map