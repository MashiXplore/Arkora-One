// src/app/api/v1/bitacora/[id]/route.ts
// GET, PATCH, DELETE para un evento de bitácora específico
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { bitacoraService } from '@/backend/services/bitacora.service';
import { updateBitacoraSchema } from '@/backend/validators/bitacora.validator';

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
    const evento = await bitacoraService.getEventoById(Number(id));
    if (!evento) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Evento no encontrado' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: evento,
      message: 'Evento de bitácora obtenido correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/bitacora/:id]', error);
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
    const parsed = updateBitacoraSchema.safeParse(body);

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

    const updated = await bitacoraService.updateEvento(Number(id), parsed.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Evento no encontrado' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Evento de bitácora actualizado correctamente',
    });
  } catch (error) {
    console.error('[PATCH /api/v1/bitacora/:id]', error);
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
    await bitacoraService.deleteEvento(Number(id));

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Evento de bitácora eliminado correctamente',
    });
  } catch (error) {
    console.error('[DELETE /api/v1/bitacora/:id]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'No se pudo eliminar el evento' } },
      { status: 500 }
    );
  }
}
