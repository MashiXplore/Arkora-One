// src/app/api/v1/visitas/[id]/cerrar/route.ts
// POST /api/v1/visitas/[id]/cerrar — Sube el PDF firmado/sellado y cierra el informe definitivamente

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { id } = await params;
    const formData = await request.formData();
    const pdfEntry = formData.get('pdf');

    if (!(pdfEntry instanceof File)) {
      return validationErrorResponse('Debes adjuntar el archivo PDF firmado y sellado');
    }

    const updated = await visitaService.cerrarConPdf(Number(id), pdfEntry, session.userId);
    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Informe cerrado correctamente con respaldo PDF firmado',
    });
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/:id/cerrar', error);
  }
}
