// src/app/api/v1/app-movil/dispositivos/[id]/revocar/route.ts
// POST /api/v1/app-movil/dispositivos/[id]/revocar — Revoca o rehabilita un dispositivo Android

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService } from '@/backend/services/app-movil.service';
import { revocarDispositivoSchema } from '@/backend/validators/app-movil.validator';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'update');
    if (denied) return denied;

    const { id } = await params;
    const body = await request.json().catch(() => ({ revocado: true }));
    const parsed = revocarDispositivoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const updated = await appMovilService.cambiarEstadoDispositivo(
      Number(id),
      parsed.data.revocado
    );

    return NextResponse.json({
      success: true,
      data: updated,
      message: parsed.data.revocado
        ? 'Acceso del dispositivo revocado inmediatamente'
        : 'Acceso del dispositivo rehabilitado',
    });
  } catch (error) {
    console.error('[POST /api/v1/app-movil/dispositivos/:id/revocar]', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Error al cambiar estado del dispositivo' },
      },
      { status: 500 }
    );
  }
}
