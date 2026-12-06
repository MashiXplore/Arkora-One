// src/backend/repositories/visita.repository.ts
// Capa de acceso a datos con Prisma para Visitas a Agencias e Informes de Visita Técnica
// Skill: typescript-pro, api-design-principles

import { prisma } from '@/backend/db/prisma';
import type { Prisma } from '@prisma/client';
import type {
  AgenciaEquipoSinAgente,
  AgenciaTelemetriaEquipoItem,
  AgenciaTelemetriaResumen,
  EstadoVisita,
  VisitaFilters,
  VisitaHistorialAgenciaItem,
  VisitaMetrics,
} from '@/types/visita.types';
import type {
  AlertaCumplimiento,
  DiscoDetectado,
  PcExtraMeta,
  SoftwareDetectado,
} from '@/agente-arkora/types/agente-arkora.types';
import {
  classifyEquipoCategoria,
  type InventarioFuncionarioLite,
} from '@/backend/services/visita-precarga.helper';
import type {
  CreateCatalogoTrabajoInput,
  CreateVisitaInput,
  UpdateVisitaInput,
} from '@/backend/validators/visita.validator';

const DEFAULT_CATALOGO_TRABAJOS: Array<{
  nombre: string;
  categoria: 'hardware' | 'software' | 'general';
}> = [
  { nombre: 'Limpieza interna de polvo en CPU y chasis', categoria: 'hardware' },
  { nombre: 'Limpieza y lubricación de cooler y ventiladores', categoria: 'hardware' },
  { nombre: 'Cambio de pasta térmica en procesador', categoria: 'hardware' },
  { nombre: 'Limpieza externa de monitor, teclado y periféricos', categoria: 'hardware' },
  { nombre: 'Verificación de cableado eléctrico y puntos de red', categoria: 'hardware' },
  { nombre: 'Actualización de sistema operativo y parches de seguridad', categoria: 'software' },
  { nombre: 'Actualización de antivirus corporativo y base de firmas', categoria: 'software' },
  { nombre: 'Actualización de aplicaciones institucionales y navegadores', categoria: 'software' },
  { nombre: 'Depuración de temporales y optimización de arranque', categoria: 'software' },
  { nombre: 'Inspección técnica general y pruebas de funcionamiento', categoria: 'general' },
];

export const visitaFullInclude = {
  agencia: {
    select: {
      id: true,
      nombre: true,
      direccion: true,
      telefono: true,
      sucursal: { select: { id: true, nombre: true } },
    },
  },
  tecnico: {
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
    },
  },
  cerrado_por: {
    select: {
      id: true,
      name: true,
    },
  },
  visita_anterior: {
    select: {
      id: true,
      codigo: true,
      fecha_visita: true,
      referencia: true,
    },
  },
  participantes: {
    orderBy: { orden: 'asc' as const },
  },
  equipos: {
    orderBy: { orden: 'asc' as const },
  },
  trabajos: {
    orderBy: { orden: 'asc' as const },
  },
  recomendaciones: {
    orderBy: { orden: 'asc' as const },
  },
  incidencias: {
    orderBy: { orden: 'asc' as const },
    include: {
      equipo: {
        select: {
          id: true,
          numero_etiqueta: true,
          tipo_equipo: { select: { nombre: true } },
          marca: { select: { nombre: true } },
          modelo: { select: { nombre: true } },
        },
      },
      incidencia: {
        select: {
          id: true,
          codigo: true,
          titulo: true,
          estado: true,
        },
      },
    },
  },
  anexos: {
    orderBy: { orden: 'asc' as const },
    include: {
      fotos: {
        orderBy: { orden: 'asc' as const },
      },
    },
  },
  _count: {
    select: {
      equipos: true,
      anexos: true,
      incidencias: true,
    },
  },
} satisfies Prisma.VisitaAgenciaInclude;

