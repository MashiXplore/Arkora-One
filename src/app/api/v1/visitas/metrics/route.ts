// src/app/api/v1/visitas/metrics/route.ts
// GET /api/v1/visitas/metrics — Métricas reales del módulo de Visitas a Agencias

import { NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { handleVisitaApiError, unauthorizedResponse } from '@/backend/utils/api-error';

export async function GET() {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const metrics = await visitaService.getMetrics();
    return NextResponse.json({
      success: true,
      data: metrics,
      message: 'Métricas de visitas obtenidas correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/metrics', error);
  }
}
