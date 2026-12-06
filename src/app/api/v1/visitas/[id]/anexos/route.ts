// src/app/api/v1/visitas/[id]/anexos/route.ts
// POST /api/v1/visitas/[id]/anexos — Sube 1 a 3 fotografías con título y descripción para un anexo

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
    const titulo = String(formData.get('titulo') ?? '').trim();
    const descripcionRaw = formData.get('descripcion');
    const descripcion = descripcionRaw ? String(descripcionRaw).trim() : null;

    const fotoEntries = formData.getAll('fotos');
    const files: File[] = [];
    for (const entry of fotoEntries) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }

    if (!titulo) {
      return validationErrorResponse('El título del anexo es obligatorio');
    }
    if (files.length < 1 || files.length > 3) {
      return validationErrorResponse('Adjunta entre 1 y 3 fotografías por anexo');
    }

    const anexo = await visitaService.addAnexo(Number(id), titulo, descripcion, files);
    return NextResponse.json(
      {
        success: true,
        data: anexo,
        message: 'Anexo fotográfico agregado correctamente',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/:id/anexos', error);
  }
}