function parseJsonSafe<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function extractMetaYAlertas(raw: string | null): {
  meta: PcExtraMeta;
  alertas: AlertaCumplimiento[];
} {
  const parsed = parseJsonSafe<Array<{ tipo: string; severidad: 'alta' | 'media' | 'baja'; mensaje: string }>>(
    raw,
    []
  );
  let meta: PcExtraMeta = {};
  const alertas: AlertaCumplimiento[] = [];

  for (const item of parsed) {
    if (item.tipo === 'meta_pc') {
      meta = parseJsonSafe<PcExtraMeta>(item.mensaje, {});
    } else {
      alertas.push({
        tipo: item.tipo as AlertaCumplimiento['tipo'],
        severidad: item.severidad,
        mensaje: item.mensaje,
      });
    }
  }

  return { meta, alertas };
}

export class VisitaRepository {
  async ensureDefaultCatalogoTrabajos(): Promise<void> {
    const count = await prisma.catalogoTrabajoVisita.count();
    if (count === 0) {
      await prisma.catalogoTrabajoVisita.createMany({
        data: DEFAULT_CATALOGO_TRABAJOS,
        skipDuplicates: true,
      });
    }
  }

  async getCatalogoTrabajos() {
    await this.ensureDefaultCatalogoTrabajos();
    return prisma.catalogoTrabajoVisita.findMany({
      where: { estado: true },
      orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    });
  }

  async createCatalogoTrabajo(data: CreateCatalogoTrabajoInput) {
    return prisma.catalogoTrabajoVisita.create({
      data: {
        nombre: data.nombre.trim(),
        categoria: data.categoria,
        estado: true,
      },
    });
  }

