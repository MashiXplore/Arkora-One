// src/backend/services/dashboard.service.ts
// Servicio de analítica para el Dashboard Maestro de Arkora TI
// Skill: api-design-principles, typescript-pro

import { dashboardRepository } from '@/backend/repositories/dashboard.repository';
import type { DashboardMetrics, TimeRange, DashboardModule } from '@/types/dashboard.types';

export const dashboardService = {
  async getMetrics(
    timeRange: TimeRange = '30d',
    customFrom?: string,
    customTo?: string,
    module: DashboardModule = 'general'
  ): Promise<DashboardMetrics> {
    return dashboardRepository.getMetrics(timeRange, customFrom, customTo, module);
  },
};
