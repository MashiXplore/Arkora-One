// src/app/api/v1/app-movil/versiones/[id]/enlace-qr/route.ts
// GET /api/v1/app-movil/versiones/[id]/enlace-qr — Genera enlace temporal (24 h) en IP LAN para QR

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService, AppMovilServiceError } from '@/backend/services/app-movil.service';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const { id } = await params;
    const origin = request.nextUrl.origin;
    const data = await appMovilService.generarEnlaceDescargaQr(Number(id), origin);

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
    console.error('[GET /api/v1/app-movil/versiones/:id/enlace-qr]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al generar código QR' } },
      { status: 500 }
    );
  }
}
