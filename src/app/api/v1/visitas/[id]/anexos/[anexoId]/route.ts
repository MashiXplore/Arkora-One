// src/app/api/v1/visitas/[id]/anexos/[anexoId]/route.ts
// DELETE /api/v1/visitas/[id]/anexos/[anexoId] — Elimina un anexo y sus fotografías en estado Borrador

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { handleVisitaApiError, unauthorizedResponse } from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ id: string; anexoId: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id, anexoId } = await params;
    await visitaService.removeAnexo(Number(id), Number(anexoId));
    return NextResponse.json({
      success: true,
      data: null,
      message: 'Anexo eliminado correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('DELETE /api/v1/visitas/:id/anexos/:anexoId', error);
  }
}
