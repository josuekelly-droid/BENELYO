"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const globalForPrisma = global;
exports.prisma = globalForPrisma.prisma ||
    new client_1.PrismaClient({
        log: ['error', 'warn'],
    });
if (process.env.NODE_ENV !== 'production')
    globalForPrisma.prisma = exports.prisma;
// ✅ Log de connexion — vérifie Neon au démarrage
exports.prisma
    .$connect()
    .then(() => console.log('[PRISMA] Connected ✅'))
    .catch((err) => console.error('[PRISMA] Connection error:', err.message));
//# sourceMappingURL=prisma.js.map