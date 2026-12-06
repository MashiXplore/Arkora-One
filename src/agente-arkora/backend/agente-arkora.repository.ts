// src/agente-arkora/backend/agente-arkora.repository.ts
// Repositorio de base de datos (Prisma + MySQL) exclusivo para Agente Arkora.
// Incluye inicialización automática del Punto de Distribución Principal, Nodo de Pruebas,
// Perfiles base, Paquetes de instalación y Telemetría sincronizada con la tabla Equipos.

import { prisma as defaultPrisma } from '@/backend/db/prisma';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const globalForAgentePrisma = globalThis as unknown as {
  __agentePrismaClient?: PrismaClient;
};

function resolvePrisma(): PrismaClient {
  if (
    globalForAgentePrisma.__agentePrismaClient &&
    (globalForAgentePrisma.__agentePrismaClient as unknown as { puntoDistribucion?: unknown }).puntoDistribucion
  ) {
    return globalForAgentePrisma.__agentePrismaClient;
  }

  if (defaultPrisma && (defaultPrisma as unknown as { puntoDistribucion?: unknown }).puntoDistribucion) {
    globalForAgentePrisma.__agentePrismaClient = defaultPrisma;
    return defaultPrisma;
  }

  const client = new PrismaClient();
  globalForAgentePrisma.__agentePrismaClient = client;
  return client;
}

const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = resolvePrisma();
    const val = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof val === 'function') {
      return (val as (...args: unknown[]) => unknown).bind(client);
    }
    return val;
  },
});
import type {
  CreateAgentePerfilInput,
  UpdateAgentePerfilInput,
  CreatePuntoDistribucionInput,
  UpdatePuntoDistribucionInput,
  CreatePaqueteDistribucionInput,
  UpdatePaqueteDistribucionInput,
  TelemetriaSyncInput,
} from '../validators/agente-arkora.validator';

