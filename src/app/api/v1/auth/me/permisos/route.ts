// src/app/api/v1/auth/me/permisos/route.ts
// GET /api/v1/auth/me/permisos — Devuelve usuario actual y su matriz efectiva de permisos

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { getPermisosForRole } from '@/backend/middleware/permission.middleware';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const permisos = await getPermisosForRole(session.role);
    return NextResponse.json({
      success: true,
      data: {
        user: session,
        permisos,
      },
      message: 'Permisos del usuario obtenidos',
    });
  } catch (error) {
    console.error('[GET /api/v1/auth/me/permisos]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener permisos' } },
      { status: 500 }
    );
  }
}
