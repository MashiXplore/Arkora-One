// src/app/api/v1/app-movil/enlace-qr/route.ts
// GET /api/v1/app-movil/enlace-qr — Genera enlace QR en IP LAN del instalador APK integrado

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService, AppMovilServiceError } from '@/backend/services/app-movil.service';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const data = await appMovilService.generarEnlaceQrIntegrado(request.nextUrl.origin);
    return NextResponse.json({
      success: true,
      data,
      message: 'Enlace QR generado correctamente',
    });
  } catch (error) {
    if (error instanceof AppMovilServiceError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al generar QR' } },
      { status: 500 }
    );
  }
}
