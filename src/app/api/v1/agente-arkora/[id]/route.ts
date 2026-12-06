// src/app/api/v1/agente-arkora/[id]/route.ts
// Actualización y eliminación de Perfiles de Agente, Nodos de Distribución y Paquetes

import { NextRequest, NextResponse } from 'next/server';
import { agenteArkoraService } from '@/agente-arkora/backend/agente-arkora.service';
import {
  updateAgentePerfilSchema,
  updatePuntoDistribucionSchema,
} from '@/agente-arkora/validators/agente-arkora.validator';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    const body = (await request.json()) as Record<string, unknown>;
    const entityType = (body.entityType as string) || 'perfil';

    if (entityType === 'nodo') {
      const parsed = updatePuntoDistribucionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.issues[0]?.message || 'Datos inválidos del nodo',
            },
          },
          { status: 400 }
        );
      }
      const updated = await agenteArkoraService.updateNodo(numericId, parsed.data);
      return NextResponse.json({
        success: true,
        data: updated,
        message: 'Punto de Distribución actualizado correctamente',
      });
    }

    const parsed = updateAgentePerfilSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message || 'Datos inválidos del perfil',
          },
        },
        { status: 400 }
      );
    }

    const updated = await agenteArkoraService.updatePerfil(numericId, parsed.data);
    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Configuración del Agente Arkora actualizada correctamente',
    });
  } catch (error) {
    console.error('[PATCH /api/v1/agente-arkora/[id]]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'UPDATE_ERROR',
          message: 'Error al actualizar el registro',
        },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    const entityType = request.nextUrl.searchParams.get('type') || 'perfil';

    if (entityType === 'nodo') {
      await agenteArkoraService.deleteNodo(numericId);
      return NextResponse.json({
        success: true,
        data: { id: numericId },
        message: 'Punto de Distribución eliminado correctamente',
      });
    }

    if (entityType === 'paquete') {
      await agenteArkoraService.deletePaquete(numericId);
      return NextResponse.json({
        success: true,
        data: { id: numericId },
        message: 'Paquete eliminado del Punto de Distribución',
      });
    }

    if (entityType === 'telemetria') {
      await agenteArkoraService.deleteAndUninstallTelemetria(numericId);
      return NextResponse.json({
        success: true,
        data: { id: numericId },
        message: 'Agente desinstalado y equipo removido del panel de control',
      });
    }

    await agenteArkoraService.deletePerfil(numericId);
    return NextResponse.json({
      success: true,
      data: { id: numericId },
      message: 'Perfil de Agente eliminado correctamente',
    });
  } catch (error) {
    console.error('[DELETE /api/v1/agente-arkora/[id]]', error);
    const message =
      error instanceof Error
        ? error.message
        : 'No se pudo eliminar el registro (verifica si tiene elementos asociados)';
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DELETE_ERROR',
          message,
        },
      },
      { status: 400 }
    );
  }
}