  async findAll(filters: VisitaFilters) {
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 10;
    const skip = (page - 1) * pageSize;

    const where: Prisma.VisitaAgenciaWhereInput = {};

    if (filters.agencia_id) {
      where.agencia_id = filters.agencia_id;
    }
    if (filters.estado) {
      where.estado = filters.estado;
    }
    if (filters.tipo === 'mant_hardware') where.incluye_mant_hardware = true;
    if (filters.tipo === 'act_software') where.incluye_act_software = true;
    if (filters.tipo === 'revision') where.incluye_revision = true;
    if (filters.tipo === 'incidencia') where.incluye_incidencia = true;

    if (filters.fecha_desde || filters.fecha_hasta) {
      where.fecha_visita = {
        ...(filters.fecha_desde ? { gte: new Date(filters.fecha_desde) } : {}),
        ...(filters.fecha_hasta ? { lte: new Date(filters.fecha_hasta) } : {}),
      };
    }

    if (filters.search && filters.search.trim() !== '') {
      const q = filters.search.trim();
      where.OR = [
        { codigo: { contains: q } },
        { referencia: { contains: q } },
        { agencia: { nombre: { contains: q } } },
        { tecnico: { name: { contains: q } } },
      ];
    }

    const [visitas, totalRecords] = await Promise.all([
      prisma.visitaAgencia.findMany({
        where,
        include: visitaFullInclude,
        orderBy: [{ fecha_visita: 'desc' }, { id: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.visitaAgencia.count({ where }),
    ]);

    return {
      visitas,
      pagination: {
        page,
        pageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize) || 1,
      },
    };
  }

  async findById(id: number) {
    return prisma.visitaAgencia.findUnique({
      where: { id },
      include: visitaFullInclude,
    });
  }

  async generateTempCodigo(): Promise<string> {
    const last = await prisma.visitaAgencia.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const nextNum = (last?.id ?? 0) + 1;
    const rand = Math.floor(10 + Math.random() * 89);
    return `BORR-${String(nextNum).padStart(4, '0')}-${rand}`;
  }

  async getNextCorrelativoForYear(year: number): Promise<string> {
    const suffix = `/${year}`;
    const existing = await prisma.visitaAgencia.findMany({
      where: {
        codigo: {
          startsWith: 'INF-DTI-',
          endsWith: suffix,
        },
      },
      select: { codigo: true },
    });

    let maxNum = 0;
    for (const item of existing) {
      const match = /^INF-DTI-(\d+)\/\d{4}$/.exec(item.codigo);
      if (match) {
        const val = Number(match[1]);
        if (val > maxNum) maxNum = val;
      }
    }

    return `INF-DTI-${String(maxNum + 1).padStart(3, '0')}/${year}`;
  }

  async create(data: CreateVisitaInput, tecnicoId: number) {
    const codigo = await this.generateTempCodigo();
    const fechaVisita = new Date(`${data.fecha_visita.slice(0, 10)}T12:00:00Z`);

    return prisma.visitaAgencia.create({
      data: {
        codigo,
        agencia_id: data.agencia_id,
        fecha_visita: fechaVisita,
        tecnico_id: tecnicoId,
        incluye_mant_hardware: data.incluye_mant_hardware,
        incluye_act_software: data.incluye_act_software,
        incluye_revision: data.incluye_revision,
        incluye_incidencia: data.incluye_incidencia,
        referencia: data.referencia ?? null,
        antecedentes: data.antecedentes ?? null,
        introduccion: data.introduccion ?? null,
        estado: 'borrador',
        visita_anterior_id: data.visita_anterior_id ?? null,
        escanear_agente: Boolean(data.escanear_agente),
        incluir_reporte_agente: Boolean(data.incluir_reporte_agente),
        participantes: {
          create: (data.participantes ?? []).map((p, idx) => ({
            rol: p.rol,
            nombre: p.nombre,
            cargo: p.cargo ?? null,
            orden: p.orden ?? idx,
          })),
        },
        equipos: {
          create: (data.equipos ?? []).map((eq, idx) => ({
            funcionario_id: eq.funcionario_id ?? null,
            funcionario_nombre: eq.funcionario_nombre,
            funcionario_cargo: eq.funcionario_cargo ?? null,
            cpu_equipo_id: eq.cpu_equipo_id ?? null,
            cpu_codigo: eq.cpu_codigo ?? null,
            pantalla_equipo_id: eq.pantalla_equipo_id ?? null,
            pantalla_codigo: eq.pantalla_codigo ?? null,
            mant_hardware: Boolean(eq.mant_hardware),
            act_software: Boolean(eq.act_software),
            revision: Boolean(eq.revision),
            detalle_software: eq.detalle_software ?? null,
            observacion: eq.observacion ?? null,
            cambio_detectado: eq.cambio_detectado ?? null,
            orden: eq.orden ?? idx,
          })),
        },
        trabajos: {
          create: (data.trabajos ?? []).map((tr, idx) => ({
            categoria: tr.categoria,
            descripcion: tr.descripcion,
            orden: tr.orden ?? idx,
          })),
        },
        recomendaciones: {
          create: (data.recomendaciones ?? []).map((rec, idx) => ({
            texto: rec.texto,
            orden: rec.orden ?? idx,
          })),
        },
        incidencias: {
          create: (data.incidencias ?? []).map((inc, idx) => ({
            motivo: inc.motivo,
            equipo_id: inc.equipo_id ?? null,
            activo_descripcion: inc.activo_descripcion ?? null,
            diagnostico: inc.diagnostico ?? null,
            solucion: inc.solucion ?? null,
            incidencia_id: inc.incidencia_id ?? null,
            orden: inc.orden ?? idx,
          })),
        },
      },
      include: visitaFullInclude,
    });
  }

  async update(id: number, data: UpdateVisitaInput) {
    return prisma.$transaction(async (tx) => {
      if (data.participantes !== undefined) {
        await tx.visitaParticipante.deleteMany({ where: { visita_id: id } });
      }
      if (data.equipos !== undefined) {
        await tx.visitaEquipo.deleteMany({ where: { visita_id: id } });
      }
      if (data.trabajos !== undefined) {
        await tx.visitaTrabajo.deleteMany({ where: { visita_id: id } });
      }
      if (data.recomendaciones !== undefined) {
        await tx.visitaRecomendacion.deleteMany({ where: { visita_id: id } });
      }
      if (data.incidencias !== undefined) {
        await tx.visitaIncidencia.deleteMany({ where: { visita_id: id } });
      }

      return tx.visitaAgencia.update({
        where: { id },
        data: {
          ...(data.fecha_visita
            ? { fecha_visita: new Date(`${data.fecha_visita.slice(0, 10)}T12:00:00Z`) }
            : {}),
          ...(data.incluye_mant_hardware !== undefined
            ? { incluye_mant_hardware: data.incluye_mant_hardware }
            : {}),
          ...(data.incluye_act_software !== undefined
            ? { incluye_act_software: data.incluye_act_software }
            : {}),
          ...(data.incluye_revision !== undefined
            ? { incluye_revision: data.incluye_revision }
            : {}),
          ...(data.incluye_incidencia !== undefined
            ? { incluye_incidencia: data.incluye_incidencia }
            : {}),
          ...(data.referencia !== undefined ? { referencia: data.referencia } : {}),
          ...(data.antecedentes !== undefined ? { antecedentes: data.antecedentes } : {}),
          ...(data.introduccion !== undefined ? { introduccion: data.introduccion } : {}),
          ...(data.visita_anterior_id !== undefined
            ? { visita_anterior_id: data.visita_anterior_id }
            : {}),
          ...(data.escanear_agente !== undefined
            ? { escanear_agente: data.escanear_agente }
            : {}),
          ...(data.incluir_reporte_agente !== undefined
            ? { incluir_reporte_agente: data.incluir_reporte_agente }
            : {}),
          ...(data.participantes !== undefined
            ? {
                participantes: {
                  create: data.participantes.map((p, idx) => ({
                    rol: p.rol,
                    nombre: p.nombre,
                    cargo: p.cargo ?? null,
                    orden: idx,
                  })),
                },
              }
            : {}),
          ...(data.equipos !== undefined
            ? {
                equipos: {
                  create: data.equipos.map((eq, idx) => ({
                    funcionario_id: eq.funcionario_id ?? null,
                    funcionario_nombre: eq.funcionario_nombre,
                    funcionario_cargo: eq.funcionario_cargo ?? null,
                    cpu_equipo_id: eq.cpu_equipo_id ?? null,
                    cpu_codigo: eq.cpu_codigo ?? null,
                    pantalla_equipo_id: eq.pantalla_equipo_id ?? null,
                    pantalla_codigo: eq.pantalla_codigo ?? null,
                    mant_hardware: Boolean(eq.mant_hardware),
                    act_software: Boolean(eq.act_software),
                    revision: Boolean(eq.revision),
                    detalle_software: eq.detalle_software ?? null,
                    observacion: eq.observacion ?? null,
                    cambio_detectado: eq.cambio_detectado ?? null,
                    orden: idx,
                  })),
                },
              }
            : {}),
          ...(data.trabajos !== undefined
            ? {
                trabajos: {
                  create: data.trabajos.map((tr, idx) => ({
                    categoria: tr.categoria,
                    descripcion: tr.descripcion,
                    orden: idx,
                  })),
                },
              }
            : {}),
          ...(data.recomendaciones !== undefined
            ? {
                recomendaciones: {
                  create: data.recomendaciones.map((rec, idx) => ({
                    texto: rec.texto,
                    orden: idx,
                  })),
                },
              }
            : {}),
          ...(data.incidencias !== undefined
            ? {
                incidencias: {
                  create: data.incidencias.map((inc, idx) => ({
                    motivo: inc.motivo,
                    equipo_id: inc.equipo_id ?? null,
                    activo_descripcion: inc.activo_descripcion ?? null,
                    diagnostico: inc.diagnostico ?? null,
                    solucion: inc.solucion ?? null,
                    incidencia_id: inc.incidencia_id ?? null,
                    orden: idx,
                  })),
                },
              }
            : {}),
        },
        include: visitaFullInclude,
      });
    });
  }

  async delete(id: number) {
    return prisma.visitaAgencia.delete({
      where: { id },
    });
  }

  async markEmitido(id: number, codigo: string, reporteAgenteJson: string | null) {
    return prisma.visitaAgencia.update({
      where: { id },
      data: {
        codigo,
        estado: 'emitido',
        fecha_emision: new Date(),
        ...(reporteAgenteJson !== null ? { reporte_agente_json: reporteAgenteJson } : {}),
      },
      include: visitaFullInclude,
    });
  }

  async markDevolverBorrador(id: number) {
    return prisma.visitaAgencia.update({
      where: { id },
      data: {
        estado: 'borrador',
      },
      include: visitaFullInclude,
    });
  }

  async markAnulado(id: number) {
    return prisma.visitaAgencia.update({
      where: { id },
      data: { estado: 'anulado' },
      include: visitaFullInclude,
    });
  }

  async markCerrado(id: number, pdfRuta: string, pdfNombre: string, cerradoPorId: number) {
    return prisma.visitaAgencia.update({
      where: { id },
      data: {
        estado: 'cerrado',
        pdf_firmado_ruta: pdfRuta,
        pdf_firmado_nombre: pdfNombre,
        fecha_cierre: new Date(),
        cerrado_por_id: cerradoPorId,
      },
      include: visitaFullInclude,
    });
  }

  async addAnexo(
    visitaId: number,
    titulo: string,
    descripcion: string | null,
    rutasFotos: string[]
  ) {
    const maxOrden = await prisma.visitaAnexo.count({ where: { visita_id: visitaId } });
    return prisma.visitaAnexo.create({
      data: {
        visita_id: visitaId,
        titulo,
        descripcion,
        orden: maxOrden,
        fotos: {
          create: rutasFotos.map((ruta, idx) => ({
            ruta_imagen: ruta,
            orden: idx,
          })),
        },
      },
      include: {
        fotos: { orderBy: { orden: 'asc' } },
      },
    });
  }

  async getAnexoById(anexoId: number) {
    return prisma.visitaAnexo.findUnique({
      where: { id: anexoId },
      include: {
        fotos: true,
        visita: { select: { id: true, estado: true } },
      },
    });
  }

  async removeAnexo(anexoId: number) {
    return prisma.visitaAnexo.delete({
      where: { id: anexoId },
    });
  }

  async findAgenciaInfo(agenciaId: number) {
    return prisma.agencia.findUnique({
      where: { id: agenciaId },
      select: {
        id: true,
        nombre: true,
        direccion: true,
        sucursal: { select: { nombre: true } },
      },
    });
  }

  async findFuncionariosInventarioByAgencia(
    agenciaId: number
  ): Promise<InventarioFuncionarioLite[]> {
    const list = await prisma.funcionario.findMany({
      where: {
        agenciaId,
        estado: true,
      },
      include: {
        cargo: { select: { nombre: true } },
        equipos: {
          where: { estado_operativo: { not: 'de_baja' } },
          select: {
            id: true,
            numero_etiqueta: true,
            tipo_equipo: { select: { nombre: true } },
          },
          orderBy: { numero_etiqueta: 'asc' },
        },
      },
      orderBy: { nombre: 'asc' },
    });

    return list.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      cargo_nombre: f.cargo?.nombre ?? null,
      equipos: f.equipos.map((e) => ({
        id: e.id,
        numero_etiqueta: e.numero_etiqueta,
        tipo_nombre: e.tipo_equipo.nombre,
      })),
    }));
  }

