// src/app/api/v1/app-movil/version-actual/route.ts
// GET /api/v1/app-movil/version-actual — Verifica si existe actualización publicada en el servidor

import { NextRequest, NextResponse } from 'next/server';
import { appMovilService } from '@/backend/services/app-movil.service';

export async function GET(request: NextRequest) {
  try {
    const currentCode = Number(request.nextUrl.searchParams.get('version_codigo') ?? '0');
    const data = await appMovilService.verificarActualizacion(
      Number.isFinite(currentCode) ? currentCode : 0
    );

    return NextResponse.json({
      success: true,
      data,
      message: 'Verificación de versión completada',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/version-actual]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al verificar versión' } },
      { status: 500 }
    );
  }
}
