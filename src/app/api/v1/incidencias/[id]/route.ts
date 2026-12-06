// src/app/api/v1/incidencias/[id]/route.ts
// GET, PATCH, DELETE para una incidencia específica
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { incidenciaService } from '@/backend/services/incidencia.service';
import { updateIncidenciaSchema } from '@/backend/validators/incidencia.validator';

interface RouteParams {
  params: Promise<{ id: string }>;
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

    const { id } = await params;
    const incidencia = await incidenciaService.getIncidenciaById(Number(id));
    if (!incidencia) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Incidencia no encontrada' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: incidencia,
      message: 'Incidencia obtenida correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/incidencias/:id]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = updateIncidenciaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message ?? 'Datos inválidos',
          },
        },
        { status: 400 }
      );
    }

    const updated = await incidenciaService.updateIncidencia(Number(id), parsed.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Incidencia no encontrada' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Incidencia actualizada correctamente',
    });
  } catch (error) {
    console.error('[PATCH /api/v1/incidencias/:id]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { id } = await params;
    await incidenciaService.deleteIncidencia(Number(id));

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Incidencia eliminada correctamente',
    });
  } catch (error) {
    console.error('[DELETE /api/v1/incidencias/:id]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'No se pudo eliminar la incidencia' } },
      { status: 500 }
    );
  }
}
