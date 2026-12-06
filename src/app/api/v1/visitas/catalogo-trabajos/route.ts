// src/app/api/v1/visitas/catalogo-trabajos/route.ts
// GET / POST /api/v1/visitas/catalogo-trabajos — Catálogo extensible de trabajos realizados (botón +)

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { createCatalogoTrabajoSchema } from '@/backend/validators/visita.validator';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';

export async function GET() {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const items = await visitaService.getCatalogoTrabajos();
    return NextResponse.json({
      success: true,
      data: items,
      message: 'Catálogo de trabajos obtenido',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/catalogo-trabajos', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const body = await request.json();
    const parsed = createCatalogoTrabajoSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error.errors[0]?.message ?? 'Datos inválidos');
    }

    const item = await visitaService.createCatalogoTrabajo(parsed.data);
    return NextResponse.json(
      {
        success: true,
        data: item,
        message: 'Trabajo agregado al catálogo',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/catalogo-trabajos', error);
  }
}
