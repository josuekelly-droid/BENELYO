import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// ✅ Log de connexion — vérifie Neon au démarrage
prisma
  .$connect()
  .then(() => console.log('[PRISMA] Connected ✅'))
  .catch((err) => console.error('[PRISMA] Connection error:', err.message));