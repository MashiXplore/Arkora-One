// src/backend/repositories/bitacora.repository.ts
// Capa de acceso a datos para Bitácora Técnica y Movimientos Internos
// Skill: typescript-pro, api-design-principles

import { prisma } from '@/backend/db/prisma';
import { Prisma, type TipoEventoBitacora, type EstadoBitacora } from '@prisma/client';
import type { CreateBitacoraInput, UpdateBitacoraInput } from '@/backend/validators/bitacora.validator';
import type { BitacoraMetrics } from '@/types/bitacora.types';

const bitacoraInclude = {
  equipo: {
    include: {
      marca: true,
      modelo: true,
      tipo_equipo: true,
    },
  },
  equipo_destino: {
    include: {
      marca: true,
      modelo: true,
      tipo_equipo: true,
    },
  },
  funcionario: {
    include: {
      cargo: true,
      agencia: true,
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
  registrado_por: {
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
    },
  },
} as const;

export class BitacoraRepository {
  async findAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    tipo_evento?: TipoEventoBitacora;
    estado?: EstadoBitacora;
    equipo_id?: number;
    tecnico_id?: number;
  }) {
    const { page, pageSize, search, tipo_evento, estado, equipo_id, tecnico_id } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.BitacoraEventoWhereInput = {};
    if (tipo_evento) where.tipo_evento = tipo_evento;
    if (estado) where.estado = estado;
    if (tecnico_id) where.tecnico_id = tecnico_id;
    if (equipo_id) {
      where.OR = [{ equipo_id }, { equipo_destino_id: equipo_id }];
    }

    if (search) {
      const searchOr: Prisma.BitacoraEventoWhereInput[] = [
        { codigo: { contains: search } },
        { titulo: { contains: search } },
        { descripcion: { contains: search } },
        { componente: { contains: search } },
        { equipo: { numero_etiqueta: { contains: search } } },
        { equipo_destino: { numero_etiqueta: { contains: search } } },
        { funcionario: { nombre: { contains: search } } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchOr }];
        delete where.OR;
      } else {
        where.OR = searchOr;
      }
    }

    const [eventos, total] = await Promise.all([
      prisma.bitacoraEvento.findMany({
        where,
        include: bitacoraInclude,
        orderBy: [{ fecha_evento: 'desc' }, { id: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.bitacoraEvento.count({ where }),
    ]);

    return {
      eventos,
      pagination: {
        totalRecords: total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  async findById(id: number) {
    return prisma.bitacoraEvento.findUnique({
      where: { id },
      include: bitacoraInclude,
    });
  }

  async create(data: CreateBitacoraInput & { registrado_por_id: number }) {
    const ultimo = await prisma.bitacoraEvento.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const nextNum = (ultimo?.id ?? 0) + 1;
    const codigo = `BIT-${String(nextNum).padStart(4, '0')}`;

    const defaultEstadoMap: Record<TipoEventoBitacora, EstadoBitacora> = {
      prestamo: 'prestado',
      laboratorio: 'en_laboratorio',
      recepcion_tecnico: 'activo',
      trasvase_pieza: 'finalizado',
      cambio_repuesto: 'finalizado',
      observacion: 'finalizado',
    };

    const estadoFinal = data.estado ?? defaultEstadoMap[data.tipo_evento];

    return prisma.bitacoraEvento.create({
      data: {
        codigo,
        tipo_evento: data.tipo_evento,
        estado: estadoFinal,
        titulo: data.titulo,
        descripcion: data.descripcion,
        componente: data.componente ?? null,
        observaciones: data.observaciones ?? null,
        fecha_evento: data.fecha_evento ?? new Date(),
        fecha_retorno_estimada: data.fecha_retorno_estimada ?? null,
        equipo_id: data.equipo_id,
        equipo_destino_id: data.equipo_destino_id ?? null,
        funcionario_id: data.funcionario_id ?? null,
        tecnico_id: data.tecnico_id ?? null,
        registrado_por_id: data.registrado_por_id,
      },
      include: bitacoraInclude,
    });
  }

  async update(id: number, data: UpdateBitacoraInput) {
    const existing = await prisma.bitacoraEvento.findUnique({ where: { id } });
    if (!existing) return null;

    let nextEstado = data.estado ?? existing.estado;
    let nextFechaRetorno = data.fecha_retorno_real !== undefined ? data.fecha_retorno_real : existing.fecha_retorno_real;

    if (data.marcar_devuelto) {
      nextEstado = 'devuelto';
      nextFechaRetorno = new Date();
    } else if (data.marcar_finalizado) {
      nextEstado = 'finalizado';
      nextFechaRetorno = nextFechaRetorno ?? new Date();
    } else if (data.estado === 'devuelto' || data.estado === 'finalizado') {
      nextFechaRetorno = nextFechaRetorno ?? new Date();
    }

    return prisma.bitacoraEvento.update({
      where: { id },
      data: {
        ...(data.tipo_evento !== undefined && { tipo_evento: data.tipo_evento }),
        estado: nextEstado,
        ...(data.titulo !== undefined && { titulo: data.titulo }),
        ...(data.descripcion !== undefined && { descripcion: data.descripcion }),
        ...(data.componente !== undefined && { componente: data.componente }),
        ...(data.observaciones !== undefined && { observaciones: data.observaciones }),
        ...(data.fecha_retorno_estimada !== undefined && {
          fecha_retorno_estimada: data.fecha_retorno_estimada,
        }),
        fecha_retorno_real: nextFechaRetorno,
        ...(data.equipo_destino_id !== undefined && { equipo_destino_id: data.equipo_destino_id }),
        ...(data.funcionario_id !== undefined && { funcionario_id: data.funcionario_id }),
        ...(data.tecnico_id !== undefined && { tecnico_id: data.tecnico_id }),
      },
      include: bitacoraInclude,
    });
  }

  async delete(id: number) {
    return prisma.bitacoraEvento.delete({
      where: { id },
    });
  }

  async getMetrics(): Promise<BitacoraMetrics> {
    const [
      total,
      prestamosActivos,
      prestamosDevueltos,
      enLaboratorio,
      trasvasesPieza,
      recepcionesTecnico,
      tipoGroup,
      estadoGroup,
      ultimosEventos,
    ] = await Promise.all([
      prisma.bitacoraEvento.count(),
      prisma.bitacoraEvento.count({ where: { estado: 'prestado' } }),
      prisma.bitacoraEvento.count({ where: { estado: 'devuelto' } }),
      prisma.bitacoraEvento.count({ where: { estado: 'en_laboratorio' } }),
      prisma.bitacoraEvento.count({ where: { tipo_evento: 'trasvase_pieza' } }),
      prisma.bitacoraEvento.count({ where: { tipo_evento: 'recepcion_tecnico' } }),
      prisma.bitacoraEvento.groupBy({
        by: ['tipo_evento'],
        _count: { tipo_evento: true },
      }),
      prisma.bitacoraEvento.groupBy({
        by: ['estado'],
        _count: { estado: true },
      }),
      prisma.bitacoraEvento.findMany({
        select: { fecha_evento: true },
        orderBy: { fecha_evento: 'desc' },
        take: 250,
      }),
    ]);

    const diasMap = new Map<string, number>();
    const hoy = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
      const label = d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short' });
      diasMap.set(label, 0);
    }

    for (const ev of ultimosEventos) {
      const d = new Date(ev.fecha_evento);
      const label = d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short' });
      if (diasMap.has(label)) {
        diasMap.set(label, (diasMap.get(label) ?? 0) + 1);
      }
    }

    return {
      total,
      prestamosActivos,
      prestamosDevueltos,
      enLaboratorio,
      trasvasesPieza,
      recepcionesTecnico,
      porTipoEvento: tipoGroup.map((t) => ({
        tipo_evento: t.tipo_evento,
        cantidad: t._count.tipo_evento,
      })),
      porEstado: estadoGroup.map((e) => ({
        estado: e.estado,
        cantidad: e._count.estado,
      })),
      actividadReciente7Dias: Array.from(diasMap.entries()).map(([fecha, cantidad]) => ({
        fecha,
        cantidad,
      })),
    };
  }
}

export const bitacoraRepository = new BitacoraRepository();
