// src/backend/repositories/incidencia.repository.ts
// Capa de acceso a datos para Incidencias e Histórico 360° de Equipos TI
// Skill: typescript-pro, api-design-principles

import { prisma } from '@/backend/db/prisma';
import {
  Prisma,
  type CategoriaIncidencia,
  type SeveridadIncidencia,
  type EstadoIncidencia,
  type Prioridad,
  type TipoServicio,
} from '@prisma/client';
import type {
  CreateIncidenciaInput,
  UpdateIncidenciaInput,
  EscalarIncidenciaInput,
} from '@/backend/validators/incidencia.validator';
import type {
  EquipoHistorialItem,
  EquipoHistorialResumen,
  IncidenciaMetrics,
} from '@/types/incidencia.types';

const incidenciaInclude = {
  equipo: {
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
  reportado_por: {
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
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
  orden: {
    select: {
      id: true,
      numero_orden: true,
      estado: true,
      prioridad: true,
    },
  },
} as const;

interface HistorialAsignacionRaw {
  id?: string;
  fecha?: string;
  tipo?: string;
  funcionario_nombre?: string;
  cargo_nombre?: string;
  agencia_nombre?: string;
  motivo?: string;
  observaciones?: string;
}

export class IncidenciaRepository {
  async findAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    estado?: EstadoIncidencia;
    severidad?: SeveridadIncidencia;
    categoria?: CategoriaIncidencia;
    equipo_id?: number;
    tecnico_id?: number;
  }) {
    const { page, pageSize, search, estado, severidad, categoria, equipo_id, tecnico_id } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.IncidenciaWhereInput = {};
    if (estado) where.estado = estado;
    if (severidad) where.severidad = severidad;
    if (categoria) where.categoria = categoria;
    if (equipo_id) where.equipo_id = equipo_id;
    if (tecnico_id) where.tecnico_id = tecnico_id;

    if (search) {
      where.OR = [
        { codigo: { contains: search } },
        { titulo: { contains: search } },
        { descripcion: { contains: search } },
        { equipo: { numero_etiqueta: { contains: search } } },
        { equipo: { numero_serie: { contains: search } } },
        { funcionario: { nombre: { contains: search } } },
      ];
    }

    const [incidencias, total] = await Promise.all([
      prisma.incidencia.findMany({
        where,
        include: incidenciaInclude,
        orderBy: [{ fecha_reporte: 'desc' }, { id: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.incidencia.count({ where }),
    ]);

    return {
      incidencias,
      pagination: {
        totalRecords: total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  async findById(id: number) {
    return prisma.incidencia.findUnique({
      where: { id },
      include: incidenciaInclude,
    });
  }

  async create(data: CreateIncidenciaInput & { reportado_por_id: number }) {
    const ultimo = await prisma.incidencia.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const nextNum = (ultimo?.id ?? 0) + 1;
    const codigo = `INC-${String(nextNum).padStart(4, '0')}`;

    const estadoInicial: EstadoIncidencia = data.cerrar ? 'resuelta' : 'abierta';
    const fechaCierre = data.cerrar ? new Date() : null;

    return prisma.incidencia.create({
      data: {
        codigo,
        titulo: data.titulo,
        descripcion: data.descripcion,
        categoria: data.categoria,
        severidad: data.severidad,
        estado: estadoInicial,
        solucion: data.solucion ?? null,
        fecha_cierre: fechaCierre,
        equipo_id: data.equipo_id,
        funcionario_id: data.funcionario_id ?? null,
        reportado_por_id: data.reportado_por_id,
        tecnico_id: data.tecnico_id ?? null,
      },
      include: incidenciaInclude,
    });
  }

  async update(id: number, data: UpdateIncidenciaInput) {
    const existing = await prisma.incidencia.findUnique({ where: { id } });
    if (!existing) return null;

    let nextEstado = data.estado ?? existing.estado;
    let nextFechaCierre = existing.fecha_cierre;

    if (data.cerrar) {
      nextEstado = 'cerrada';
      nextFechaCierre = new Date();
    } else if (data.estado && (data.estado === 'resuelta' || data.estado === 'cerrada')) {
      nextFechaCierre = existing.fecha_cierre ?? new Date();
    } else if (data.estado && (data.estado === 'abierta' || data.estado === 'en_analisis')) {
      nextFechaCierre = null;
    }

    return prisma.incidencia.update({
      where: { id },
      data: {
        ...(data.titulo !== undefined && { titulo: data.titulo }),
        ...(data.descripcion !== undefined && { descripcion: data.descripcion }),
        ...(data.categoria !== undefined && { categoria: data.categoria }),
        ...(data.severidad !== undefined && { severidad: data.severidad }),
        estado: nextEstado,
        ...(data.solucion !== undefined && { solucion: data.solucion }),
        ...(data.tecnico_id !== undefined && { tecnico_id: data.tecnico_id }),
        ...(data.funcionario_id !== undefined && { funcionario_id: data.funcionario_id }),
        fecha_cierre: nextFechaCierre,
      },
      include: incidenciaInclude,
    });
  }

  async delete(id: number) {
    return prisma.incidencia.delete({
      where: { id },
    });
  }

  async escalarAOrden(incidenciaId: number, payload: EscalarIncidenciaInput, recepcionUserId: number) {
    return prisma.$transaction(async (tx) => {
      const inc = await tx.incidencia.findUnique({
        where: { id: incidenciaId },
        include: { equipo: true },
      });

      if (!inc) {
        throw new Error('Incidencia no encontrada');
      }
      if (inc.orden_id) {
        throw new Error('Esta incidencia ya fue escalada a una Orden de Servicio');
      }

      const funcionarioId = inc.funcionario_id ?? inc.equipo.funcionario_id;
      if (!funcionarioId) {
        throw new Error('El equipo o incidencia requiere un funcionario solicitante para generar la orden');
      }

      const ultimaOrden = await tx.orden.findFirst({
        orderBy: { id: 'desc' },
        select: { id: true },
      });
      const nextOrdenNum = (ultimaOrden?.id ?? 0) + 1;
      const numero_orden = `ORD-${new Date().getFullYear()}-${String(nextOrdenNum).padStart(4, '0')}`;

      const mapPrioridad: Record<SeveridadIncidencia, Prioridad> = {
        baja: 'baja',
        media: 'media',
        alta: 'alta',
        critica: 'urgente',
      };

      const prioridadFinal: Prioridad = payload.prioridad ?? mapPrioridad[inc.severidad];
      const tipoServicioFinal: TipoServicio = payload.tipo_servicio ?? 'reparacion';

      const diagnostico = payload.observaciones_adicionales
        ? `[Escalada de ${inc.codigo}] ${inc.titulo}: ${inc.descripcion}\nObservaciones: ${payload.observaciones_adicionales}`
        : `[Escalada de ${inc.codigo}] ${inc.titulo}: ${inc.descripcion}`;

      const nuevaOrden = await tx.orden.create({
        data: {
          numero_orden,
          estado: 'creado',
          tipo_servicio: tipoServicioFinal,
          prioridad: prioridadFinal,
          diagnostico_inicial: diagnostico,
          id_recepcion: recepcionUserId,
          id_tecnico: payload.id_tecnico ?? inc.tecnico_id ?? null,
          id_equipo: inc.equipo_id,
          id_funcionario: funcionarioId,
          especificaciones: JSON.stringify({
            origen_incidencia: inc.codigo,
            categoria_incidencia: inc.categoria,
          }),
        },
      });

      await tx.equipo.update({
        where: { id: inc.equipo_id },
        data: { estado_operativo: 'en_mantenimiento' },
      });

      const updatedIncidencia = await tx.incidencia.update({
        where: { id: incidenciaId },
        data: {
          estado: 'escalada_orden',
          orden_id: nuevaOrden.id,
          tecnico_id: payload.id_tecnico ?? inc.tecnico_id ?? null,
        },
        include: incidenciaInclude,
      });

      return { incidencia: updatedIncidencia, orden: nuevaOrden };
    });
  }

  async getMetrics(): Promise<IncidenciaMetrics> {
    const [
      total,
      abiertas,
      enAnalisis,
      escaladasOrden,
      resueltasOCerradas,
      criticasYAltasAbiertas,
      catGroup,
      sevGroup,
      ultimasIncidencias,
    ] = await Promise.all([
      prisma.incidencia.count(),
      prisma.incidencia.count({ where: { estado: 'abierta' } }),
      prisma.incidencia.count({ where: { estado: 'en_analisis' } }),
      prisma.incidencia.count({ where: { estado: 'escalada_orden' } }),
      prisma.incidencia.count({ where: { estado: { in: ['resuelta', 'cerrada'] } } }),
      prisma.incidencia.count({
        where: {
          estado: { in: ['abierta', 'en_analisis'] },
          severidad: { in: ['alta', 'critica'] },
        },
      }),
      prisma.incidencia.groupBy({
        by: ['categoria'],
        _count: { categoria: true },
      }),
      prisma.incidencia.groupBy({
        by: ['severidad'],
        _count: { severidad: true },
      }),
      prisma.incidencia.findMany({
        select: { fecha_reporte: true, estado: true },
        orderBy: { fecha_reporte: 'desc' },
        take: 300,
      }),
    ]);

    // Agrupar últimos 6 meses reales
    const mesesMap = new Map<string, { cantidad: number; resueltas: number }>();
    const ahora = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      const label = d.toLocaleDateString('es-BO', { month: 'short', year: '2-digit' });
      mesesMap.set(label, { cantidad: 0, resueltas: 0 });
    }

    for (const item of ultimasIncidencias) {
      const d = new Date(item.fecha_reporte);
      const label = d.toLocaleDateString('es-BO', { month: 'short', year: '2-digit' });
      const bucket = mesesMap.get(label);
      if (bucket) {
        bucket.cantidad += 1;
        if (item.estado === 'resuelta' || item.estado === 'cerrada' || item.estado === 'escalada_orden') {
          bucket.resueltas += 1;
        }
      }
    }

    return {
      total,
      abiertas,
      enAnalisis,
      escaladasOrden,
      resueltasOCerradas,
      criticasYAltasAbiertas,
      porCategoria: catGroup.map((c) => ({
        categoria: c.categoria,
        cantidad: c._count.categoria,
      })),
      porSeveridad: sevGroup.map((s) => ({
        severidad: s.severidad,
        cantidad: s._count.severidad,
      })),
      tendenciaMensual: Array.from(mesesMap.entries()).map(([mes, vals]) => ({
        mes,
        cantidad: vals.cantidad,
        resueltas: vals.resueltas,
      })),
    };
  }

  async getEquipoHistorialCompleto(equipoId: number): Promise<EquipoHistorialResumen | null> {
    const equipo = await prisma.equipo.findUnique({
      where: { id: equipoId },
      include: {
        marca: true,
        modelo: true,
        tipo_equipo: true,
        funcionario: {
          include: {
            cargo: true,
            agencia: {
              include: { sucursal: true },
            },
          },
        },
        ordenes: {
          include: {
            recepcionista: { select: { id: true, name: true } },
            tecnico: { select: { id: true, name: true } },
            funcionario: {
              include: { agencia: true },
            },
            informe: {
              include: {
                tecnico: { select: { id: true, name: true } },
                agencia: true,
              },
            },
          },
          orderBy: { fecha: 'desc' },
        },
        incidencias: {
          include: {
            funcionario: { include: { agencia: true } },
            reportado_por: { select: { id: true, name: true } },
            tecnico: { select: { id: true, name: true } },
            orden: { select: { numero_orden: true } },
          },
          orderBy: { fecha_reporte: 'desc' },
        },
        bitacorasOrigen: {
          include: {
            equipo_destino: {
              include: { marca: true, modelo: true, tipo_equipo: true },
            },
            funcionario: { include: { agencia: true } },
            tecnico: { select: { id: true, name: true } },
            registrado_por: { select: { id: true, name: true } },
          },
          orderBy: { fecha_evento: 'desc' },
        },
        bitacorasDestino: {
          include: {
            equipo: {
              include: { marca: true, modelo: true, tipo_equipo: true },
            },
            funcionario: { include: { agencia: true } },
            tecnico: { select: { id: true, name: true } },
            registrado_por: { select: { id: true, name: true } },
          },
          orderBy: { fecha_evento: 'desc' },
        },
        telemetrias: {
          orderBy: { fecha_escaneo: 'desc' },
          take: 15,
        },
      },
    });

    if (!equipo) return null;

    const eventos: EquipoHistorialItem[] = [];
    let countAsignaciones = 0;
    let countOrdenes = 0;
    let countInformes = 0;
    let countIncidencias = 0;
    let countBitacora = 0;
    let countTelemetria = 0;

    // 1. Asignaciones desde especificaciones.historial_asignaciones + registro base
    let historialRaw: HistorialAsignacionRaw[] = [];
    if (equipo.especificaciones) {
      try {
        const parsed =
          typeof equipo.especificaciones === 'string'
            ? JSON.parse(equipo.especificaciones)
            : (equipo.especificaciones as Record<string, unknown>);
        if (parsed && Array.isArray(parsed.historial_asignaciones)) {
          historialRaw = parsed.historial_asignaciones as HistorialAsignacionRaw[];
        }
      } catch {
        historialRaw = [];
      }
    }

    if (historialRaw.length === 0) {
      if (equipo.fecha_ingreso) {
        countAsignaciones++;
        eventos.push({
          id: `asig-ingreso-${equipo.id}`,
          fuente: 'asignacion',
          fecha: new Date(equipo.fecha_ingreso).toISOString(),
          titulo: 'Ingreso de Activo al Inventario',
          descripcion: equipo.observaciones || 'Registro inicial de activo en sistema institucional',
          subtipo: 'ingreso_nuevo',
          estado: 'registrado',
        });
      }
      if (equipo.funcionario) {
        countAsignaciones++;
        eventos.push({
          id: `asig-actual-${equipo.id}`,
          fuente: 'asignacion',
          fecha: new Date(equipo.updatedAt).toISOString(),
          titulo: `Asignación de Custodia a ${equipo.funcionario.nombre}`,
          descripcion: 'Custodio vigente registrado en ficha de inventario',
          subtipo: 'asignacion',
          estado: 'vigente',
          funcionario: equipo.funcionario.nombre,
          agencia: equipo.funcionario.agencia?.nombre ?? undefined,
        });
      }
    } else {
      for (const h of historialRaw) {
        countAsignaciones++;
        eventos.push({
          id: `asig-${h.id ?? countAsignaciones}`,
          fuente: 'asignacion',
          fecha: h.fecha ? new Date(h.fecha).toISOString() : new Date(equipo.createdAt).toISOString(),
          titulo:
            h.tipo === 'devolucion_almacen'
              ? 'Devolución a Almacén TI'
              : h.tipo === 'reasignacion'
              ? `Reasignación de Custodia${h.funcionario_nombre ? `: ${h.funcionario_nombre}` : ''}`
              : h.tipo === 'ingreso_nuevo'
              ? 'Ingreso Inicial de Activo'
              : `Asignación de Equipo${h.funcionario_nombre ? `: ${h.funcionario_nombre}` : ''}`,
          descripcion: h.observaciones || h.motivo || 'Movimiento de custodia registrado',
          subtipo: h.tipo,
          estado: h.tipo,
          funcionario: h.funcionario_nombre,
          agencia: h.agencia_nombre,
        });
      }
    }

    // 2. Órdenes de Servicio & 3. Informes Técnicos
    for (const ord of equipo.ordenes) {
      countOrdenes++;
      eventos.push({
        id: `orden-${ord.id}`,
        fuente: 'orden',
        fecha: new Date(ord.fecha).toISOString(),
        codigo_referencia: ord.numero_orden,
        titulo: `Orden de Servicio (${ord.tipo_servicio.replace(/_/g, ' ')})`,
        descripcion: ord.diagnostico_inicial || 'Orden técnica registrada para atención en soporte TI',
        subtipo: ord.tipo_servicio,
        estado: ord.estado,
        responsable: ord.tecnico?.name ?? ord.recepcionista.name,
        funcionario: ord.funcionario?.nombre,
        agencia: ord.funcionario?.agencia?.nombre ?? undefined,
        detalles_extra: {
          prioridad: ord.prioridad,
        },
      });

      if (ord.informe) {
        countInformes++;
        eventos.push({
          id: `informe-${ord.informe.id}`,
          fuente: 'informe',
          fecha: new Date(ord.informe.fecha).toISOString(),
          codigo_referencia: ord.numero_orden,
          titulo: `Informe Técnico: ${ord.informe.titulo}`,
          descripcion:
            ord.informe.solucion_aplicada ||
            ord.informe.diagnostico_final ||
            ord.informe.descripcion ||
            'Informe técnico emitido',
          subtipo: ord.informe.tipo_informe,
          estado: 'emitido',
          responsable: ord.informe.tecnico.name,
          agencia: ord.informe.agencia?.nombre ?? ord.funcionario?.agencia?.nombre ?? undefined,
          detalles_extra: {
            diagnostico_final: ord.informe.diagnostico_final,
            solucion_aplicada: ord.informe.solucion_aplicada,
          },
        });
      }
    }

    // 4. Incidencias
    for (const inc of equipo.incidencias) {
      countIncidencias++;
      eventos.push({
        id: `inc-${inc.id}`,
        fuente: 'incidencia',
        fecha: new Date(inc.fecha_reporte).toISOString(),
        codigo_referencia: inc.codigo,
        titulo: `Incidencia (${inc.severidad.toUpperCase()}): ${inc.titulo}`,
        descripcion: inc.solucion
          ? `${inc.descripcion}\nSolución: ${inc.solucion}`
          : inc.descripcion,
        subtipo: inc.categoria,
        estado: inc.estado,
        responsable: inc.tecnico?.name ?? inc.reportado_por.name,
        funcionario: inc.funcionario?.nombre,
        agencia: inc.funcionario?.agencia?.nombre ?? undefined,
        detalles_extra: {
          severidad: inc.severidad,
          orden_vinculada: inc.orden?.numero_orden ?? null,
        },
      });
    }

    // 5. Bitácora Técnica (Origen y Destino)
    for (const bit of equipo.bitacorasOrigen) {
      countBitacora++;
      const destLabel = bit.equipo_destino
        ? `${bit.equipo_destino.numero_etiqueta} (${bit.equipo_destino.marca.nombre} ${bit.equipo_destino.modelo.nombre})`
        : undefined;

      eventos.push({
        id: `bit-orig-${bit.id}`,
        fuente: 'bitacora',
        fecha: new Date(bit.fecha_evento).toISOString(),
        codigo_referencia: bit.codigo,
        titulo: bit.titulo,
        descripcion: bit.observaciones
          ? `${bit.descripcion}\nObs: ${bit.observaciones}`
          : bit.descripcion,
        subtipo: bit.tipo_evento,
        estado: bit.estado,
        responsable: bit.tecnico?.name ?? bit.registrado_por.name,
        funcionario: bit.funcionario?.nombre,
        agencia: bit.funcionario?.agencia?.nombre ?? undefined,
        equipo_relacionado: destLabel ? `Hacia: ${destLabel}` : undefined,
        componente: bit.componente ?? undefined,
      });
    }

    for (const bit of equipo.bitacorasDestino) {
      countBitacora++;
      const origLabel = `${bit.equipo.numero_etiqueta} (${bit.equipo.marca.nombre} ${bit.equipo.modelo.nombre})`;
      eventos.push({
        id: `bit-dest-${bit.id}`,
        fuente: 'bitacora',
        fecha: new Date(bit.fecha_evento).toISOString(),
        codigo_referencia: bit.codigo,
        titulo: `Recepción de Pieza / Trasvase: ${bit.titulo}`,
        descripcion: bit.descripcion,
        subtipo: bit.tipo_evento,
        estado: bit.estado,
        responsable: bit.tecnico?.name ?? bit.registrado_por.name,
        funcionario: bit.funcionario?.nombre,
        equipo_relacionado: `Desde: ${origLabel}`,
        componente: bit.componente ?? undefined,
      });
    }

    // 6. Alertas de Telemetría (solo las que tengan alertas o cambios relevantes)
    for (const tel of equipo.telemetrias) {
      if (!tel.cumplimiento_ok || (tel.alertas_json && tel.alertas_json !== '[]')) {
        countTelemetria++;
        eventos.push({
          id: `tel-${tel.id}`,
          fuente: 'telemetria',
          fecha: new Date(tel.fecha_escaneo).toISOString(),
          titulo: `Alerta de Agente Arkora (${tel.hostname})`,
          descripcion: `RAM: ${tel.ram_total_gb} GB · CPU: ${tel.cpu_modelo ?? 'Detectado'} · IP: ${tel.ip_local ?? 'N/A'}`,
          subtipo: 'alerta_agente',
          estado: tel.cumplimiento_ok ? 'ok' : 'alerta',
        });
      }
    }

    eventos.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

    return {
      equipo: {
        id: equipo.id,
        numero_etiqueta: equipo.numero_etiqueta,
        numero_serie: equipo.numero_serie,
        imagen: equipo.imagen,
        estado_operativo: equipo.estado_operativo,
        fecha_ingreso: equipo.fecha_ingreso,
        observaciones: equipo.observaciones,
        marca: equipo.marca,
        modelo: equipo.modelo,
        tipo_equipo: equipo.tipo_equipo,
        funcionario: equipo.funcionario,
      },
      contadores: {
        total: eventos.length,
        asignaciones: countAsignaciones,
        ordenes: countOrdenes,
        informes: countInformes,
        incidencias: countIncidencias,
        bitacora: countBitacora,
        telemetria: countTelemetria,
      },
      eventos,
    };
  }
}

export const incidenciaRepository = new IncidenciaRepository();
