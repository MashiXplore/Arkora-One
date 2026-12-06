// src/app/api/v1/config/route.ts
// GET /api/v1/config — Obtiene configuración institucional (logos, firmas, membrete) desde MySQL
// PUT /api/v1/config — Guarda configuración institucional en MySQL (solo Administrador)

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { isAdminRole } from '@/backend/middleware/permission.middleware';
import { backendConfigService } from '@/backend/services/config.service';
import { systemConfigSchema } from '@/backend/validators/app-movil.validator';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { config, hasStoredConfig } = await backendConfigService.obtenerConfiguracion();
    return NextResponse.json({
      success: true,
      data: { config, hasStoredConfig },
      message: 'Configuración institucional obtenida',
    });
  } catch (error) {
    console.error('[GET /api/v1/config]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener configuración' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await verifySession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    if (!isAdminRole(session.role)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Solo el Administrador puede modificar la configuración institucional',
          },
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = systemConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const saved = await backendConfigService.guardarConfiguracion(parsed.data, session.userId);
    return NextResponse.json({
      success: true,
      data: saved,
      message: 'Configuración institucional guardada en base de datos',
    });
  } catch (error) {
    console.error('[PUT /api/v1/config]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al guardar configuración' } },
      { status: 500 }
    );
  }
}