  async findLastRelevantVisita(
    agenciaId: number,
    flags: {
      incluye_mant_hardware: boolean;
      incluye_act_software: boolean;
      incluye_revision: boolean;
      incluye_incidencia: boolean;
    }
  ) {
    const candidates = await prisma.visitaAgencia.findMany({
      where: {
        agencia_id: agenciaId,
        estado: { in: ['cerrado', 'emitido'] },
      },
      include: visitaFullInclude,
      orderBy: [{ fecha_visita: 'desc' }, { id: 'desc' }],
      take: 15,
    });

    if (candidates.length === 0) return null;

    // Priorizar coincidencias con los tipos seleccionados (especialmente Mant HW / Act SW)
    const exactOrMatching = candidates.find(
      (c) =>
        (flags.incluye_mant_hardware && c.incluye_mant_hardware) ||
        (flags.incluye_act_software && c.incluye_act_software) ||
        (flags.incluye_revision && c.incluye_revision) ||
        (flags.incluye_incidencia && c.incluye_incidencia)
    );

    // Si se pide Mant HW / Act SW, priorizar visita previa que ya tenga listado de equipos
    if (flags.incluye_mant_hardware || flags.incluye_act_software || flags.incluye_revision) {
      const conEquipos = candidates.find(
        (c) =>
          c.equipos.length > 0 &&
          ((flags.incluye_mant_hardware && c.incluye_mant_hardware) ||
            (flags.incluye_act_software && c.incluye_act_software) ||
            (flags.incluye_revision && c.incluye_revision))
      );
      if (conEquipos) return conEquipos;
    }

    return exactOrMatching ?? candidates[0];
  }

