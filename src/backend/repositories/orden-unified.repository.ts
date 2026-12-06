// src/backend/repositories/orden-unified.repository.ts
// Repositorio unificado para listar y medir en una sola vista:
// Órdenes de Servicio Técnico + Asignaciones y Custodia + Bitácora Técnica Interna
// Skill: typescript-pro, api-design-principles

import { prisma } from '@/backend/db/prisma';
import type {
  CategoriaOperacionOrden,
  OrdenUnifiedMetrics,
  OrdenWithRelations,
  Prioridad,
  TipoServicio,
  UnifiedOperacionItem,
} from '@/types/orden.types';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { BitacoraEventoWithRelations, TipoEventoBitacora } from '@/types/bitacora.types';

interface StoredAsignacionMovimiento {
  id?: string;
  fecha?: string;
  tipo?: 'ingreso_nuevo' | 'asignacion' | 'reasignacion' | 'devolucion_almacen';
  funcionario_nombre?: string;
  cargo_nombre?: string;
  agencia_nombre?: string;
  motivo?: string;
  observaciones?: string;
}

const SERVICIO_LABELS: Record<TipoServicio, string> = {
  reparacion: 'Reparación',
  mantenimiento_preventivo: 'Mant. Preventivo',
  mantenimiento_correctivo: 'Mant. Correctivo',
  diagnostico: 'Diagnóstico',
  instalacion: 'Instalación',
};

const BITACORA_LABELS: Record<TipoEventoBitacora, string> = {
  recepcion_tecnico: 'Recepción a Técnico',
  laboratorio: 'En Laboratorio',
  prestamo: 'Préstamo Temporal',
  trasvase_pieza: 'Trasvase de Pieza',
  cambio_repuesto: 'Cambio Repuesto',
  observacion: 'Observación Técnica',
};

const ASIGNACION_LABELS: Record<string, string> = {
  asignacion: 'Asignación',
  reasignacion: 'Reasignación',
  devolucion_almacen: 'Devolución a Almacén',
  ingreso_nuevo: 'Ingreso de Activo',
};

