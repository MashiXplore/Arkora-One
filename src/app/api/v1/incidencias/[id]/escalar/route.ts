// src/app/api/v1/incidencias/[id]/escalar/route.ts
// POST /api/v1/incidencias/:id/escalar — Escala una incidencia directamente a Orden de Servicio
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { incidenciaService } from '@/backend/services/incidencia.service';
import { escalarIncidenciaSchema } from '@/backend/validators/incidencia.validator';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = escalarIncidenciaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message ?? 'Parámetros inválidos',
          },
        },
        { status: 400 }
      );
    }

    const result = await incidenciaService.escalarAOrden(Number(id), parsed.data, session.userId);

    return NextResponse.json(
      {
        success: true,
        data: result,
        message: `Incidencia escalada a la Orden ${result.orden.numero_orden}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/v1/incidencias/:id/escalar]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BUSINESS_ERROR',
          message: error instanceof Error ? error.message : 'No se pudo escalar la incidencia',
        },
      },
      { status: 400 }
    );
  }
}
