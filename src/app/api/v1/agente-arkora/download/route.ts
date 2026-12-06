// src/app/api/v1/agente-arkora/download/route.ts
// Endpoint descargador de Instaladores Ejecutables (.exe) Todo-en-Uno para Agentes y Puntos de Distribución.

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { agenteArkoraRepository } from '@/agente-arkora/backend/agente-arkora.repository';
import {
  buildAgentConfigJson,
  buildPersonalizedAgentExe,
  buildPersonalizedNodeExe,
  getCompiledGoBinaryPath,
  resolveEffectiveBranding,
  saveStoredBranding,
  type InstallerBrandingOptions,
} from '@/agente-arkora/backend/installer-builder';
import type { AgentePerfilEntity, PuntoDistribucionEntity } from '@/agente-arkora/types/agente-arkora.types';

async function handleDownload(
  request: NextRequest,
  params: {
    type: string;
    id: number;
    branding?: InstallerBrandingOptions;
  }
) {
  const { type, id, branding } = params;
  const origin = request.nextUrl.origin || 'http://localhost:3000';
  if (branding?.logoSistema || branding?.iconBgraBase64) {
    saveStoredBranding(branding);
  }
  const effectiveBranding = resolveEffectiveBranding(branding);

  // 1. Descarga del Instalador / Ejecutable (.exe) del Punto de Distribución (Nodo)
  if (type === 'installer-node' || type === 'binary-node') {
    const nodo = id > 0 ? await agenteArkoraRepository.findNodoById(id) : null;
    if (nodo) {
      await agenteArkoraRepository.incrementNodoDownload(nodo.id).catch(() => null);
      const exeBuffer = buildPersonalizedNodeExe(
        nodo as unknown as PuntoDistribucionEntity,
        origin,
        effectiveBranding
      );
      if (exeBuffer) {
        const safeCode = nodo.codigo.replace(/[^a-zA-Z0-9_-]/g, '_');
        return new NextResponse(new Uint8Array(exeBuffer), {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': `attachment; filename="Instalador_Nodo_${safeCode}.exe"`,
          },
        });
      }
    }

    const fallbackBin = getCompiledGoBinaryPath('node');
    if (fallbackBin) {
      const fileBuffer = fs.readFileSync(fallbackBin);
      return new NextResponse(new Uint8Array(fileBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="Instalador_Nodo_Arkora.exe"`,
        },
      });
    }

    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Ejecutable del nodo no encontrado' } },
      { status: 404 }
    );
  }

  // 2. Descarga de archivo JSON puro de configuración
  if (type === 'config-agent') {
    const perfil = await agenteArkoraRepository.findPerfilById(id);
    if (!perfil) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Perfil de agente no encontrado' } },
        { status: 404 }
      );
    }
    const safeName = perfil.nombre.replace(/[^a-zA-Z0-9_-]/g, '_');
    const jsonContent = buildAgentConfigJson(
      perfil as unknown as AgentePerfilEntity,
      origin,
      effectiveBranding
    );
    return new NextResponse(jsonContent, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="agent.${safeName}.config.json"`,
      },
    });
  }

  // 3. Descarga del Instalador Ejecutable (.exe) para el Agente
  const perfil = id > 0 ? await agenteArkoraRepository.findPerfilById(id) : null;
  if (perfil) {
    await agenteArkoraRepository.incrementPerfilDownload(perfil.id).catch(() => null);
    const exeBuffer = buildPersonalizedAgentExe(
      perfil as unknown as AgentePerfilEntity,
      origin,
      effectiveBranding
    );
    if (exeBuffer) {
      const safeName = perfil.nombre.replace(/[^a-zA-Z0-9_-]/g, '_');
      return new NextResponse(new Uint8Array(exeBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="Instalador_${safeName}.exe"`,
        },
      });
    }
  }

  const fallbackBin = getCompiledGoBinaryPath('agent');
  if (fallbackBin) {
    const fileBuffer = fs.readFileSync(fallbackBin);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="Instalador_Agente_Arkora.exe"`,
      },
    });
  }

  return NextResponse.json(
    { success: false, error: { code: 'NOT_FOUND', message: 'Ejecutable del agente no encontrado' } },
    { status: 404 }
  );
}

export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get('type') || 'installer-agent';
    const id = Number(request.nextUrl.searchParams.get('id') || '1');
    const logoSistema = request.nextUrl.searchParams.get('logo') || undefined;
    const nombreInstitucion = request.nextUrl.searchParams.get('inst') || undefined;
    return await handleDownload(request, {
      type,
      id,
      branding: { logoSistema, nombreInstitucion },
    });
  } catch (error) {
    console.error('[GET /api/v1/agente-arkora/download]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DOWNLOAD_ERROR',
          message: 'Error al generar el instalador ejecutable (.exe)',
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let type = 'installer-agent';
    let id = 1;
    let logoSistema = '';
    let nombreInstitucion = 'ARKORA TI';
    let iconBgraBase64 = '';

    if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      type = typeof body.type === 'string' ? body.type : type;
      id = Number(body.id || 1);
      logoSistema = typeof body.logoSistema === 'string' ? body.logoSistema : '';
      nombreInstitucion =
        typeof body.nombreInstitucion === 'string' ? body.nombreInstitucion : 'ARKORA TI';
      iconBgraBase64 = typeof body.iconBgraBase64 === 'string' ? body.iconBgraBase64 : '';
    } else {
      const formData = await request.formData();
      type = String(formData.get('type') || 'installer-agent');
      id = Number(formData.get('id') || 1);
      logoSistema = String(formData.get('logoSistema') || '');
      nombreInstitucion = String(formData.get('nombreInstitucion') || 'ARKORA TI');
      iconBgraBase64 = String(formData.get('iconBgraBase64') || '');
    }

    return await handleDownload(request, {
      type,
      id,
      branding: { logoSistema, nombreInstitucion, iconBgraBase64 },
    });
  } catch (error) {
    console.error('[POST /api/v1/agente-arkora/download]', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DOWNLOAD_ERROR',
          message: 'Error al generar el instalador ejecutable (.exe)',
        },
      },
      { status: 500 }
    );
  }
}
