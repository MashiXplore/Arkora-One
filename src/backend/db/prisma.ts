// src/backend/db/prisma.ts
// Instancia única del cliente Prisma (singleton pattern)
// Skill: typescript-pro, nextjs-app-router-patterns

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Auto-refresh singleton si la instancia en memoria no contiene los modelos recientes
if (
  globalForPrisma.prisma &&
  (!(globalForPrisma.prisma as unknown as { puntoDistribucion?: unknown }).puntoDistribucion ||
    !(globalForPrisma.prisma as unknown as { visitaAgencia?: unknown }).visitaAgencia ||
    !(globalForPrisma.prisma as unknown as { appMovilVersion?: unknown }).appMovilVersion)
) {
  try {
    globalForPrisma.prisma.$disconnect();
  } catch {
    // ignore
  }
  globalForPrisma.prisma = undefined;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
