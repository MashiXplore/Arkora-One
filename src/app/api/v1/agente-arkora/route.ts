// src/app/api/v1/agente-arkora/route.ts
// Endpoint unificado v1 para el módulo Agente Arkora (Perfiles, Nodos, Paquetes, Métricas y Test en Vivo Go)
// Skill: api-design-principles, nextjs-app-router-patterns

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { agenteArkoraService } from '@/agente-arkora/backend/agente-arkora.service';
import {
  createAgentePerfilSchema,
  createPuntoDistribucionSchema,
  createPaqueteDistribucionSchema,
} from '@/agente-arkora/validators/agente-arkora.validator';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'agente-arkora', 'read');
    if (denied) return denied;

    const search = request.nextUrl.searchParams.get('search') || undefined;
    const state = await agenteArkoraService.getAllState(search);

    return NextResponse.json({
      success: true,
      data: state,
      message: 'Estado del módulo Agente Arkora obtenido correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/agente-arkora]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'AGENTE_ARKORA_FETCH_ERROR',
          message: 'Error al obtener datos de Agente Arkora',
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'agente-arkora', 'create');
    if (denied) return denied;

    const body = (await request.json()) as Record<string, unknown>;
    const entityType = (body.entityType as string) || 'perfil';

    if (entityType === 'perfil') {
      const parsed = createAgentePerfilSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.issues[0]?.message || 'Datos inválidos para el perfil de agente',
            },
          },
          { status: 400 }
        );
      }
      const created = await agenteArkoraService.createPerfil(parsed.data);
      return NextResponse.json(
        {
          success: true,
          data: created,
          message: 'Perfil de Agente Arkora creado y listo para descargar',
        },
        { status: 201 }
      );
    }

    if (entityType === 'nodo') {
      const parsed = createPuntoDistribucionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.issues[0]?.message || 'Datos inválidos para el Punto de Distribución',
            },
          },
          { status: 400 }
        );
      }
      const created = await agenteArkoraService.createNodo(parsed.data);
      return NextResponse.json(
        {
          success: true,
          data: created,
          message: 'Punto de Distribución (Nodo) registrado exitosamente',
        },
        { status: 201 }
      );
    }

    if (entityType === 'paquete') {
      const parsed = createPaqueteDistribucionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.issues[0]?.message || 'Datos inválidos para el paquete de distribución',
            },
          },
          { status: 400 }
        );
      }
      const created = await agenteArkoraService.createPaquete(parsed.data);
      return NextResponse.json(
        {
          success: true,
          data: created,
          message: 'Paquete instalador agregado al Punto de Distribución',
        },
        { status: 201 }
      );
    }

    if (entityType === 'live-test') {
      const perfilId = body.perfilId ? Number(body.perfilId) : undefined;
      const result = await agenteArkoraService.runLiveGoAgentTest(perfilId);
      return NextResponse.json({
        success: true,
        data: result,
        message: `Escaneo Go completado (${result.ramMB} MB RAM) • Serial: ${result.detectedSerial}`,
      });
    }

    if (entityType === 'install-package') {
      const paqueteId = Number(body.paqueteId);
      const updated = await agenteArkoraService.installPaqueteOnEndpoint(paqueteId);
      return NextResponse.json({
        success: true,
        data: updated,
        message: 'Despliegue desde Punto de Distribución ejecutado correctamente',
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'UNKNOWN_ENTITY_TYPE',
          message: 'Tipo de operación no reconocido',
        },
      },
      { status: 400 }
    );
  } catch (error) {
    console.error('[POST /api/v1/agente-arkora]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'AGENTE_ARKORA_CREATE_ERROR',
          message: error instanceof Error ? error.message : 'Error al procesar la solicitud',
        },
      },
      { status: 500 }
    );
  }
}

