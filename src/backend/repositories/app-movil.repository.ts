// src/backend/repositories/app-movil.repository.ts
// Consultas Prisma reales para Versiones APK, Dispositivos Android y Métricas

import { prisma } from '@/backend/db/prisma';
import type {
  AppMovilMetrics,
  AppMovilVersionFilters,
  DispositivoMovilFilters,
} from '@/types/app-movil.types';
import type { UpdateAppMovilVersionInput } from '@/backend/validators/app-movil.validator';

export const appMovilRepository = {
  async findAllVersiones(filters: AppMovilVersionFilters) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 10));
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};
    if (typeof filters.activa === 'boolean') {
      where.activa = filters.activa;
    }
    if (filters.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { version_nombre: { contains: q } },
        { archivo_nombre: { contains: q } },
        { notas: { contains: q } },
      ];
    }

    const [rows, totalRecords] = await prisma.$transaction([
      prisma.appMovilVersion.findMany({
        where,
        include: {
          subidor: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { version_codigo: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.appMovilVersion.count({ where }),
    ]);

    return {
      versiones: rows,
      pagination: {
        page,
        pageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize) || 1,
      },
    };
  },

  async findVersionById(id: number) {
    return prisma.appMovilVersion.findUnique({
      where: { id },
      include: {
        subidor: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async findVersionByCodigo(versionCodigo: number) {
    return prisma.appMovilVersion.findUnique({
      where: { version_codigo: versionCodigo },
    });
  },

  async findLatestActiveVersion() {
    return prisma.appMovilVersion.findFirst({
      where: { activa: true },
      orderBy: { version_codigo: 'desc' },
    });
  },

  async createVersion(data: {
    version_nombre: string;
    version_codigo: number;
    archivo_ruta: string;
    archivo_nombre: string;
    tamano_bytes: number;
    sha256: string;
    notas: string | null;
    obligatoria: boolean;
    activa: boolean;
    subido_por: number;
  }) {
    return prisma.appMovilVersion.create({
      data,
      include: {
        subidor: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async updateVersion(id: number, data: UpdateAppMovilVersionInput) {
    return prisma.appMovilVersion.update({
      where: { id },
      data,
      include: {
        subidor: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async deleteVersion(id: number) {
    return prisma.appMovilVersion.delete({ where: { id } });
  },

  async incrementDownloads(id: number) {
    return prisma.appMovilVersion.update({
      where: { id },
      data: { descargas: { increment: 1 } },
    });
  },

  async findAllDispositivos(filters: DispositivoMovilFilters) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 10));
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};
    if (typeof filters.revocado === 'boolean') {
      where.revocado = filters.revocado;
    }
    if (filters.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { marca_modelo: { contains: q } },
        { nombre_equipo: { contains: q } },
        { device_id: { contains: q } },
        { app_version: { contains: q } },
        { usuario: { name: { contains: q } } },
        { usuario: { email: { contains: q } } },
      ];
    }

    const now = new Date();
    const [rows, totalRecords] = await prisma.$transaction([
      prisma.dispositivoMovil.findMany({
        where,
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
          _count: {
            select: {
              sesiones: {
                where: {
                  revocada_en: null,
                  expira_en: { gt: now },
                },
              },
            },
          },
        },
        orderBy: { ultimo_acceso: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.dispositivoMovil.count({ where }),
    ]);

    const dispositivos = rows.map((d) => ({
      id: d.id,
      user_id: d.user_id,
      device_id: d.device_id,
      nombre_equipo: d.nombre_equipo,
      marca_modelo: d.marca_modelo,
      android_version: d.android_version,
      app_version: d.app_version,
      ip_ultimo: d.ip_ultimo,
      ultimo_acceso: d.ultimo_acceso.toISOString(),
      revocado: d.revocado,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
      usuario: d.usuario,
      sesionesActivas: d._count.sesiones,
    }));

    return {
      dispositivos,
      pagination: {
        page,
        pageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize) || 1,
      },
    };
  },

  async getMetrics(): Promise<AppMovilMetrics> {
    const now = new Date();
    const [versiones, dispositivos, sesionesVigentesCount] = await Promise.all([
      prisma.appMovilVersion.findMany({
        orderBy: { version_codigo: 'desc' },
      }),
      prisma.dispositivoMovil.findMany({
        include: {
          usuario: {
            select: {
              role: { select: { name: true } },
            },
          },
        },
      }),
      prisma.sesionMovil.count({
        where: {
          revocada_en: null,
          expira_en: { gt: now },
          dispositivo: { revocado: false },
        },
      }),
    ]);

    const latestActive = versiones.find((v) => v.activa) ?? null;
    const totalDescargas = versiones.reduce((acc, v) => acc + v.descargas, 0);
    const dispositivosActivos = dispositivos.filter((d) => !d.revocado).length;
    const dispositivosRevocados = dispositivos.filter((d) => d.revocado).length;

    const versionMap = new Map<string, number>();
    const rolMap = new Map<string, number>();

    for (const d of dispositivos) {
      if (!d.revocado) {
        const verKey = d.app_version?.trim() || 'Sin reportar';
        versionMap.set(verKey, (versionMap.get(verKey) ?? 0) + 1);

        const rolKey = d.usuario?.role?.name ?? 'Sin rol';
        rolMap.set(rolKey, (rolMap.get(rolKey) ?? 0) + 1);
      }
    }

    const porVersionInstalada = Array.from(versionMap.entries())
      .map(([version, cantidad]) => ({ version, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad);

    const sesionesPorRol = Array.from(rolMap.entries())
      .map(([rol, cantidad]) => ({ rol, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad);

    const descargasPorVersion = versiones.slice(0, 6).map((v) => ({
      version: `v${v.version_nombre}`,
      descargas: v.descargas,
      tamanoMb: Number((v.tamano_bytes / (1024 * 1024)).toFixed(2)),
    }));

    return {
      totalVersiones: versiones.length,
      versionActual: latestActive
        ? {
            version_nombre: latestActive.version_nombre,
            version_codigo: latestActive.version_codigo,
            descargas: latestActive.descargas,
            obligatoria: latestActive.obligatoria,
          }
        : null,
      totalDescargas,
      dispositivosActivos,
      dispositivosRevocados,
      sesionesVigentes: sesionesVigentesCount,
      porVersionInstalada,
      sesionesPorRol,
      descargasPorVersion,
    };
  },
};
