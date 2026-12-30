// src/app/api/v1/incidencias/route.ts
// GET  /api/v1/incidencias — Lista paginada con filtros
// POST /api/v1/incidencias — Registrar nueva incidencia TI
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { incidenciaService } from '@/backend/services/incidencia.service';
import { createIncidenciaSchema } from '@/backend/validators/incidencia.validator';
import type {
  CategoriaIncidencia,
  EstadoIncidencia,
  SeveridadIncidencia,
} from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'incidents', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const estado = (searchParams.get('estado') as EstadoIncidencia) || undefined;
    const severidad = (searchParams.get('severidad') as SeveridadIncidencia) || undefined;
    const categoria = (searchParams.get('categoria') as CategoriaIncidencia) || undefined;
    const equipo_id = searchParams.get('equipo_id') ? Number(searchParams.get('equipo_id')) : undefined;
    const tecnico_id = searchParams.get('tecnico_id') ? Number(searchParams.get('tecnico_id')) : undefined;

    const { incidencias, pagination } = await incidenciaService.getIncidencias({
      page,
      pageSize,
      search,
      estado,
      severidad,
      categoria,
      equipo_id,
      tecnico_id,
    });

    return NextResponse.json({
      success: true,
      data: incidencias,
      pagination,
      message: 'Incidencias obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/incidencias]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'incidents', 'create');
    if (denied) return denied;
    if (!session) return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } }, { status: 401 });

    const body = await request.json();
    const parsed = createIncidenciaSchema.safeParse(body);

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

    const nueva = await incidenciaService.createIncidencia(parsed.data, session.userId);

    return NextResponse.json(
      {
        success: true,
        data: nueva,
        message: 'Incidencia registrada correctamente',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/v1/incidencias]', error);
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
