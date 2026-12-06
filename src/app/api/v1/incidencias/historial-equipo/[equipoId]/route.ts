// src/app/api/v1/incidencias/historial-equipo/[equipoId]/route.ts
// GET /api/v1/incidencias/historial-equipo/:equipoId — Histórico integral 360° de un equipo TI
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { incidenciaService } from '@/backend/services/incidencia.service';

interface RouteParams {
  params: Promise<{ equipoId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { equipoId } = await params;
    const id = Number(equipoId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'ID de equipo inválido' } },
        { status: 400 }
      );
    }

    const historial = await incidenciaService.getEquipoHistorial(id);
    if (!historial) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Equipo no encontrado' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: historial,
      message: 'Histórico integral del equipo obtenido correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/incidencias/historial-equipo/:equipoId]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}
