// src/app/api/v1/visitas/[id]/devolver/route.ts
// POST /api/v1/visitas/[id]/devolver — Regresa un informe Emitido a Borrador para edición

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
    const updated = await visitaService.devolverABorrador(Number(id));
    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Informe devuelto a estado Borrador',
    });
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/:id/devolver', error);
  }
}
