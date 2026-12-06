// src/app/api/v1/visitas/[id]/sincronizar-equipo/route.ts
// POST /api/v1/visitas/[id]/sincronizar-equipo — D2: Sincronización explícita opcional al inventario

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaService } from '@/backend/services/visita.service';
import { sincronizarEquipoVisitaSchema } from '@/backend/validators/visita.validator';
import {
  handleVisitaApiError,
  unauthorizedResponse,
  validationErrorResponse,
} from '@/backend/utils/api-error';

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const body = await request.json();
    const parsed = sincronizarEquipoVisitaSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error.errors[0]?.message ?? 'Datos inválidos');
    }

    const updated = await visitaService.sincronizarEquipoInventario(
      parsed.data.equipoId,
      parsed.data.funcionarioId ?? null
    );

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Asignación de ${updated.numero_etiqueta} sincronizada en inventario`,
    });
  } catch (error) {
    return handleVisitaApiError('POST /api/v1/visitas/:id/sincronizar-equipo', error);
  }
}
