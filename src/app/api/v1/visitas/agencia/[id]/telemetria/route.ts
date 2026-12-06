// src/app/api/v1/visitas/agencia/[id]/telemetria/route.ts
// GET /api/v1/visitas/agencia/[id]/telemetria — Reporte HW/SW de Agente Arkora para una agencia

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
    const resumen = await visitaService.getTelemetriaAgencia(Number(id));
    return NextResponse.json({
      success: true,
      data: resumen,
      message: 'Telemetría de agencia obtenida correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/agencia/:id/telemetria', error);
  }
}
