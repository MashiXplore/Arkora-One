// src/app/api/v1/auth/mobile/login/route.ts
// POST /api/v1/auth/mobile/login — Inicio de sesión desde App Android (Bearer + Refresh)

import { NextRequest, NextResponse } from 'next/server';
import { mobileLoginSchema } from '@/backend/validators/app-movil.validator';
import { authMovilService, AuthMovilError } from '@/backend/services/auth-movil.service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = mobileLoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip');

    const data = await authMovilService.login(parsed.data, ip);
    return NextResponse.json({
      success: true,
      data,
      message: 'Sesión móvil iniciada correctamente',
    });
  } catch (error) {
    if (error instanceof AuthMovilError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }

    console.error('[POST /api/v1/auth/mobile/login]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}