function safeParseJson(raw: string | null | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function toIsoDate(val: Date | string | null | undefined): string {
  if (!val) return new Date(0).toISOString();
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
}

export const ordenUnifiedRepository = {
  async findUnified(params: {
    page: number;
    pageSize: number;
    search?: string;
    categoria?: CategoriaOperacionOrden;
    subtipo?: string;
    estado?: string;
    prioridad?: Prioridad;
  }): Promise<{
    items: UnifiedOperacionItem[];
    pagination: {
      page: number;
      pageSize: number;
      totalRecords: number;
      totalPages: number;
    };
  }> {
    const { page, pageSize, search, categoria, subtipo, estado, prioridad } = params;

    const loadServicios = !categoria || categoria === 'servicio';
    const loadAsignaciones = !categoria || categoria === 'asignacion';
    const loadBitacora = !categoria || categoria === 'bitacora';

    const [ordenesRaw, equiposRaw, bitacorasRaw] = await Promise.all([
      loadServicios
        ? prisma.orden.findMany({
            include: {
              recepcionista: {
                select: { id: true, name: true, username: true, email: true },
              },
              tecnico: {
                select: { id: true, name: true, username: true, email: true },
              },
              equipo: {
                include: { marca: true, modelo: true, tipo_equipo: true },
              },
              funcionario: {
                include: {
                  cargo: true,
                  agencia: { include: { sucursal: true } },
                },
              },
              informe: true,
            },
            orderBy: { fecha: 'desc' },
          })
        : Promise.resolve([]),

      loadAsignaciones
        ? prisma.equipo.findMany({
            include: {
              tipo_equipo: true,
              marca: true,
              modelo: true,
              funcionario: {
                include: {
                  cargo: true,
                  agencia: { include: { sucursal: true } },
                },
              },
            },
            orderBy: { updatedAt: 'desc' },
          })
        : Promise.resolve([]),

      loadBitacora
        ? prisma.bitacoraEvento.findMany({
            include: {
              equipo: { include: { marca: true, modelo: true, tipo_equipo: true } },
              equipo_destino: { include: { marca: true, modelo: true, tipo_equipo: true } },
              funcionario: { include: { cargo: true, agencia: true } },
              tecnico: { select: { id: true, name: true, username: true, email: true } },
              registrado_por: { select: { id: true, name: true, username: true, email: true } },
            },
            orderBy: [{ fecha_evento: 'desc' }, { id: 'desc' }],
          })
        : Promise.resolve([]),
    ]);

    const unified: UnifiedOperacionItem[] = [];

    // 1. Órdenes de Servicio Técnico
    for (const ord of ordenesRaw) {
      const specs = safeParseJson(ord.especificaciones);
      const customTipo =
        typeof specs?.tipo_servicio_personalizado === 'string' &&
        specs.tipo_servicio_personalizado.trim()
          ? specs.tipo_servicio_personalizado.trim()
          : null;
      const obsArr = Array.isArray(specs?.observaciones)
        ? specs.observaciones.map((o) => String(o)).join(' · ')
        : null;

      unified.push({
        id: `ord-${ord.id}`,
        uid: `ord-${ord.id}`,
        categoria: 'servicio',
        codigo: ord.numero_orden,
        fecha: toIsoDate(ord.fecha),
        subtipo: ord.tipo_servicio,
        subtipoLabel: customTipo || SERVICIO_LABELS[ord.tipo_servicio],
        estado: ord.estado,
        prioridad: ord.prioridad,
        titulo: customTipo || SERVICIO_LABELS[ord.tipo_servicio],
        detalle: ord.diagnostico_inicial || null,
        observaciones: obsArr,
        equipo: {
          id: ord.equipo.id,
          numero_etiqueta: ord.equipo.numero_etiqueta,
          numero_serie: ord.equipo.numero_serie,
          imagen: ord.equipo.imagen,
          estado_operativo: ord.equipo.estado_operativo,
          marca: { id: ord.equipo.marca.id, nombre: ord.equipo.marca.nombre },
          modelo: { id: ord.equipo.modelo.id, nombre: ord.equipo.modelo.nombre },
          tipo_equipo: { id: ord.equipo.tipo_equipo.id, nombre: ord.equipo.tipo_equipo.nombre },
        },
        funcionario: {
          id: ord.funcionario.id,
          nombre: ord.funcionario.nombre,
          cargo: ord.funcionario.cargo?.nombre ?? null,
          departamento_area: ord.funcionario.departamento_area ?? null,
          agencia: ord.funcionario.agencia?.nombre ?? null,
        },
        tecnico: ord.tecnico ? { id: ord.tecnico.id, name: ord.tecnico.name } : null,
        ordenOriginal: ord as unknown as OrdenWithRelations,
      });
    }

    // 2. Asignaciones y Custodia (historial de movimientos + asignaciones vigentes sin historial)
    for (const eq of equiposRaw) {
      const specs = safeParseJson(eq.especificaciones);
      const historial = Array.isArray(specs?.historial_asignaciones)
        ? (specs.historial_asignaciones as StoredAsignacionMovimiento[])
        : [];

      const relevantMovs = historial.filter(
        (m) =>
          m.tipo === 'asignacion' ||
          m.tipo === 'reasignacion' ||
          m.tipo === 'devolucion_almacen'
      );

      const equipoSummary = {
        id: eq.id,
        numero_etiqueta: eq.numero_etiqueta,
        numero_serie: eq.numero_serie,
        imagen: eq.imagen,
        estado_operativo: eq.estado_operativo,
        marca: { id: eq.marca.id, nombre: eq.marca.nombre },
        modelo: { id: eq.modelo.id, nombre: eq.modelo.nombre },
        tipo_equipo: { id: eq.tipo_equipo.id, nombre: eq.tipo_equipo.nombre },
      };

      if (relevantMovs.length > 0) {
        relevantMovs.forEach((mov, idx) => {
          const movTipo = mov.tipo || 'asignacion';
          const isDevolucion = movTipo === 'devolucion_almacen';
          const seqSuffix = String(idx + 1).padStart(2, '0');
          const codigo = `ASG-${String(eq.id).padStart(3, '0')}-${seqSuffix}`;

          unified.push({
            id: `asg-${eq.id}-${mov.id || idx}`,
            uid: `asg-${eq.id}-${mov.id || idx}`,
            categoria: 'asignacion',
            codigo,
            fecha: toIsoDate(mov.fecha || eq.updatedAt),
            subtipo: movTipo,
            subtipoLabel: ASIGNACION_LABELS[movTipo] || 'Asignación',
            estado: isDevolucion ? 'devuelto' : 'asignado',
            prioridad: null,
            titulo: ASIGNACION_LABELS[movTipo] || 'Asignación de Equipo',
            detalle: mov.motivo || 'Movimiento de custodia institucional',
            observaciones: mov.observaciones || null,
            equipo: equipoSummary,
            funcionario: mov.funcionario_nombre
              ? {
                  id: !isDevolucion ? eq.funcionario_id : null,
                  nombre: mov.funcionario_nombre,
                  cargo: mov.cargo_nombre ?? null,
                  agencia: mov.agencia_nombre ?? null,
                }
              : eq.funcionario
                ? {
                    id: eq.funcionario.id,
                    nombre: eq.funcionario.nombre,
                    cargo: eq.funcionario.cargo?.nombre ?? null,
                    departamento_area: eq.funcionario.departamento_area ?? null,
                    agencia: eq.funcionario.agencia?.nombre ?? null,
                  }
                : null,
            tecnico: null,
            equipoOriginal: eq as unknown as EquipoWithRelations,
          });
        });
      } else if (eq.funcionario) {
        // Equipo asignado antes del registro estructurado en historial_asignaciones
        unified.push({
          id: `asg-${eq.id}-vigente`,
          uid: `asg-${eq.id}-vigente`,
          categoria: 'asignacion',
          codigo: `ASG-${String(eq.id).padStart(4, '0')}`,
          fecha: toIsoDate(eq.fecha_ingreso || eq.updatedAt),
          subtipo: 'asignacion',
          subtipoLabel: 'Asignación',
          estado: 'asignado',
          prioridad: null,
          titulo: 'Custodia Activa',
          detalle: eq.observaciones || 'Equipo asignado a funcionario',
          observaciones: eq.observaciones || null,
          equipo: equipoSummary,
          funcionario: {
            id: eq.funcionario.id,
            nombre: eq.funcionario.nombre,
            cargo: eq.funcionario.cargo?.nombre ?? null,
            departamento_area: eq.funcionario.departamento_area ?? null,
            agencia: eq.funcionario.agencia?.nombre ?? null,
          },
          tecnico: null,
          equipoOriginal: eq as unknown as EquipoWithRelations,
        });
      }
    }

    // 3. Bitácora Técnica Interna
    for (const bit of bitacorasRaw) {
      unified.push({
        id: `bit-${bit.id}`,
        uid: `bit-${bit.id}`,
        categoria: 'bitacora',
        codigo: bit.codigo,
        fecha: toIsoDate(bit.fecha_evento),
        subtipo: bit.tipo_evento,
        subtipoLabel: BITACORA_LABELS[bit.tipo_evento],
        estado: bit.estado,
        prioridad: null,
        titulo: bit.titulo,
        detalle: bit.descripcion,
        componente: bit.componente,
        observaciones: bit.observaciones,
        equipo: {
          id: bit.equipo.id,
          numero_etiqueta: bit.equipo.numero_etiqueta,
          numero_serie: bit.equipo.numero_serie,
          imagen: bit.equipo.imagen,
          estado_operativo: bit.equipo.estado_operativo,
          marca: { id: bit.equipo.marca.id, nombre: bit.equipo.marca.nombre },
          modelo: { id: bit.equipo.modelo.id, nombre: bit.equipo.modelo.nombre },
          tipo_equipo: { id: bit.equipo.tipo_equipo.id, nombre: bit.equipo.tipo_equipo.nombre },
        },
        equipoDestino: bit.equipo_destino
          ? {
              id: bit.equipo_destino.id,
              numero_etiqueta: bit.equipo_destino.numero_etiqueta,
              numero_serie: bit.equipo_destino.numero_serie,
              imagen: bit.equipo_destino.imagen,
              estado_operativo: bit.equipo_destino.estado_operativo,
              marca: {
                id: bit.equipo_destino.marca.id,
                nombre: bit.equipo_destino.marca.nombre,
              },
              modelo: {
                id: bit.equipo_destino.modelo.id,
                nombre: bit.equipo_destino.modelo.nombre,
              },
              tipo_equipo: {
                id: bit.equipo_destino.tipo_equipo.id,
                nombre: bit.equipo_destino.tipo_equipo.nombre,
              },
            }
          : null,
        funcionario: bit.funcionario
          ? {
              id: bit.funcionario.id,
              nombre: bit.funcionario.nombre,
              cargo: bit.funcionario.cargo?.nombre ?? null,
              departamento_area: bit.funcionario.departamento_area ?? null,
              agencia: bit.funcionario.agencia?.nombre ?? null,
            }
          : null,
        tecnico: bit.tecnico
          ? { id: bit.tecnico.id, name: bit.tecnico.name }
          : { id: bit.registrado_por.id, name: bit.registrado_por.name },
        bitacoraOriginal: bit as unknown as BitacoraEventoWithRelations,
      });
    }

    // Filtrado unificado
    const q = search?.trim().toLowerCase() ?? '';
    const filtered = unified.filter((item) => {
      if (subtipo && item.subtipo !== subtipo) return false;
      if (estado && item.estado !== estado) return false;
      if (prioridad && item.prioridad !== prioridad) return false;

      if (q) {
        const haystack = [
          item.codigo,
          item.subtipoLabel,
          item.titulo,
          item.detalle ?? '',
          item.componente ?? '',
          item.observaciones ?? '',
          item.equipo.numero_etiqueta,
          item.equipo.numero_serie ?? '',
          item.equipo.marca.nombre,
          item.equipo.modelo.nombre,
          item.equipoDestino?.numero_etiqueta ?? '',
          item.funcionario?.nombre ?? '',
          item.funcionario?.agencia ?? '',
          item.tecnico?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // Orden cronológico descendente
    filtered.sort((a, b) => {
      const diff = new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
      if (diff !== 0) return diff;
      return b.uid.localeCompare(a.uid);
    });

    const totalRecords = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return {
      items,
      pagination: {
        page: safePage,
        pageSize,
        totalRecords,
        totalPages,
      },
    };
  },

  async getUnifiedMetrics(): Promise<OrdenUnifiedMetrics> {
    const [
      totalServicios,
      creado,
      enProceso,
      finalizado,
      entregado,
      conInforme,
      equiposAsignados,
      equiposDisponibles,
      totalBitacora,
      prestamosActivos,
      enLaboratorio,
      trasvasesPieza,
      prioridadGroups,
      tecnicosWithCounts,
    ] = await Promise.all([
      prisma.orden.count(),
      prisma.orden.count({ where: { estado: 'creado' } }),
      prisma.orden.count({ where: { estado: 'en_proceso' } }),
      prisma.orden.count({ where: { estado: 'finalizado' } }),
      prisma.orden.count({ where: { estado: 'entregado' } }),
      prisma.orden.count({ where: { informe: { isNot: null } } }),
      prisma.equipo.count({ where: { funcionario_id: { not: null } } }),
      prisma.equipo.count({ where: { funcionario_id: null } }),
      prisma.bitacoraEvento.count(),
      prisma.bitacoraEvento.count({ where: { estado: 'prestado' } }),
      prisma.bitacoraEvento.count({ where: { estado: 'en_laboratorio' } }),
      prisma.bitacoraEvento.count({ where: { tipo_evento: 'trasvase_pieza' } }),
      prisma.orden.groupBy({
        by: ['prioridad'],
        _count: { id: true },
        orderBy: { prioridad: 'asc' },
      }),
      prisma.user.findMany({
        where: {
          role: {
            name: { in: ['Técnico', 'tecnico', 'Administrador'] },
          },
        },
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              ordenesAsignadas: true,
              bitacorasTecnico: true,
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    const serviciosAbiertos = creado + enProceso;
    const serviciosResueltos = finalizado + entregado;
    const totalOperaciones = totalServicios + equiposAsignados + totalBitacora;

    const byFlujo = [
      { name: 'Servicios Técnicos', count: totalServicios, color: '#0078d4' },
      { name: 'Equipos en Custodia', count: equiposAsignados, color: '#107c10' },
      { name: 'Préstamos Activos', count: prestamosActivos, color: '#8764b8' },
      { name: 'En Laboratorio TI', count: enLaboratorio, color: '#d83b01' },
      { name: 'Trasvases de Piezas', count: trasvasesPieza, color: '#ba1a1a' },
    ];

    const byPrioridad = prioridadGroups.map((p) => {
      const count = (p as unknown as { _count?: { id?: number } })._count?.id ?? 0;
      return { name: p.prioridad, count };
    });

    const byTecnico = tecnicosWithCounts
      .map((t) => ({
        id: t.id,
        name: t.name,
        count: t._count.ordenesAsignadas + t._count.bitacorasTecnico,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalOperaciones,
      totalServicios,
      serviciosAbiertos,
      serviciosResueltos,
      conInforme,
      equiposAsignados,
      equiposDisponibles,
      totalBitacora,
      prestamosActivos,
      enLaboratorio,
      trasvasesPieza,
      byCategoria: {
        servicio: totalServicios,
        asignacion: equiposAsignados,
        bitacora: totalBitacora,
      },
      byFlujo,
      byPrioridad,
      byTecnico,
    };
  },
};
