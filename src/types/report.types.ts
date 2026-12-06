// src/types/report.types.ts
// Tipos para el Módulo de Reportes de Arkora TI - Diaconía
// Skill: typescript-pro

import type { EstadoOperativo, EstadoOrden, Prioridad, TipoServicio } from '@prisma/client';

export type ReportType =
  | 'inventario_general'
  | 'equipos_obsolescencia'
  | 'equipos_stock'
  | 'dotacion_funcionarios'
  | 'ordenes_mantenimiento'
  | 'productividad_tecnicos'
  | 'equipos_reincidentes'
  | 'bajas_raee'
  | 'informes_tecnicos';

export interface ReportCatalogOption {
  id: ReportType;
  title: string;
  category: 'inventario' | 'asignaciones' | 'mantenimiento' | 'auditoria';
  description: string;
  icon: string;
  badge: string;
}

export interface ReportFilterParams {
  type: ReportType;
  dateFrom?: string;
  dateTo?: string;
  sucursalId?: number;
  agenciaId?: number;
  tipoEquipoId?: number;
  marcaId?: number;
  estadoOperativo?: EstadoOperativo;
  estadoOrden?: EstadoOrden;
  tipoServicio?: TipoServicio;
  prioridad?: Prioridad;
  tecnicoId?: number;
  funcionarioId?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ReportSummaryKpi {
  totalRegistros: number;
  valorPrimario: string | number;
  etiquetaPrimaria: string;
  valorSecundario?: string | number;
  etiquetaSecundaria?: string;
  tasaPorcentual?: number;
}

export interface ReportResult<T = Record<string, unknown>> {
  reportType: ReportType;
  title: string;
  generatedAt: string;
  filtersApplied: Record<string, unknown>;
  summary: ReportSummaryKpi;
  items: T[];
  total: number;
}

export interface ReportMetricsData {
  totalEquipos: number;
  equiposOperativos: number;
  equiposEnMantenimiento: number;
  equiposDeBaja: number;
  tasaOperatividad: number;
  totalAsignados: number;
  totalEnStock: number;
  tasaAsignacion: number;
  totalOrdenes: number;
  ordenesFinalizadas: number;
  cumplimientoSLA: number;
  totalInformes: number;
  totalFuncionarios: number;
}
