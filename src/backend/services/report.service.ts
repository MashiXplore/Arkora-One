// src/backend/services/report.service.ts
// Capa de lógica de negocio para la generación de reportes y analítica de Arkora TI
// Skill: api-design-principles, typescript-pro

import { reportRepository } from '@/backend/repositories/report.repository';
import type { GetReportQueryInput } from '@/backend/validators/report.validator';

export const reportService = {
  /**
   * Obtiene métricas consolidadas del módulo de reportes
   */
  async getMetrics() {
    return reportRepository.getMetrics();
  },

  /**
   * Genera el conjunto de datos estructurado para el reporte seleccionado
   */
  async generateReport(params: GetReportQueryInput) {
    return reportRepository.generateReport(params);
  },
};
