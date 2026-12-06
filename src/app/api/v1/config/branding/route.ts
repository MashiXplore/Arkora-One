// src/app/api/v1/config/branding/route.ts
// GET /api/v1/config/branding — Devuelve nombre institucional y logos configurados para Login (Web/Móvil)

import { NextResponse } from 'next/server';
import { backendConfigService } from '@/backend/services/config.service';

export async function GET() {
  try {
    const { config } = await backendConfigService.obtenerConfiguracion();
    return NextResponse.json({
      success: true,
      data: config.institucion,
      message: 'Identidad institucional obtenida',
    });
  } catch (error) {
    console.error('[GET /api/v1/config/branding]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener logos' } },
      { status: 500 }
    );
  }
}
