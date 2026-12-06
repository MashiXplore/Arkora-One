// src/app/api/v1/app-movil/metrics/route.ts
// GET /api/v1/app-movil/metrics — Métricas reales de versiones APK, descargas y dispositivos

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService } from '@/backend/services/app-movil.service';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const metrics = await appMovilService.obtenerMetricas();
    return NextResponse.json({
      success: true,
      data: metrics,
      message: 'Métricas de App Móvil obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/metrics]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener métricas' } },
      { status: 500 }
    );
  }
}