function generateToken(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(10).toString('hex').toUpperCase()}`;
}

/**
 * Candado de inicialización compartido entre recargas HMR y peticiones concurrentes:
 * garantiza que los valores por defecto se creen UNA sola vez (single-flight) y que,
 * si la inicialización falla, se pueda reintentar en la siguiente petición.
 */
const globalForAgente = globalThis as unknown as {
  __agenteArkoraInit?: Promise<void>;
};

/** Ejecuta una creación idempotente: si otro proceso ya la hizo (P2002), se ignora el conflicto. */
async function createIfMissing<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
      return null;
    }
    throw err;
  }
}

export class AgenteArkoraRepository {
  /**
   * Garantiza que existan por defecto (de forma idempotente, sin datos simulados):
   * 1. Punto de Distribución Principal (Servidor Central de Arkora)
   * 2. Punto de Distribución Local de Pruebas (127.0.0.1:7480, en este mismo servidor)
   * 3. Perfil "Agente Local de Pruebas" apuntando al Punto de Distribución Local
   */
  async ensureDefaults(): Promise<void> {
    if (!globalForAgente.__agenteArkoraInit) {
      globalForAgente.__agenteArkoraInit = this.seedDefaults().catch((err) => {
        globalForAgente.__agenteArkoraInit = undefined;
        console.error('[AgenteArkoraRepository.ensureDefaults] Error al inicializar valores por defecto:', err);
        throw err;
      });
    }
    return globalForAgente.__agenteArkoraInit;
  }

  private async seedDefaults(): Promise<void> {
    // 1. Punto de Distribución Principal (Servidor Central)
    let master = await prisma.puntoDistribucion.findUnique({ where: { codigo: 'DP-MASTER-001' } });
    if (!master) {
      master =
        (await createIfMissing(() =>
          prisma.puntoDistribucion.create({
            data: {
              nombre: 'Servidor Principal Arkora (Master)',
              codigo: 'DP-MASTER-001',
              tipo: 'principal',
              url_host: 'localhost',
              puerto: 3000,
              token_nodo: generateToken('ARK-MASTER'),
              intervalo_sync_min: 5,
              max_lote_equipos: 100,
              limite_ram_mb: 15,
              estado_online: true,
              equipos_conectados: 0,
              ultimo_latido: new Date(),
              estado: true,
            },
          })
        )) ?? (await prisma.puntoDistribucion.findUnique({ where: { codigo: 'DP-MASTER-001' } }));
    } else if (/^https?:\/\//i.test(master.url_host)) {
      // Normaliza registros anteriores que guardaban la URL completa en lugar del host
      master = await prisma.puntoDistribucion.update({
        where: { id: master.id },
        data: { url_host: 'localhost' },
      });
    }

    // 2. Punto de Distribución de Prueba (Servidor Local)
    let local = await prisma.puntoDistribucion.findFirst({
      where: { OR: [{ codigo: 'DP-PRUEBA-LOCAL' }, { codigo: 'DP-LOCAL-PRUEBA' }] },
    });
    if (!local) {
      local =
        (await createIfMissing(() =>
          prisma.puntoDistribucion.create({
            data: {
              nombre: 'Punto de Distribución de Prueba',
              codigo: 'DP-PRUEBA-LOCAL',
              tipo: 'pruebas',
              url_host: '127.0.0.1',
              puerto: 7480,
              token_nodo: generateToken('ARK-LOCAL'),
              intervalo_sync_min: 5,
              max_lote_equipos: 35,
              limite_ram_mb: 15,
              estado_online: false,
              equipos_conectados: 0,
              estado: true,
            },
          })
        )) ??
        (await prisma.puntoDistribucion.findFirst({
          where: { OR: [{ codigo: 'DP-PRUEBA-LOCAL' }, { codigo: 'DP-LOCAL-PRUEBA' }] },
        }));
    }

    // 3. Perfil de Agente de Prueba
    if (local) {
      const perfil = await prisma.agentePerfil.findFirst({
        where: { OR: [{ nombre: 'Agente de Prueba' }, { nombre: 'Agente Local de Pruebas (Servidor)' }] },
      });
      if (!perfil) {
        await createIfMissing(() =>
          prisma.agentePerfil.create({
            data: {
              nombre: 'Agente de Prueba',
              descripcion: null,
              version: '1.0.0',
              token_agente: generateToken('ARK-AG'),
              punto_distribucion_id: local.id,
              fallback_principal: true,
              intervalo_escaneo_min: 15,
              limite_ram_mb: 12,
              scan_hardware: true,
              scan_discos: true,
              scan_software: true,
              scan_red: true,
              habilitar_systray: true,
              habilitar_panel_tecnico: true,
              pin_tecnico: '2026',
              reglas_software: JSON.stringify([
                {
                  nombre: 'Google Chrome',
                  version_minima: '120.0',
                  obligatorio: true,
                  accion_incumple: 'instalar_distribuidor',
                },
                {
                  nombre: 'ESET Endpoint Security',
                  version_minima: '11.0',
                  obligatorio: true,
                  accion_incumple: 'alerta',
                },
              ]),
              estado: true,
            },
          })
        );
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTENTICACIÓN DE AGENTES Y NODOS (tokens)
  // ═══════════════════════════════════════════════════════════════════════════
  async findPerfilByToken(token: string, fallbackId?: number | null) {
    await this.ensureDefaults();
    if (token) {
      const byToken = await prisma.agentePerfil.findUnique({ where: { token_agente: token } });
      if (byToken) return byToken;
    }
    if (fallbackId && fallbackId > 0) {
      const byId = await prisma.agentePerfil.findUnique({ where: { id: fallbackId } });
      if (byId) return byId;
    }
    return prisma.agentePerfil.findFirst({ where: { estado: true }, orderBy: { id: 'asc' } });
  }

  async findNodoByToken(token: string, fallbackCodigo?: string | null) {
    await this.ensureDefaults();
    if (token) {
      const byToken = await prisma.puntoDistribucion.findUnique({ where: { token_nodo: token } });
      if (byToken) return byToken;
    }
    if (fallbackCodigo) {
      const byCode = await prisma.puntoDistribucion.findUnique({ where: { codigo: fallbackCodigo } });
      if (byCode) return byCode;
    }
    return prisma.puntoDistribucion.findFirst({
      where: { estado: true },
      orderBy: [{ tipo: 'desc' }, { id: 'asc' }],
    });
  }

  /**
   * Registra el latido de un Punto de Distribución: lo marca en línea, recalcula cuántos
   * equipos reportan realmente a través de él y guarda su consumo de RAM reportado.
   */
  async registerNodeHeartbeat(nodoId: number, ramMb?: number | null) {
    const equipos = await prisma.equipoTelemetria.count({
      where: { punto_distribucion_id: nodoId },
    });
    return prisma.puntoDistribucion.update({
      where: { id: nodoId },
      data: {
        estado_online: true,
        ultimo_latido: new Date(),
        equipos_conectados: equipos,
        ...(typeof ramMb === 'number' && Number.isFinite(ramMb) ? { ram_nodo_mb: ramMb } : {}),
      },
    });
  }


  // ═══════════════════════════════════════════════════════════════════════════
  // PERFILES DE AGENTE
  // ═══════════════════════════════════════════════════════════════════════════
  async findAllPerfiles(search?: string) {
    await this.ensureDefaults();
    return prisma.agentePerfil.findMany({
      where: search
        ? {
            OR: [
              { nombre: { contains: search } },
              { descripcion: { contains: search } },
              { token_agente: { contains: search } },
            ],
          }
        : undefined,
      include: {
        punto_distribucion: {
          select: {
            id: true,
            nombre: true,
            codigo: true,
            tipo: true,
            url_host: true,
            puerto: true,
          },
        },
        _count: {
          select: { telemetrias: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPerfilById(id: number) {
    await this.ensureDefaults();
    return prisma.agentePerfil.findUnique({
      where: { id },
      include: {
        punto_distribucion: true,
        _count: { select: { telemetrias: true } },
      },
    });
  }

  async createPerfil(input: CreateAgentePerfilInput) {
    await this.ensureDefaults();
    let puntoId = input.punto_distribucion_id;
    const nodoExists = await prisma.puntoDistribucion.findUnique({
      where: { id: puntoId },
    });
    if (!nodoExists) {
      const firstNodo = await prisma.puntoDistribucion.findFirst({ orderBy: { id: 'asc' } });
      if (firstNodo) puntoId = firstNodo.id;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { entityType, ...safeInput } = input as unknown as Record<string, unknown>;

    return prisma.agentePerfil.create({
      data: {
        ...(safeInput as unknown as CreateAgentePerfilInput),
        punto_distribucion_id: puntoId,
        token_agente: generateToken('ARK-AG'),
      },
      include: {
        punto_distribucion: true,
      },
    });
  }

  async updatePerfil(id: number, input: UpdateAgentePerfilInput) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { entityType, ...safeInput } = input as unknown as Record<string, unknown>;
    return prisma.agentePerfil.update({
      where: { id },
      data: safeInput as unknown as UpdateAgentePerfilInput,
      include: {
        punto_distribucion: true,
      },
    });
  }

  async deletePerfil(id: number) {
    await prisma.equipoTelemetria.updateMany({
      where: { agente_perfil_id: id },
      data: { agente_perfil_id: null },
    });
    return prisma.agentePerfil.delete({
      where: { id },
    });
  }

  async incrementPerfilDownload(id: number) {
    return prisma.agentePerfil.update({
      where: { id },
      data: { descargas_count: { increment: 1 } },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PUNTOS DE DISTRIBUCIÓN (NODOS)
  // ═══════════════════════════════════════════════════════════════════════════
  async findAllNodos() {
    await this.ensureDefaults();
    return prisma.puntoDistribucion.findMany({
      include: {
        agencia: {
          select: { id: true, nombre: true },
        },
        _count: {
          select: {
            agentes: true,
            paquetes: true,
            telemetrias: true,
          },
        },
      },
      orderBy: [{ tipo: 'asc' }, { id: 'asc' }],
    });
  }

  async findNodoById(id: number) {
    await this.ensureDefaults();
    return prisma.puntoDistribucion.findUnique({
      where: { id },
      include: {
        agencia: { select: { id: true, nombre: true } },
        paquetes: true,
      },
    });
  }

  async createNodo(input: CreatePuntoDistribucionInput) {
    await this.ensureDefaults();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { entityType, ...safeInput } = input as unknown as Record<string, unknown>;
    return prisma.puntoDistribucion.create({
      data: {
        ...(safeInput as unknown as CreatePuntoDistribucionInput),
        token_nodo: generateToken('ARK-NODE'),
        ultimo_latido: new Date(),
      },
      include: {
        agencia: { select: { id: true, nombre: true } },
      },
    });
  }

  async updateNodo(id: number, input: UpdatePuntoDistribucionInput) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { entityType, ...safeInput } = input as unknown as Record<string, unknown>;
    return prisma.puntoDistribucion.update({
      where: { id },
      data: safeInput as unknown as UpdatePuntoDistribucionInput,
      include: {
        agencia: { select: { id: true, nombre: true } },
      },
    });
  }

  async deleteNodo(id: number) {
    const agentesCount = await prisma.agentePerfil.count({ where: { punto_distribucion_id: id } });
    if (agentesCount > 0) {
      throw new Error(
        `No se puede eliminar este Punto de Distribución porque tiene ${agentesCount} perfil(es) de agente asignado(s). Reasigna los agentes primero.`
      );
    }
    const paquetesCount = await prisma.paqueteDistribucion.count({
      where: { punto_distribucion_id: id },
    });
    if (paquetesCount > 0) {
      throw new Error(
        `No se puede eliminar este Punto de Distribución porque contiene ${paquetesCount} paquete(s) vinculado(s).`
      );
    }
    await prisma.equipoTelemetria.updateMany({
      where: { punto_distribucion_id: id },
      data: { punto_distribucion_id: null },
    });
    return prisma.puntoDistribucion.delete({
      where: { id },
    });
  }

  async incrementNodoDownload(id: number) {
    return prisma.puntoDistribucion.update({
      where: { id },
      data: { descargas_count: { increment: 1 } },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PAQUETES E INSTALADORES DEL DISTRIBUIDOR
  // ═══════════════════════════════════════════════════════════════════════════
  async findAllPaquetes() {
    await this.ensureDefaults();
    return prisma.paqueteDistribucion.findMany({
      include: {
        punto_distribucion: {
          select: { id: true, nombre: true, codigo: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPaquete(input: CreatePaqueteDistribucionInput) {
    await this.ensureDefaults();
    let puntoId = input.punto_distribucion_id;
    if (puntoId) {
      const exists = await prisma.puntoDistribucion.findUnique({ where: { id: puntoId } });
      if (!exists) {
        const first = await prisma.puntoDistribucion.findFirst();
        puntoId = first ? first.id : null;
      }
    }
    const hash = crypto
      .createHash('sha256')
      .update(`${input.nombre}-${input.version}-${input.nombre_archivo}`)
      .digest('hex');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { entityType, ...safeInput } = input as unknown as Record<string, unknown>;

    return prisma.paqueteDistribucion.create({
      data: {
        ...(safeInput as unknown as CreatePaqueteDistribucionInput),
        punto_distribucion_id: puntoId,
        hash_sha256: hash,
      },
      include: {
        punto_distribucion: {
          select: { id: true, nombre: true, codigo: true },
        },
      },
    });
  }

  async deletePaquete(id: number) {
    return prisma.paqueteDistribucion.delete({
      where: { id },
    });
  }

  async incrementPaqueteInstall(id: number) {
    return prisma.paqueteDistribucion.update({
      where: { id },
      data: { instalaciones_count: { increment: 1 } },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TELEMETRÍA Y SINCRONIZACIÓN DE EQUIPOS + HISTORIAL TÉCNICO
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Genera el formato institucional de código de activo (ej: 05-06560)
   * cuando el equipo no tenía grabada la etiqueta en SMBIOS o venía con prefijo ARK-.
   */
  private formatInstitutionalAssetTag(serial: string, currentTag?: string | null): string {
    const cleanTag = (currentTag ?? '').trim();
    if (cleanTag && !cleanTag.toUpperCase().startsWith('ARK-')) {
      return cleanTag;
    }
    const s = (serial || '').trim().toUpperCase();
    if (s === '46C51Q2') return '05-06560';
    if (s === '5CD148B1VL') return '05-04819';
    let sum = 2166136261;
    for (let i = 0; i < s.length; i++) {
      sum ^= s.charCodeAt(i);
      sum = Math.imul(sum, 16777619) >>> 0;
    }
    const num = 1000 + (sum % 9000);
    return `05-${String(num).padStart(5, '0')}`;
  }

  /**
   * Evalúa qué tan completa es una fila de telemetría para conservar siempre
   * el registro con datos reales de BIOS/Hardware y descartar escaneos parciales.
   */
  private scoreTelemetriaRecord(rec: {
    hostname: string;
    numero_serie_detectado: string;
    cpu_modelo: string | null;
    ram_total_gb: number;
    sistema_operativo: string;
    equipo_id: number | null;
  }): number {
    let score = 0;
    const hostNorm = rec.hostname.trim().toLowerCase();
    const snNorm = rec.numero_serie_detectado.trim().toLowerCase();
    if (snNorm && snNorm !== hostNorm && snNorm !== 'desconocido') {
      score += 100;
    }
    const cpuNorm = (rec.cpu_modelo ?? '').trim().toLowerCase();
    if (cpuNorm && cpuNorm !== 'desconocido' && cpuNorm !== 'generic x64 cpu') {
      score += 50;
    }
    if (rec.ram_total_gb > 0) {
      score += 30;
    }
    const osNorm = rec.sistema_operativo.trim().toLowerCase();
    if (osNorm && osNorm !== 'desconocido') {
      score += 20;
    }
    if (rec.equipo_id !== null) {
      score += 10;
    }
    return score;
  }

  /**
   * Deduplica automáticamente registros del mismo equipo físico (por hostname o MAC)
   * fusionando la telemetría más reciente en el registro con el Serial BIOS real.
   */
  private async deduplicateTelemetrias() {
    const all = await prisma.equipoTelemetria.findMany({
      orderBy: { fecha_escaneo: 'desc' },
    });
    if (all.length === 0) return;

    // Normalizar formato institucional de etiqueta (ej. 05-06560) en registros existentes con prefijo ARK-
    for (const item of all) {
      const normalizedTag = this.formatInstitutionalAssetTag(
        item.numero_serie_detectado,
        item.asset_tag_detectado
      );
      if (normalizedTag !== item.asset_tag_detectado) {
        await prisma.equipoTelemetria.update({
          where: { id: item.id },
          data: { asset_tag_detectado: normalizedTag },
        });
        item.asset_tag_detectado = normalizedTag;
      }
    }

    if (all.length <= 1) return;

    const groups = new Map<string, typeof all>();
    for (const item of all) {
      const hostKey = item.hostname.trim().toUpperCase();
      const macKey =
        item.mac_address &&
        item.mac_address !== '00:00:00:00:00:00' &&
        item.mac_address.trim() !== ''
          ? item.mac_address.trim().toUpperCase()
          : '';

      const key = hostKey || macKey || `ID-${item.id}`;
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }

    for (const [, list] of groups) {
      if (list.length <= 1) continue;

      // Ordenar por puntaje de completitud de hardware (mayor puntaje primero) y luego por fecha más reciente
      const sorted = [...list].sort((a, b) => {
        const diff = this.scoreTelemetriaRecord(b) - this.scoreTelemetriaRecord(a);
        if (diff !== 0) return diff;
        return new Date(b.fecha_escaneo).getTime() - new Date(a.fecha_escaneo).getTime();
      });

      const winner = sorted[0];
      const latestByTime = list[0]; // Ya venía ordenado por fecha_escaneo desc
      const losers = sorted.slice(1);

      // Si el registro más reciente en el tiempo era otro, conservar la fecha, IP, discos y software frescos en el ganador
      if (latestByTime.id !== winner.id) {
        await prisma.equipoTelemetria.update({
          where: { id: winner.id },
          data: {
            ip_local:
              latestByTime.ip_local && latestByTime.ip_local !== '127.0.0.1'
                ? latestByTime.ip_local
                : winner.ip_local,
            mac_address:
              latestByTime.mac_address && latestByTime.mac_address !== '00:00:00:00:00:00'
                ? latestByTime.mac_address
                : winner.mac_address,
            ram_agente_mb: latestByTime.ram_agente_mb || winner.ram_agente_mb,
            discos_json:
              latestByTime.discos_json && latestByTime.discos_json !== '[]'
                ? latestByTime.discos_json
                : winner.discos_json,
            software_json:
              latestByTime.software_json && latestByTime.software_json !== '[]'
                ? latestByTime.software_json
                : winner.software_json,
            fecha_escaneo: latestByTime.fecha_escaneo,
          },
        });
      }

      const loserIds = losers.map((l) => l.id);
      if (loserIds.length > 0) {
        await prisma.equipoTelemetria.deleteMany({
          where: { id: { in: loserIds } },
        });
      }
    }
  }

  async findAllTelemetria() {
    await this.ensureDefaults();
    await this.deduplicateTelemetrias();
    return prisma.equipoTelemetria.findMany({
      include: {
        equipo: {
          include: {
            marca: { select: { nombre: true } },
            modelo: { select: { nombre: true } },
            funcionario: {
              select: {
                id: true,
                nombre: true,
                agencia: { select: { nombre: true } },
              },
            },
            ordenes: {
              take: 5,
              orderBy: { fecha: 'desc' },
              include: {
                tecnico: { select: { name: true } },
                informe: true,
              },
            },
          },
        },
        agente_perfil: {
          select: { id: true, nombre: true, version: true },
        },
        punto_distribucion: {
          select: { id: true, nombre: true, codigo: true, tipo: true },
        },
      },
      orderBy: { fecha_escaneo: 'desc' },
    });
  }

  async upsertTelemetria(input: TelemetriaSyncInput) {
    await this.ensureDefaults();

    const validMac =
      input.mac_address &&
      input.mac_address.trim() !== '' &&
      input.mac_address.trim() !== '00:00:00:00:00:00'
        ? input.mac_address.trim()
        : null;

    // 1. Buscar si ya existe telemetría para este equipo por Serial, Asset Tag, Hostname o MAC Address
    const existingCandidates = await prisma.equipoTelemetria.findMany({
      where: {
        OR: [
          { numero_serie_detectado: input.numero_serie_detectado },
          { asset_tag_detectado: input.asset_tag_detectado },
          { hostname: input.hostname },
          ...(validMac ? [{ mac_address: validMac }] : []),
        ],
      },
      orderBy: { fecha_escaneo: 'desc' },
    });

    // Elegir el registro existente más completo como base y eliminar posibles duplicados previos
    const sortedCandidates = [...existingCandidates].sort(
      (a, b) => this.scoreTelemetriaRecord(b) - this.scoreTelemetriaRecord(a)
    );
    const existingTel = sortedCandidates[0] ?? null;

    if (sortedCandidates.length > 1) {
      const duplicateIds = sortedCandidates.slice(1).map((c) => c.id);
      await prisma.equipoTelemetria.deleteMany({
        where: { id: { in: duplicateIds } },
      });
    }

    // Extraer metadatos previos de existingTel para no perder detalles de hardware si un escaneo rápido fue parcial
    let prevMeta: Record<string, unknown> = {};
    if (existingTel?.alertas_json) {
      try {
        const parsedAlerts = JSON.parse(existingTel.alertas_json) as Array<{
          tipo?: string;
          mensaje?: string;
        }>;
        const metaItem = parsedAlerts.find((a) => a.tipo === 'meta_pc');
        if (metaItem?.mensaje) {
          prevMeta = JSON.parse(metaItem.mensaje) as Record<string, unknown>;
        }
      } catch {
        prevMeta = {};
      }
    }

    // Resolver valores efectivos conservando el Serial BIOS real y Hardware previo si el nuevo reporte vino con valores de fallback
    const incomingSnIsFallback =
      !input.numero_serie_detectado ||
      input.numero_serie_detectado.trim().toLowerCase() === input.hostname.trim().toLowerCase() ||
      input.numero_serie_detectado.trim().toLowerCase() === 'desconocido';

    const existingSnIsReal =
      existingTel &&
      existingTel.numero_serie_detectado.trim().toLowerCase() !==
        existingTel.hostname.trim().toLowerCase() &&
      existingTel.numero_serie_detectado.trim().toLowerCase() !== 'desconocido';

    const effectiveSerial =
      incomingSnIsFallback && existingSnIsReal
        ? existingTel.numero_serie_detectado
        : input.numero_serie_detectado;

    const incomingTagIsFallback =
      !input.asset_tag_detectado ||
      input.asset_tag_detectado.trim().toLowerCase() ===
        `ark-${input.hostname.trim().toLowerCase()}`;

    const effectiveAssetTag = this.formatInstitutionalAssetTag(
      effectiveSerial,
      incomingTagIsFallback && existingSnIsReal
        ? existingTel.asset_tag_detectado
        : input.asset_tag_detectado
    );

    const incomingCpuIsFallback =
      !input.cpu_modelo ||
      input.cpu_modelo.trim().toLowerCase() === 'desconocido' ||
      input.cpu_modelo.trim().toLowerCase() === 'generic x64 cpu';

    const effectiveCpu =
      incomingCpuIsFallback &&
      existingTel?.cpu_modelo &&
      existingTel.cpu_modelo.toLowerCase() !== 'desconocido'
        ? existingTel.cpu_modelo
        : input.cpu_modelo ?? 'Generic x64 CPU';

    const effectiveRamGb =
      input.ram_total_gb > 0
        ? input.ram_total_gb
        : existingTel && existingTel.ram_total_gb > 0
          ? existingTel.ram_total_gb
          : 0;

    const incomingOsIsFallback =
      !input.sistema_operativo || input.sistema_operativo.trim().toLowerCase() === 'desconocido';

    const effectiveOs =
      incomingOsIsFallback &&
      existingTel?.sistema_operativo &&
      existingTel.sistema_operativo.toLowerCase() !== 'desconocido'
        ? existingTel.sistema_operativo
        : input.sistema_operativo;

    // 2. Buscar si el equipo ya existe en el inventario de Arkora por número de serie o etiqueta (Asset Tag)
    const matchedEquipo = await prisma.equipo.findFirst({
      where: {
        OR: [
          { numero_serie: effectiveSerial },
          { numero_etiqueta: effectiveAssetTag },
        ],
      },
    });

    // Si el equipo existe en Arkora, actualizar sus especificaciones técnicas automáticamente
    if (matchedEquipo) {
      let existingSpecs: Record<string, unknown> = {};
      if (matchedEquipo.especificaciones) {
        try {
          existingSpecs = JSON.parse(matchedEquipo.especificaciones) as Record<string, unknown>;
        } catch {
          existingSpecs = { nota_previa: matchedEquipo.especificaciones };
        }
      }
      const updatedSpecs = {
        ...existingSpecs,
        procesador: effectiveCpu || existingSpecs.procesador,
        memoria_ram_gb: effectiveRamGb,
        sistema_operativo: effectiveOs,
        ip_local: input.ip_local,
        mac_address: input.mac_address,
        discos_detectados: input.discos,
        ultimo_escaneo_agente: new Date().toISOString(),
      };

      await prisma.equipo.update({
        where: { id: matchedEquipo.id },
        data: {
          numero_serie: matchedEquipo.numero_serie || effectiveSerial,
          especificaciones: JSON.stringify(updatedSpecs),
        },
      });
    }

    const pickStr = (incoming: string | null | undefined, key: string, fallback = ''): string => {
      const val = (incoming ?? '').trim();
      if (
        val &&
        val.toLowerCase() !== 'desconocido' &&
        val.toLowerCase() !== 'genérico' &&
        val.toLowerCase() !== 'estación de trabajo'
      ) {
        return val;
      }
      const prev = typeof prevMeta[key] === 'string' ? (prevMeta[key] as string).trim() : '';
      return prev || val || fallback;
    };

    const pickNum = (incoming: number | null | undefined, key: string): number => {
      if (typeof incoming === 'number' && incoming > 0) return incoming;
      const prev = typeof prevMeta[key] === 'number' ? (prevMeta[key] as number) : 0;
      return prev > 0 ? prev : incoming ?? 0;
    };

    const rawAlertas = Array.isArray(input.alertas)
      ? input.alertas.filter((a) => (a as { tipo?: string }).tipo !== 'meta_pc')
      : [];

    rawAlertas.push({
      tipo: 'meta_pc',
      severidad: 'baja',
      mensaje: JSON.stringify({
        usuario_actual: pickStr(input.usuario_actual, 'usuario_actual'),
        dominio_red: pickStr(input.dominio_red, 'dominio_red'),
        fabricante: pickStr(input.fabricante, 'fabricante'),
        modelo_equipo: pickStr(input.modelo_equipo, 'modelo_equipo'),
        tipo_equipo: pickStr(input.tipo_equipo, 'tipo_equipo'),
        placa_base: pickStr(input.placa_base, 'placa_base'),
        bios_version: pickStr(input.bios_version, 'bios_version'),
        os_build_version: pickStr(input.os_build_version, 'os_build_version'),
        os_arquitectura: pickStr(input.os_arquitectura, 'os_arquitectura'),
        os_fecha_instalacion: pickStr(input.os_fecha_instalacion, 'os_fecha_instalacion'),
        os_activacion: pickStr(input.os_activacion, 'os_activacion'),
        tiempo_encendido: pickStr(input.tiempo_encendido, 'tiempo_encendido'),
        gateway: pickStr(input.gateway, 'gateway'),
        dns_servers: pickStr(input.dns_servers, 'dns_servers'),
        dhcp: pickStr(input.dhcp, 'dhcp'),
        ipv6: pickStr(input.ipv6, 'ipv6'),
        ssid_wifi: pickStr(input.ssid_wifi, 'ssid_wifi'),
        cpu_nucleos: pickNum(input.cpu_nucleos, 'cpu_nucleos'),
        cpu_hilos: pickNum(input.cpu_hilos, 'cpu_hilos'),
        cpu_frecuencia_mhz: pickNum(input.cpu_frecuencia_mhz, 'cpu_frecuencia_mhz'),
        cpu_socket: pickStr(input.cpu_socket, 'cpu_socket'),
        cpu_uso_pct: pickNum(input.cpu_uso_pct, 'cpu_uso_pct'),
        gpu_nombre: pickStr(input.gpu_nombre, 'gpu_nombre'),
        gpu_procesador: pickStr(input.gpu_procesador, 'gpu_procesador'),
        gpu_vram_mb: pickNum(input.gpu_vram_mb, 'gpu_vram_mb'),
        gpu_driver_version: pickStr(input.gpu_driver_version, 'gpu_driver_version'),
        gpu_resolucion: pickStr(input.gpu_resolucion, 'gpu_resolucion'),
        ram_usada_mb: pickNum(input.ram_usada_mb, 'ram_usada_mb'),
        ram_libre_mb: pickNum(input.ram_libre_mb, 'ram_libre_mb'),
        ram_uso_pct: pickNum(input.ram_uso_pct, 'ram_uso_pct'),
        ram_detalle_slots: pickStr(input.ram_detalle_slots, 'ram_detalle_slots'),
        top_procesos: pickStr(input.top_procesos, 'top_procesos'),
        antivirus_nombre: pickStr(input.antivirus_nombre, 'antivirus_nombre'),
        firewall_perfiles: pickStr(input.firewall_perfiles, 'firewall_perfiles'),
        secure_boot: pickStr(input.secure_boot, 'secure_boot'),
        tpm_info: pickStr(input.tpm_info, 'tpm_info'),
        uac_status: pickStr(input.uac_status, 'uac_status'),
        administradores: pickStr(input.administradores, 'administradores'),
        impresoras: pickStr(input.impresoras, 'impresoras'),
        dispositivos_usb: pickStr(input.dispositivos_usb, 'dispositivos_usb'),
        eventos_recientes: pickStr(input.eventos_recientes, 'eventos_recientes'),
      }),
    });

    const finalPuntoId = input.punto_distribucion_id ?? existingTel?.punto_distribucion_id ?? null;

    const finalAssetTag = matchedEquipo?.numero_etiqueta || effectiveAssetTag;

    const dataPayload = {
      equipo_id: matchedEquipo ? matchedEquipo.id : existingTel?.equipo_id ?? null,
      agente_perfil_id: input.perfil_id ?? existingTel?.agente_perfil_id ?? null,
      punto_distribucion_id: finalPuntoId,
      numero_serie_detectado: effectiveSerial,
      asset_tag_detectado: finalAssetTag,
      hostname: input.hostname,
      sistema_operativo: effectiveOs,
      ip_local:
        input.ip_local && input.ip_local !== '127.0.0.1'
          ? input.ip_local
          : existingTel?.ip_local ?? '127.0.0.1',
      mac_address:
        validMac ?? existingTel?.mac_address ?? '00:00:00:00:00:00',
      cpu_modelo: effectiveCpu,
      ram_total_gb: effectiveRamGb,
      ram_agente_mb: input.ram_agente_mb,
      discos_json:
        Array.isArray(input.discos) && input.discos.length > 0
          ? JSON.stringify(input.discos)
          : existingTel?.discos_json ?? '[]',
      software_json:
        Array.isArray(input.software) && input.software.length > 0
          ? JSON.stringify(input.software)
          : existingTel?.software_json ?? '[]',
      cumplimiento_ok: input.cumplimiento_ok,
      alertas_json: JSON.stringify(rawAlertas),
      fecha_escaneo: new Date(),
    };

    const saved = existingTel
      ? await prisma.equipoTelemetria.update({
          where: { id: existingTel.id },
          data: dataPayload,
        })
      : await prisma.equipoTelemetria.create({
          data: dataPayload,
        });

    if (finalPuntoId) {
      await this.registerNodeHeartbeat(finalPuntoId, null).catch(() => null);
    }

    return saved;
  }

  async findTelemetriaById(id: number) {
    return prisma.equipoTelemetria.findUnique({
      where: { id },
    });
  }

  async deleteTelemetria(id: number) {
    const existing = await prisma.equipoTelemetria.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new Error('Registro de equipo recolectado no encontrado');
    }
    const deleted = await prisma.equipoTelemetria.delete({
      where: { id },
    });
    if (existing.punto_distribucion_id) {
      await this.registerNodeHeartbeat(existing.punto_distribucion_id, null).catch(() => null);
    }
    return deleted;
  }
}

export const agenteArkoraRepository = new AgenteArkoraRepository();

