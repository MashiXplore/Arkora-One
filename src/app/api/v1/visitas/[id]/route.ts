// src/app/api/v1/visitas/[id]/route.ts
// GET, PUT, DELETE para una visita técnica por ID

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { updateVisitaSchema } from '@/backend/validators/visita.validator';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    const visita = await visitaService.getVisitaById(Number(id));
    return NextResponse.json({
      success: true,
      data: visita,
      message: 'Visita obtenida correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/:id', error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    const body = await request.json();
    const parsed = updateVisitaSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error.errors[0]?.message ?? 'Datos inválidos');
    }

    const updated = await visitaService.updateVisita(Number(id), parsed.data);
    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Informe actualizado correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('PUT /api/v1/visitas/:id', error);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    await visitaService.deleteVisita(Number(id));
    return NextResponse.json({
      success: true,
      data: null,
      message: 'Borrador de visita eliminado correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('DELETE /api/v1/visitas/:id', error);
  }
}
