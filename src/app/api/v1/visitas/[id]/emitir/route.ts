// src/app/api/v1/visitas/[id]/emitir/route.ts
// POST /api/v1/visitas/[id]/emitir — Valida reglas V1-V6, asigna correlativo y emite el informe

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { handleVisitaApiError, unauthorizedResponse } from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    const updated = await visitaService.emitirVisita(Number(id));
    return NextResponse.json({
      success: true,
      data: updated,
      message: `Informe emitido con código ${updated.codigo}`,
    });
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/:id/emitir', error);
  }
}
