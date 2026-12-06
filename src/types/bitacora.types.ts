// src/types/bitacora.types.ts
// Tipos compartidos para el módulo de Bitácora Técnica y Movimientos Internos
// Skill: typescript-pro

import type { User } from './user.types';

export type TipoEventoBitacora =
  | 'recepcion_tecnico'
  | 'laboratorio'
  | 'prestamo'
  | 'trasvase_pieza'
  | 'cambio_repuesto'
  | 'observacion';

export type EstadoBitacora =
  | 'activo'
  | 'en_laboratorio'
  | 'prestado'
  | 'devuelto'
  | 'finalizado';

export interface BitacoraEquipoResumen {
  id: number;
  numero_etiqueta: string;
  numero_serie: string | null;
  imagen?: string | null;
  estado_operativo?: string;
  marca: { id: number; nombre: string };
  modelo: { id: number; nombre: string };
  tipo_equipo: { id: number; nombre: string };
}

export interface BitacoraEvento {
  id: number;
  codigo: string;
  tipo_evento: TipoEventoBitacora;
  estado: EstadoBitacora;
  titulo: string;
  descripcion: string;
  componente: string | null;
  observaciones: string | null;
  fecha_evento: string | Date;
  fecha_retorno_estimada: string | Date | null;
  fecha_retorno_real: string | Date | null;
  equipo_id: number;
  equipo_destino_id: number | null;
  funcionario_id: number | null;
  tecnico_id: number | null;
  registrado_por_id: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface BitacoraEventoWithRelations extends BitacoraEvento {
  equipo: BitacoraEquipoResumen;
  equipo_destino?: BitacoraEquipoResumen | null;
  funcionario?: {
    id: number;
    nombre: string;
    correo?: string | null;
    telefono?: string | null;
    departamento_area?: string | null;
    agencia?: { id: number; nombre: string } | null;
    cargo?: { id: number; nombre: string } | null;
  } | null;
  tecnico?: Pick<User, 'id' | 'name' | 'username' | 'email'> | null;
  registrado_por: Pick<User, 'id' | 'name' | 'username' | 'email'>;
}

export interface BitacoraFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  tipo_evento?: TipoEventoBitacora | '';
  estado?: EstadoBitacora | '';
  equipo_id?: number;
  tecnico_id?: number;
}

export interface BitacoraMetrics {
  total: number;
  prestamosActivos: number;
  prestamosDevueltos: number;
  enLaboratorio: number;
  trasvasesPieza: number;
  recepcionesTecnico: number;
  porTipoEvento: Array<{ tipo_evento: TipoEventoBitacora; cantidad: number }>;
  porEstado: Array<{ estado: EstadoBitacora; cantidad: number }>;
  actividadReciente7Dias: Array<{ fecha: string; cantidad: number }>;
}

export interface CreateBitacoraPayload {
  tipo_evento: TipoEventoBitacora;
  estado?: EstadoBitacora;
  titulo: string;
  descripcion: string;
  componente?: string | null;
  observaciones?: string | null;
  fecha_evento?: Date | string | null;
  fecha_retorno_estimada?: Date | string | null;
  equipo_id: number;
  equipo_destino_id?: number | null;
  funcionario_id?: number | null;
  tecnico_id?: number | null;
}

export interface UpdateBitacoraPayload {
  tipo_evento?: TipoEventoBitacora;
  estado?: EstadoBitacora;
  titulo?: string;
  descripcion?: string;
  componente?: string | null;
  observaciones?: string | null;
  fecha_retorno_estimada?: Date | string | null;
  fecha_retorno_real?: Date | string | null;
  equipo_destino_id?: number | null;
  funcionario_id?: number | null;
  tecnico_id?: number | null;
  marcar_devuelto?: boolean;
  marcar_finalizado?: boolean;
}
