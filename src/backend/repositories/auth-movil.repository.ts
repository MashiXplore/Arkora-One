// src/backend/repositories/auth-movil.repository.ts
// Repositorio Prisma para Dispositivos Android y Sesiones Refresh Móviles

import { prisma } from '@/backend/db/prisma';
import type { MobileDevicePayload } from '@/types/app-movil.types';

export const authMovilRepository = {
  async findDispositivo(userId: number, deviceId: string) {
    return prisma.dispositivoMovil.findUnique({
      where: {
        user_id_device_id: {
          user_id: userId,
          device_id: deviceId,
        },
      },
    });
  },

  async upsertDispositivoLogin(
    userId: number,
    dispositivo: MobileDevicePayload,
    ipUltimo: string | null
  ) {
    return prisma.dispositivoMovil.upsert({
      where: {
        user_id_device_id: {
          user_id: userId,
          device_id: dispositivo.device_id,
        },
      },
      update: {
        nombre_equipo: dispositivo.nombre_equipo ?? undefined,
        marca_modelo: dispositivo.marca_modelo ?? undefined,
        android_version: dispositivo.android_version ?? undefined,
        app_version: dispositivo.app_version ?? undefined,
        ip_ultimo: ipUltimo,
        ultimo_acceso: new Date(),
      },
      create: {
        user_id: userId,
        device_id: dispositivo.device_id,
        nombre_equipo: dispositivo.nombre_equipo ?? null,
        marca_modelo: dispositivo.marca_modelo ?? null,
        android_version: dispositivo.android_version ?? null,
        app_version: dispositivo.app_version ?? null,
        ip_ultimo: ipUltimo,
        ultimo_acceso: new Date(),
        revocado: false,
      },
    });
  },

  async createSesion(dispositivoId: number, refreshHash: string, expiraEn: Date) {
    return prisma.sesionMovil.create({
      data: {
        dispositivo_id: dispositivoId,
        refresh_hash: refreshHash,
        expira_en: expiraEn,
      },
    });
  },

  async findSesionByRefreshHash(refreshHash: string) {
    return prisma.sesionMovil.findUnique({
      where: { refresh_hash: refreshHash },
      include: {
        dispositivo: {
          include: {
            usuario: {
              include: {
                role: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });
  },

  async rotateSesion(params: {
    oldSesionId: number;
    dispositivoId: number;
    newRefreshHash: string;
    newExpiraEn: Date;
    appVersion?: string | null;
    ipUltimo?: string | null;
  }) {
    const now = new Date();
    return prisma.$transaction([
      prisma.sesionMovil.update({
        where: { id: params.oldSesionId },
        data: { revocada_en: now },
      }),
      prisma.sesionMovil.create({
        data: {
          dispositivo_id: params.dispositivoId,
          refresh_hash: params.newRefreshHash,
          expira_en: params.newExpiraEn,
        },
      }),
      prisma.dispositivoMovil.update({
        where: { id: params.dispositivoId },
        data: {
          ultimo_acceso: now,
          ...(params.appVersion ? { app_version: params.appVersion } : {}),
          ...(params.ipUltimo ? { ip_ultimo: params.ipUltimo } : {}),
        },
      }),
    ]);
  },

  async revokeByRefreshHash(refreshHash: string) {
    return prisma.sesionMovil.updateMany({
      where: { refresh_hash: refreshHash, revocada_en: null },
      data: { revocada_en: new Date() },
    });
  },

  async revokeAllForUser(userId: number) {
    const dispositivos = await prisma.dispositivoMovil.findMany({
      where: { user_id: userId },
      select: { id: true },
    });
    const ids = dispositivos.map((d) => d.id);
    if (ids.length === 0) return { count: 0 };

    return prisma.sesionMovil.updateMany({
      where: { dispositivo_id: { in: ids }, revocada_en: null },
      data: { revocada_en: new Date() },
    });
  },

  async setDispositivoRevocado(dispositivoId: number, revocado: boolean) {
    const now = new Date();
    const updated = await prisma.dispositivoMovil.update({
      where: { id: dispositivoId },
      data: { revocado },
      include: {
        usuario: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (revocado) {
      await prisma.sesionMovil.updateMany({
        where: { dispositivo_id: dispositivoId, revocada_en: null },
        data: { revocada_en: now },
      });
    }

    return updated;
  },
};
