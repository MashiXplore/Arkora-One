// src/app/api/v1/reports/metrics/route.ts
// GET /api/v1/reports/metrics — Métricas consolidadas del módulo de reportes
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { reportService } from '@/backend/services/report.service';

export async function GET() {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'reports', 'read');
    if (denied) return denied;

    const metrics = await reportService.getMetrics();

    return NextResponse.json({
      success: true,
      data: metrics,
      message: 'Métricas de reportes obtenidas correctamente',
    });
  } catch (error) {
    console.error('Error al obtener métricas de reportes:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Error interno al obtener métricas',
        },
      },
      { status: 500 }
    );
  }
}
