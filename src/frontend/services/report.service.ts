// src/frontend/services/report.service.ts
// Capa de servicio frontend para la generación y consulta de reportes
// Skill: react-modernization

import type { ApiResponse } from '@/types/api.types';
import type { ReportFilterParams, ReportResult, ReportMetricsData } from '@/types/report.types';

const BASE = '/api/v1/reports';

export const reportService = {
  /**
   * Obtiene métricas consolidadas del módulo de reportes
   */
  async getMetrics(): Promise<ApiResponse<ReportMetricsData>> {
    const res = await fetch(`${BASE}/metrics`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Error al obtener métricas de reportes');
    }
    return res.json();
  },

  /**
   * Genera el conjunto de datos de un reporte aplicando filtros analíticos
   */
  async getReportData(params: ReportFilterParams): Promise<ApiResponse<ReportResult>> {
    const query = new URLSearchParams({
      type: params.type,
      ...(params.page ? { page: String(params.page) } : {}),
      ...(params.pageSize ? { pageSize: String(params.pageSize) } : {}),
      ...(params.dateFrom ? { dateFrom: params.dateFrom } : {}),
      ...(params.dateTo ? { dateTo: params.dateTo } : {}),
      ...(params.sucursalId ? { sucursalId: String(params.sucursalId) } : {}),
      ...(params.agenciaId ? { agenciaId: String(params.agenciaId) } : {}),
      ...(params.tipoEquipoId ? { tipoEquipoId: String(params.tipoEquipoId) } : {}),
      ...(params.marcaId ? { marcaId: String(params.marcaId) } : {}),
      ...(params.estadoOperativo ? { estadoOperativo: params.estadoOperativo } : {}),
      ...(params.estadoOrden ? { estadoOrden: params.estadoOrden } : {}),
      ...(params.tipoServicio ? { tipoServicio: params.tipoServicio } : {}),
      ...(params.prioridad ? { prioridad: params.prioridad } : {}),
      ...(params.tecnicoId ? { tecnicoId: String(params.tecnicoId) } : {}),
      ...(params.funcionarioId ? { funcionarioId: String(params.funcionarioId) } : {}),
      ...(params.search ? { search: params.search } : {}),
    });

    const res = await fetch(`${BASE}?${query}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Error al generar datos del reporte');
    }
    return res.json();
  },
};
