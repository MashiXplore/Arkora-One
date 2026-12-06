// src/app/api/v1/app-movil/dispositivos/route.ts
// GET /api/v1/app-movil/dispositivos — Lista paginada de dispositivos Android conectados

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService } from '@/backend/services/app-movil.service';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const revocadoParam = searchParams.get('revocado');
    const revocado =
      revocadoParam === 'true' ? true : revocadoParam === 'false' ? false : undefined;

    const { dispositivos, pagination } = await appMovilService.listarDispositivos({
      page,
      pageSize,
      search,
      revocado,
    });

    return NextResponse.json({
      success: true,
      data: dispositivos,
      pagination,
      message: 'Dispositivos móviles obtenidos correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/dispositivos]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener dispositivos' } },
      { status: 500 }
    );
  }
}
