// src/app/api/v1/bitacora/route.ts
// GET  /api/v1/bitacora — Lista paginada con filtros
// POST /api/v1/bitacora — Registrar evento en bitácora técnica
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { bitacoraService } from '@/backend/services/bitacora.service';
import { createBitacoraSchema } from '@/backend/validators/bitacora.validator';
import type { TipoEventoBitacora, EstadoBitacora } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'work-orders', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const tipo_evento = (searchParams.get('tipo_evento') as TipoEventoBitacora) || undefined;
    const estado = (searchParams.get('estado') as EstadoBitacora) || undefined;
    const equipo_id = searchParams.get('equipo_id') ? Number(searchParams.get('equipo_id')) : undefined;
    const tecnico_id = searchParams.get('tecnico_id') ? Number(searchParams.get('tecnico_id')) : undefined;

    const { eventos, pagination } = await bitacoraService.getEventos({
      page,
      pageSize,
      search,
      tipo_evento,
      estado,
      equipo_id,
      tecnico_id,
    });

    return NextResponse.json({
      success: true,
      data: eventos,
      pagination,
      message: 'Eventos de bitácora obtenidos correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/bitacora]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'work-orders', 'create');
    if (denied) return denied;
    if (!session) return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } }, { status: 401 });

    const body = await request.json();
    const parsed = createBitacoraSchema.safeParse(body);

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

    const nuevo = await bitacoraService.createEvento(parsed.data, session.userId);

    return NextResponse.json(
      {
        success: true,
        data: nuevo,
        message: 'Evento registrado en bitácora correctamente',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/v1/bitacora]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Error interno del servidor',
        },
      },
      { status: 500 }
    );
  }
}
