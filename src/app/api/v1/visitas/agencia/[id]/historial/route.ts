// src/app/api/v1/visitas/agencia/[id]/historial/route.ts
// GET /api/v1/visitas/agencia/[id]/historial — Historial de visitas técnicas de la agencia

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { handleVisitaApiError, unauthorizedResponse } from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    const historial = await visitaService.getHistorialAgencia(Number(id));
    return NextResponse.json({
      success: true,
      data: historial,
      message: 'Historial de visitas de agencia obtenido',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/agencia/:id/historial', error);
  }
}