  async findHistorialByAgencia(agenciaId: number): Promise<VisitaHistorialAgenciaItem[]> {
    const visitas = await prisma.visitaAgencia.findMany({
      where: { agencia_id: agenciaId },
      select: {
        id: true,
        codigo: true,
        fecha_visita: true,
        estado: true,
        incluye_mant_hardware: true,
        incluye_act_software: true,
        incluye_revision: true,
        incluye_incidencia: true,
        referencia: true,
        pdf_firmado_ruta: true,
        tecnico: { select: { name: true } },
        _count: {
          select: {
            equipos: true,
            anexos: true,
            incidencias: true,
          },
        },
      },
      orderBy: [{ fecha_visita: 'desc' }, { id: 'desc' }],
      take: 25,
    });

    return visitas.map((v) => ({
      id: v.id,
      codigo: v.codigo,
      fecha_visita: v.fecha_visita,
      estado: v.estado,
      incluye_mant_hardware: v.incluye_mant_hardware,
      incluye_act_software: v.incluye_act_software,
      incluye_revision: v.incluye_revision,
      incluye_incidencia: v.incluye_incidencia,
      referencia: v.referencia,
      pdf_firmado_ruta: v.pdf_firmado_ruta,
      tecnicoNombre: v.tecnico.name,
      totalEquipos: v._count.equipos,
      totalAnexos: v._count.anexos,
      totalIncidencias: v._count.incidencias,
    }));
  }

