// src/app/api/v1/auth/mobile/logout/route.ts
// POST /api/v1/auth/mobile/logout — Cierre o revocación de sesión móvil

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { mobileLogoutSchema } from '@/backend/validators/app-movil.validator';
import { authMovilService } from '@/backend/services/auth-movil.service';

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const body = await request.json().catch(() => ({}));
    const parsed = mobileLogoutSchema.safeParse(body);

    const refreshToken = parsed.success ? parsed.data.refreshToken : null;
    const revocarTodos = parsed.success ? parsed.data.revocarTodos : false;

    if (revocarTodos && !session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    await authMovilService.logout({
      userId: session?.userId,
      rawRefreshToken: refreshToken,
      revocarTodos,
    });

    return NextResponse.json({
      success: true,
      data: { loggedOut: true },
      message: revocarTodos
        ? 'Se cerraron todas sus sesiones móviles'
        : 'Sesión móvil cerrada correctamente',
    });
  } catch (error) {
    console.error('[POST /api/v1/auth/mobile/logout]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al cerrar sesión móvil' } },
      { status: 500 }
    );
  }
}
