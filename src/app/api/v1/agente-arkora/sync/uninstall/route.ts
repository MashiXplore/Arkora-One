// src/app/api/v1/agente-arkora/sync/uninstall/route.ts
// Endpoint para procesar la desinstalación remota o local de un Agente Arkora

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/backend/db/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      token_agente?: string;
      hostname?: string;
      numero_serie_detectado?: string;
      asset_tag_detectado?: string;
    };

    const hostname = (body.hostname || '').trim();
    const serial = (body.numero_serie_detectado || '').trim();
    const tag = (body.asset_tag_detectado || '').trim();

    if (!hostname && !serial && !tag) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_DATA', message: 'Identificadores de equipo requeridos' } },
        { status: 400 }
      );
    }

    const conditions: Array<Record<string, string>> = [];
    if (serial) conditions.push({ numero_serie_detectado: serial });
    if (tag) conditions.push({ asset_tag_detectado: tag });
    if (hostname) conditions.push({ hostname });

    const deleted = await prisma.equipoTelemetria.deleteMany({
      where: {
        OR: conditions,
      },
    });

    return NextResponse.json({
      success: true,
      data: { count: deleted.count },
      message: `Equipo ${hostname || serial} desinstalado y removido del inventario activo`,
    });
  } catch (error: unknown) {
    console.error('[POST /api/v1/agente-arkora/sync/uninstall]', error);
    return NextResponse.json(
      { success: false, error: { code: 'UNINSTALL_ERROR', message: 'Error al procesar la desinstalación' } },
      { status: 500 }
    );
  }
}
