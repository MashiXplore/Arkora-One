// src/app/api/v1/dashboard/metrics/route.ts
// GET /api/v1/dashboard/metrics — Métricas integradas de todos los módulos con filtro temporal y de módulo
// Skills: api-design-principles, security-auditor

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { dashboardService } from '@/backend/services/dashboard.service';
import type { TimeRange, DashboardModule } from '@/types/dashboard.types';

export async function GET(req: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const range = (searchParams.get('range') as TimeRange) || '30d';
    const module = (searchParams.get('module') as DashboardModule) || 'general';
    const from = searchParams.get('from') || undefined;
    const to = searchParams.get('to') || undefined;

    const data = await dashboardService.getMetrics(range, from, to, module);

    return NextResponse.json({
      success: true,
      data,
      message: 'Métricas del dashboard obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/dashboard/metrics]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al procesar métricas del dashboard' } },
      { status: 500 }
    );
  }
}
