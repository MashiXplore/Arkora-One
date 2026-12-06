// src/types/incidencia.types.ts
// Tipos compartidos para el módulo de Incidencias e Histórico Integral 360° de Equipos TI
// Skill: typescript-pro

import type { User } from './user.types';
import type { EstadoOrden, Prioridad, TipoServicio } from './orden.types';

export type CategoriaIncidencia =
  | 'hardware'
  | 'software'
  | 'red'
  | 'periferico'
  | 'usuario'
  | 'otro';

export type SeveridadIncidencia = 'baja' | 'media' | 'alta' | 'critica';

export type EstadoIncidencia =
  | 'abierta'
  | 'en_analisis'
  | 'escalada_orden'
  | 'resuelta'
  | 'cerrada';

export interface Incidencia {
  id: number;
  codigo: string;
  titulo: string;
  descripcion: string;
  categoria: CategoriaIncidencia;
  severidad: SeveridadIncidencia;
  estado: EstadoIncidencia;
  solucion: string | null;
  fecha_reporte: string | Date;
  fecha_cierre: string | Date | null;
  equipo_id: number;
  funcionario_id: number | null;
  reportado_por_id: number;
  tecnico_id: number | null;
  orden_id: number | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface IncidenciaWithRelations extends Incidencia {
  equipo: {
    id: number;
    numero_etiqueta: string;
    numero_serie: string | null;
    imagen?: string | null;
    estado_operativo?: string;
    marca: { id: number; nombre: string };
    modelo: { id: number; nombre: string };
    tipo_equipo: { id: number; nombre: string };
  };
  funcionario?: {
    id: number;
    nombre: string;
    correo?: string | null;
    telefono?: string | null;
    departamento_area?: string | null;
    agencia?: { id: number; nombre: string } | null;
    cargo?: { id: number; nombre: string } | null;
  } | null;
  reportado_por: Pick<User, 'id' | 'name' | 'username' | 'email'>;
  tecnico?: Pick<User, 'id' | 'name' | 'username' | 'email'> | null;
  orden?: {
    id: number;
    numero_orden: string;
    estado: EstadoOrden;
    prioridad: Prioridad;
  } | null;
}

export interface IncidenciaFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  estado?: EstadoIncidencia | '';
  severidad?: SeveridadIncidencia | '';
  categoria?: CategoriaIncidencia | '';
  equipo_id?: number;
  tecnico_id?: number;
}

export interface IncidenciaMetrics {
  total: number;
  abiertas: number;
  enAnalisis: number;
  escaladasOrden: number;
  resueltasOCerradas: number;
  criticasYAltasAbiertas: number;
  porCategoria: Array<{ categoria: CategoriaIncidencia; cantidad: number }>;
  porSeveridad: Array<{ severidad: SeveridadIncidencia; cantidad: number }>;
  tendenciaMensual: Array<{ mes: string; cantidad: number; resueltas: number }>;
}

export interface CreateIncidenciaPayload {
  titulo: string;
  descripcion: string;
  categoria: CategoriaIncidencia;
  severidad: SeveridadIncidencia;
  equipo_id: number;
  funcionario_id?: number | null;
  tecnico_id?: number | null;
}

export interface UpdateIncidenciaPayload {
  titulo?: string;
  descripcion?: string;
  categoria?: CategoriaIncidencia;
  severidad?: SeveridadIncidencia;
  estado?: EstadoIncidencia;
  solucion?: string | null;
  tecnico_id?: number | null;
  funcionario_id?: number | null;
  cerrar?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// HISTÓRICO INTEGRAL 360° DEL EQUIPO TI (HOJA DE VIDA UNIFICADA)
// ═══════════════════════════════════════════════════════════════════════════

export type FuenteHistorialEquipo =
  | 'asignacion'
  | 'orden'
  | 'informe'
  | 'incidencia'
  | 'bitacora'
  | 'telemetria';

export interface EquipoHistorialItem {
  id: string;
  fuente: FuenteHistorialEquipo;
  fecha: string;
  codigo_referencia?: string;
  titulo: string;
  descripcion: string;
  subtipo?: string;
  estado?: string;
  responsable?: string;
  funcionario?: string;
  agencia?: string;
  equipo_relacionado?: string;
  componente?: string;
  detalles_extra?: Record<string, string | number | boolean | null | undefined>;
}

export interface EquipoHistorialResumen {
  equipo: {
    id: number;
    numero_etiqueta: string;
    numero_serie: string | null;
    imagen?: string | null;
    estado_operativo: string;
    fecha_ingreso: string | Date | null;
    observaciones: string | null;
    marca: { id: number; nombre: string };
    modelo: { id: number; nombre: string };
    tipo_equipo: { id: number; nombre: string };
    funcionario?: {
      id: number;
      nombre: string;
      correo?: string | null;
      telefono?: string | null;
      departamento_area?: string | null;
      cargo?: { id: number; nombre: string } | null;
      agencia?: {
        id: number;
        nombre: string;
        sucursal?: { id: number; nombre: string } | null;
      } | null;
    } | null;
  };
  contadores: {
    total: number;
    asignaciones: number;
    ordenes: number;
    informes: number;
    incidencias: number;
    bitacora: number;
    telemetria: number;
  };
  eventos: EquipoHistorialItem[];
}
