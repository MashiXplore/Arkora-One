// src/app/api/v1/auth/me/route.ts
// GET  /api/v1/auth/me — Obtiene la información de la sesión actual
// PUT  /api/v1/auth/me — Actualiza el perfil del usuario autenticado (nombre, email, contraseña)
// Skill: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession, signSession, COOKIE_NAME } from '@/backend/middleware/auth.middleware';
import { authService } from '@/backend/services/auth.service';
import { updateMeSchema } from '@/backend/validators/user.validator';

export async function GET() {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Sesión no válida o expirada' } },
        { status: 401 }
      );
    }

    const user = await authService.getMe(session.userId);

    return NextResponse.json({
      success: true,
      data: {
        ...session,
        avatar: user.avatar,
        username: user.username,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      message: 'Sesión recuperada correctamente',
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('NOT_FOUND:')) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: error.message.split(':')[1] } },
        { status: 404 }
      );
    }
    console.error('[GET /api/v1/auth/me]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Sesión no válida o expirada' } },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const validation = updateMeSchema.safeParse(body);

    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Datos de perfil inválidos';
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: firstError } },
        { status: 400 }
      );
    }

    const updated = await authService.updateMe(session.email, validation.data);

    // Refrescar cookie de sesión con el nuevo nombre/email
    const updatedSession = {
      ...session,
      name: updated.name,
      email: updated.email,
    };
    const token = await signSession(updatedSession);

    const response = NextResponse.json({
      success: true,
      data: updated,
      message: 'Perfil de usuario actualizado exitosamente',
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60, // 8 horas
    });

    return response;
  } catch (error) {
    if (error instanceof Error && error.message.includes(':')) {
      const [code, msg] = error.message.split(':');
      const status = code === 'NOT_FOUND' ? 404 : 400;
      return NextResponse.json(
        { success: false, error: { code, message: msg } },
        { status }
      );
    }
    console.error('[PUT /api/v1/auth/me]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno al actualizar perfil' } },
      { status: 500 }
    );
  }
}
