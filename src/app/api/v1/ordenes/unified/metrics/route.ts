// src/app/api/v1/ordenes/unified/metrics/route.ts
// GET /api/v1/ordenes/unified/metrics — Métricas consolidadas de Servicio, Custodia y Bitácora
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { ordenUnifiedService } from '@/backend/services/orden-unified.service';

export async function GET() {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const metrics = await ordenUnifiedService.getUnifiedMetrics();

    return NextResponse.json({
      success: true,
      data: metrics,
      message: 'Métricas unificadas obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/ordenes/unified/metrics]', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Error al obtener métricas unificadas' },
      },
      { status: 500 }
    );
  }
}
