// src/frontend/services/dashboard.service.ts
// Servicio frontend para las métricas del Master Dashboard de Arkora TI
// Skill: react-modernization

import type { ApiResponse } from '@/types/api.types';
import type { DashboardMetrics, TimeRange, DashboardModule } from '@/types/dashboard.types';

const BASE = '/api/v1/dashboard/metrics';

export const dashboardService = {
  async getMetrics(
    timeRange: TimeRange = '30d',
    customFrom?: string,
    customTo?: string,
    module: DashboardModule = 'general'
  ): Promise<ApiResponse<DashboardMetrics>> {
    const params = new URLSearchParams({
      range: timeRange,
      module,
    });
    if (customFrom) params.append('from', customFrom);
    if (customTo) params.append('to', customTo);

    const res = await fetch(`${BASE}?${params.toString()}`);
    return res.json();
  },
};
