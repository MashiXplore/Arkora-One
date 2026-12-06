// src/app/api/v1/app-movil/estado/route.ts
// GET /api/v1/app-movil/estado — Estado del instalador APK integrado y configuración móvil

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService } from '@/backend/services/app-movil.service';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const [apk, config] = await Promise.all([
      appMovilService.obtenerEstadoIntegrado(request.nextUrl.origin),
      appMovilService.obtenerConfigMovil(),
    ]);

    return NextResponse.json({
      success: true,
      data: { apk, config },
      message: 'Estado del instalador APK integrado obtenido',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/estado]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al consultar estado APK' } },
      { status: 500 }
    );
  }
}
