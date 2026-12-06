// src/frontend/hooks/useDashboard.ts
// Hook de TanStack Query para el consumo reactivo y cacheado de métricas del Dashboard
// Skill: react-modernization

'use client';

import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/frontend/services/dashboard.service';
import type { TimeRange, DashboardModule } from '@/types/dashboard.types';

export const DASHBOARD_QUERY_KEY = 'dashboard-metrics';

export function useDashboardMetrics(
  timeRange: TimeRange = '30d',
  customFrom?: string,
  customTo?: string,
  module: DashboardModule = 'general'
) {
  return useQuery({
    queryKey: [DASHBOARD_QUERY_KEY, timeRange, module, customFrom, customTo],
    queryFn: () => dashboardService.getMetrics(timeRange, customFrom, customTo, module),
    staleTime: 1000 * 60 * 2, // 2 minutos de frescura en caché
    refetchOnWindowFocus: false,
  });
}
