// src/app/api/v1/agente-arkora/branding/route.ts
// Endpoint para consultar y sincronizar el Logo e Identidad Institucional en los ejecutables del Agente Arkora.

import { NextRequest, NextResponse } from 'next/server';
import {
  readStoredBranding,
  saveStoredBranding,
} from '@/agente-arkora/backend/installer-builder';

export async function GET() {
  const branding = readStoredBranding();
  return NextResponse.json(
    {
      success: true,
      data: branding,
      message: 'Identidad visual del Agente Arkora obtenida correctamente',
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      logoSistema?: string | null;
      nombreInstitucion?: string | null;
      iconBgraBase64?: string | null;
    };

    const saved = saveStoredBranding({
      logoSistema: typeof body.logoSistema === 'string' ? body.logoSistema : undefined,
      nombreInstitucion:
        typeof body.nombreInstitucion === 'string' ? body.nombreInstitucion : undefined,
      iconBgraBase64:
        typeof body.iconBgraBase64 === 'string' ? body.iconBgraBase64 : undefined,
    });

    // Si hay un agente o nodo ejecutándose localmente en esta máquina de pruebas, actualizar su logo en caliente
    if (saved.logoSistema) {
      const payload = JSON.stringify({
        logo_sistema: saved.logoSistema,
        nombre_institucion: saved.nombreInstitucion || 'ARKORA TI',
      });
      await Promise.allSettled([
        fetch('http://127.0.0.1:17481/api/update-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }),
        fetch('http://127.0.0.1:17480/api/update-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }),
      ]);
    }

    return NextResponse.json(
      {
        success: true,
        data: saved,
        message: 'Logo del sistema sincronizado con los instaladores del Agente Arkora',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[POST /api/v1/agente-arkora/branding]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BRANDING_SYNC_ERROR',
          message: 'Error al guardar el logo para el Agente Arkora',
        },
      },
      { status: 500 }
    );
  }
}

