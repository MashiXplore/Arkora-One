// src/app/api/v1/visitas/route.ts
// GET  /api/v1/visitas — Listado paginado con filtros
// POST /api/v1/visitas — Crear nueva visita en estado Borrador

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { createVisitaSchema } from '@/backend/validators/visita.validator';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';
import type { EstadoVisita, VisitaFilters } from '@/types/visita.types';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'visitas', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const agencia_id = searchParams.get('agencia_id') ? Number(searchParams.get('agencia_id')) : undefined;
    const estado = (searchParams.get('estado') as EstadoVisita) || undefined;
    const tipo = (searchParams.get('tipo') as VisitaFilters['tipo']) || undefined;
    const fecha_desde = searchParams.get('fecha_desde') ?? undefined;
    const fecha_hasta = searchParams.get('fecha_hasta') ?? undefined;

    const { visitas, pagination } = await visitaService.getVisitas({
      page,
      pageSize,
      search,
      agencia_id,
      estado,
      tipo,
      fecha_desde,
      fecha_hasta,
    });

    return NextResponse.json({
      success: true,
      data: visitas,
      pagination,
      message: 'Visitas a agencias obtenidas correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'visitas', 'create');
    if (denied) return denied;
    if (!session) return unauthorizedResponse();

    const body = await request.json();
    const parsed = createVisitaSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error.errors[0]?.message ?? 'Datos inválidos');
    }

    const creada = await visitaService.createVisita(parsed.data, session.userId);
    return NextResponse.json(
      {
        success: true,
        data: creada,
        message: 'Borrador de visita creado correctamente',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas', error);
  }
}
