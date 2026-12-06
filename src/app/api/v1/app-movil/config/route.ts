// src/app/api/v1/app-movil/config/route.ts
// GET /api/v1/app-movil/config — Configuración administrable consumida por la App Android y la Web
// PUT /api/v1/app-movil/config — Guardar configuración administrable de la App Android (solo Admin)

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService } from '@/backend/services/app-movil.service';
import { mobileAppConfigSchema } from '@/backend/validators/app-movil.validator';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const config = await appMovilService.obtenerConfigMovil();
    return NextResponse.json({
      success: true,
      data: config,
      message: 'Configuración de App Móvil obtenida',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/config]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener configuración' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'update');
    if (denied) return denied;

    const body = await request.json();
    const parsed = mobileAppConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const saved = await appMovilService.guardarConfigMovil(parsed.data, session?.userId);
    return NextResponse.json({
      success: true,
      data: saved,
      message: 'Configuración de la aplicación Android guardada',
    });
  } catch (error) {
    console.error('[PUT /api/v1/app-movil/config]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al guardar configuración' } },
      { status: 500 }
    );
  }
}
