// src/app/api/v1/agente-arkora/sync/route.ts
// Endpoint de recepción de telemetría de un Agente Arkora o de un Lote (Batch) desde un Punto de Distribución.

import { NextRequest, NextResponse } from 'next/server';
import { agenteArkoraService } from '@/agente-arkora/backend/agente-arkora.service';
import { telemetriaSyncSchema } from '@/agente-arkora/validators/agente-arkora.validator';

function unauthorized(message: string, status = 401) {
  return NextResponse.json(
    { success: false, error: { code: status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN', message } },
    { status }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const nodeToken =
      request.headers.get('x-arkora-node-token') ??
      (typeof body.token_nodo === 'string' ? body.token_nodo : null);
    const agentToken =
      request.headers.get('x-arkora-agent-token') ??
      (typeof body.token_agente === 'string' ? body.token_agente : null);

    // ── Reporte por lote (o latido) desde un Punto de Distribución ──────────────
    if (Array.isArray(body.reportes) || nodeToken) {
      const codigoNodo = typeof body.codigo_nodo === 'string' ? body.codigo_nodo : null;
      const nodo = await agenteArkoraService.findNodoByToken(nodeToken || '', codigoNodo);
      if (!nodo) return unauthorized('Punto de Distribución no encontrado');
      if (!nodo.estado) return unauthorized('El Punto de Distribución está deshabilitado', 403);

      const reportes = Array.isArray(body.reportes)
        ? (body.reportes as Array<Record<string, unknown>>)
        : [];
      let procesados = 0;
      let rechazados = 0;

      for (const rep of reportes) {
        const parsed = telemetriaSyncSchema.safeParse(rep);
        if (!parsed.success) {
          rechazados++;
          continue;
        }
        const repToken = typeof rep.token_agente === 'string' ? rep.token_agente : '';
        const repPerfilId = typeof rep.perfil_id === 'number' ? rep.perfil_id : null;
        const perfil = await agenteArkoraService.findPerfilByToken(repToken, repPerfilId);

        await agenteArkoraService.syncTelemetria({
          ...parsed.data,
          perfil_id: perfil?.id ?? parsed.data.perfil_id ?? null,
          punto_distribucion_id: nodo.id,
        });
        procesados++;
      }

      const ramNodo = typeof body.ram_nodo_mb === 'number' ? body.ram_nodo_mb : null;
      await agenteArkoraService.registerNodeHeartbeat(nodo.id, ramNodo);

      return NextResponse.json({
        success: true,
        data: { procesados, rechazados, nodo: nodo.codigo },
        message:
          reportes.length === 0
            ? `Latido recibido del Punto de Distribución ${nodo.codigo}`
            : `Lote de ${nodo.codigo} sincronizado (${procesados} equipos actualizados)`,
      });
    }

    // ── Reporte individual directo desde un Agente ──────
    const fallbackPerfilId = typeof body.perfil_id === 'number' ? body.perfil_id : null;
    const perfil = await agenteArkoraService.findPerfilByToken(agentToken || '', fallbackPerfilId);
    if (!perfil) return unauthorized('Perfil de agente no encontrado');
    if (!perfil.estado) return unauthorized('El perfil del agente está deshabilitado', 403);

    const parsed = telemetriaSyncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_TELEMETRY',
            message: parsed.error.issues[0]?.message || 'Payload de telemetría inválido',
          },
        },
        { status: 400 }
      );
    }

    const targetPuntoId = parsed.data.punto_distribucion_id || perfil.punto_distribucion_id;

    const synced = await agenteArkoraService.syncTelemetria({
      ...parsed.data,
      perfil_id: perfil.id,
      punto_distribucion_id: targetPuntoId,
    });
    await agenteArkoraService.registerNodeHeartbeat(targetPuntoId, null);

    return NextResponse.json({
      success: true,
      data: synced,
      message: 'Telemetría de equipo sincronizada con Arkora',
    });
  } catch (error) {
    console.error('[POST /api/v1/agente-arkora/sync]', error);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SYNC_ERROR', message: 'Error al sincronizar telemetría' },
      },
      { status: 500 }
    );
  }
}
