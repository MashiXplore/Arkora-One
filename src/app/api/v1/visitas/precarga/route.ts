// src/app/api/v1/visitas/precarga/route.ts
// GET /api/v1/visitas/precarga?agenciaId=&fecha=&hw=1&sw=0&rev=0&inc=0

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaPrecargaService } from '@/backend/services/visita-precarga.service';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const agenciaId = Number(searchParams.get('agenciaId') ?? '0');
    if (!agenciaId || agenciaId <= 0) {
      return validationErrorResponse('Parámetro agenciaId inválido');
    }

    const fechaVisita = searchParams.get('fecha') ?? undefined;
    const flags = {
      incluye_mant_hardware: searchParams.get('hw') === '1' || searchParams.get('hw') === 'true',
      incluye_act_software: searchParams.get('sw') === '1' || searchParams.get('sw') === 'true',
      incluye_revision: searchParams.get('rev') === '1' || searchParams.get('rev') === 'true',
      incluye_incidencia: searchParams.get('inc') === '1' || searchParams.get('inc') === 'true',
    };

    const data = await visitaPrecargaService.getPrecargaParaAgencia({
      agenciaId,
      fechaVisita,
      flags,
    });

    return NextResponse.json({
      success: true,
      data,
      message: 'Precarga de visita generada correctamente',
    });
  } catch (error) {
    return handleVisitaApiError('GET /api/v1/visitas/precarga', error);
  }
}