  async findSameDateVisitas(agenciaId: number, fechaStr: string, excludeId?: number) {
    const target = new Date(`${fechaStr.slice(0, 10)}T00:00:00Z`);
    const nextDay = new Date(target.getTime() + 24 * 60 * 60 * 1000);

    return prisma.visitaAgencia.findMany({
      where: {
        agencia_id: agenciaId,
        estado: { not: 'anulado' },
        fecha_visita: {
          gte: target,
          lt: nextDay,
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
        codigo: true,
        referencia: true,
        estado: true,
      },
    });
  }

  async getTelemetriaAgencia(agenciaId: number): Promise<AgenciaTelemetriaResumen> {
    const agencia = await prisma.agencia.findUnique({
      where: { id: agenciaId },
      select: { id: true, nombre: true },
    });

    const equiposAgencia = await prisma.equipo.findMany({
      where: {
        estado_operativo: { not: 'de_baja' },
        funcionario: {
          agenciaId,
          estado: true,
        },
      },
      include: {
        tipo_equipo: { select: { nombre: true } },
        marca: { select: { nombre: true } },
        modelo: { select: { nombre: true } },
        funcionario: { select: { nombre: true } },
      },
    });

    const cpusAgencia = equiposAgencia.filter(
      (e) => classifyEquipoCategoria(e.tipo_equipo.nombre) === 'cpu'
    );
    const equipoIds = cpusAgencia.map((e) => e.id);

    const nodosAgencia = await prisma.puntoDistribucion.findMany({
      where: { agenciaId },
      select: { id: true },
    });
    const nodoIds = nodosAgencia.map((n) => n.id);

    const telemetrias = await prisma.equipoTelemetria.findMany({
      where: {
        OR: [
          ...(equipoIds.length > 0 ? [{ equipo_id: { in: equipoIds } }] : []),
          ...(nodoIds.length > 0 ? [{ punto_distribucion_id: { in: nodoIds } }] : []),
          {
            equipo: {
              funcionario: { agenciaId },
            },
          },
        ],
      },
      include: {
        equipo: {
          select: {
            id: true,
            numero_etiqueta: true,
            funcionario: { select: { nombre: true } },
          },
        },
      },
      orderBy: { fecha_escaneo: 'desc' },
    });

    // Deduplicar por hostname manteniendo el más reciente
    const seenHosts = new Set<string>();
    const uniqueTel: typeof telemetrias = [];
    for (const tel of telemetrias) {
      const key = tel.hostname.trim().toUpperCase();
      if (seenHosts.has(key)) continue;
      seenHosts.add(key);
      uniqueTel.push(tel);
    }

    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const scannedEquipoIds = new Set<number>();

    const items: AgenciaTelemetriaEquipoItem[] = uniqueTel.map((t) => {
      if (t.equipo_id) scannedEquipoIds.add(t.equipo_id);
      const { meta, alertas } = extractMetaYAlertas(t.alertas_json);
      const discos = parseJsonSafe<DiscoDetectado[]>(t.discos_json, []);
      const software = parseJsonSafe<SoftwareDetectado[]>(t.software_json, []);
      const ageMs = nowMs - new Date(t.fecha_escaneo).getTime();

      return {
        telemetria_id: t.id,
        equipo_id: t.equipo_id,
        equipo_etiqueta: t.equipo?.numero_etiqueta ?? t.asset_tag_detectado,
        funcionario_nombre: t.equipo?.funcionario?.nombre ?? meta.usuario_actual ?? null,
        hostname: t.hostname,
        asset_tag_detectado: t.asset_tag_detectado,
        numero_serie_detectado: t.numero_serie_detectado,
        sistema_operativo: t.sistema_operativo,
        ip_local: t.ip_local,
        mac_address: t.mac_address,
        cpu_modelo: t.cpu_modelo,
        ram_total_gb: t.ram_total_gb,
        usuario_actual: meta.usuario_actual ?? null,
        gpu: meta.gpu_nombre ?? null,
        cumplimiento_ok: t.cumplimiento_ok,
        fecha_escaneo: new Date(t.fecha_escaneo).toISOString(),
        desactualizado_7_dias: ageMs > sevenDaysMs,
        discos,
        software,
        alertas,
      };
    });

    const equiposSinAgente: AgenciaEquipoSinAgente[] = cpusAgencia
      .filter((e) => !scannedEquipoIds.has(e.id))
      .map((e) => ({
        id: e.id,
        numero_etiqueta: e.numero_etiqueta,
        tipo: e.tipo_equipo.nombre,
        marca: e.marca.nombre,
        modelo: e.modelo.nombre,
        funcionario_nombre: e.funcionario?.nombre ?? null,
      }));

    return {
      agencia_id: agenciaId,
      agencia_nombre: agencia?.nombre ?? 'Agencia',
      fecha_generacion: new Date().toISOString(),
      total_equipos_cpu: cpusAgencia.length,
      total_escaneados: items.length,
      equipos_desactualizados: items.filter((i) => i.desactualizado_7_dias).length,
      items,
      equipos_sin_agente: equiposSinAgente,
    };
  }

  async sincronizarEquipoInventario(equipoId: number, funcionarioId: number | null) {
    return prisma.equipo.update({
      where: { id: equipoId },
      data: { funcionario_id: funcionarioId },
      select: {
        id: true,
        numero_etiqueta: true,
        funcionario_id: true,
      },
    });
  }

  async getMetrics(): Promise<VisitaMetrics> {
    const [allVisitas, agenciasActivas] = await Promise.all([
      prisma.visitaAgencia.findMany({
        select: {
          id: true,
          agencia_id: true,
          fecha_visita: true,
          estado: true,
          incluye_mant_hardware: true,
          incluye_act_software: true,
          incluye_revision: true,
          incluye_incidencia: true,
        },
        orderBy: { fecha_visita: 'desc' },
      }),
      prisma.agencia.findMany({
        where: { estado: true },
        select: { id: true, nombre: true },
        orderBy: { nombre: 'asc' },
      }),
    ]);

    const total = allVisitas.length;
    const borradores = allVisitas.filter((v) => v.estado === 'borrador').length;
    const emitidos = allVisitas.filter((v) => v.estado === 'emitido').length;
    const cerrados = allVisitas.filter((v) => v.estado === 'cerrado').length;
    const anuladas = allVisitas.filter((v) => v.estado === 'anulado').length;

    const emitidosYCerrados = emitidos + cerrados;
    const tasaCierreFormal =
      emitidosYCerrados > 0 ? Math.round((cerrados / emitidosYCerrados) * 100) : 0;

    const estadosOrder: EstadoVisita[] = ['borrador', 'emitido', 'cerrado', 'anulado'];
    const porEstado = estadosOrder.map((estado) => ({
      estado,
      cantidad: allVisitas.filter((v) => v.estado === estado).length,
    }));

    const porTipo = {
      mantHardware: allVisitas.filter((v) => v.incluye_mant_hardware).length,
      actSoftware: allVisitas.filter((v) => v.incluye_act_software).length,
      revision: allVisitas.filter((v) => v.incluye_revision).length,
      incidencia: allVisitas.filter((v) => v.incluye_incidencia).length,
    };

    // Tendencia mensual real (últimos 6 meses)
    const now = new Date();
    const mesesShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const visitasPorMes: { mes: string; total: number; cerradas: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const ref = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = ref.getFullYear();
      const m = ref.getMonth();
      const label = `${mesesShort[m]} ${String(y).slice(-2)}`;

      const delMes = allVisitas.filter((v) => {
        const fv = new Date(v.fecha_visita);
        return fv.getUTCFullYear() === y && fv.getUTCMonth() === m && v.estado !== 'anulado';
      });

      visitasPorMes.push({
        mes: label,
        total: delMes.length,
        cerradas: delMes.filter((v) => v.estado === 'cerrado').length,
      });
    }

    // Agencias con más días sin mantenimiento preventivo (100% calculado de datos reales)
    const todayMs = now.getTime();
    const agenciasRezagadas = agenciasActivas
      .map((ag) => {
        const visitasAg = allVisitas.filter(
          (v) => v.agencia_id === ag.id && v.estado !== 'anulado'
        );
        const mantPrev = visitasAg.find(
          (v) =>
            (v.estado === 'emitido' || v.estado === 'cerrado') &&
            (v.incluye_mant_hardware || v.incluye_act_software)
        );
        const ultimaVisitaMant = mantPrev
          ? new Date(mantPrev.fecha_visita).toISOString().split('T')[0]
          : null;
        const diasSinMant = mantPrev
          ? Math.max(
              0,
              Math.floor((todayMs - new Date(mantPrev.fecha_visita).getTime()) / (1000 * 60 * 60 * 24))
            )
          : null;

        return {
          agenciaId: ag.id,
          agenciaNombre: ag.nombre,
          ultimaVisitaMant,
          diasSinMant,
          totalVisitas: visitasAg.length,
        };
      })
      .sort((a, b) => {
        if (a.diasSinMant === null && b.diasSinMant === null) return 0;
        if (a.diasSinMant === null) return -1; // Nunca visitadas primero
        if (b.diasSinMant === null) return 1;
        return b.diasSinMant - a.diasSinMant;
      })
      .slice(0, 6);

    return {
      total,
      borradores,
      emitidos,
      cerrados,
      anuladas,
      tasaCierreFormal,
      porEstado,
      porTipo,
      visitasPorMes,
      agenciasRezagadas,
    };
  }
}

export const visitaRepository = new VisitaRepository();
