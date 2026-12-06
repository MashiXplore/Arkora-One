// src/app/api/v1/app-movil/descargar/[id]/route.ts
// GET /api/v1/app-movil/descargar/[id] — Descarga autenticada o por token QR temporal (24 h) del paquete .apk

import fs from 'fs';
import { Readable } from 'stream';
import { NextRequest, NextResponse } from 'next/server';
import { verifyApkDownloadToken, verifySession } from '@/backend/middleware/auth.middleware';
import { appMovilRepository } from '@/backend/repositories/app-movil.repository';
import {
  ApkValidationError,
  appMovilStorageService,
} from '@/backend/services/app-movil-storage.service';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const versionId = Number(id);
    if (!Number.isInteger(versionId) || versionId <= 0) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_ID', message: 'ID de versión inválido' } },
        { status: 400 }
      );
    }

    // Permitir descarga con sesión válida (cookie o Bearer) O con token QR firmado de 24 h
    const qrToken = request.nextUrl.searchParams.get('token');
    let authorized = false;

    if (qrToken) {
      authorized = await verifyApkDownloadToken(qrToken, versionId);
    }

    if (!authorized) {
      const session = await verifySession(request);
      if (session) {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Enlace de descarga expirado o no autorizado. Genere un nuevo QR en la web.',
          },
        },
        { status: 401 }
      );
    }

    const version = await appMovilRepository.findVersionById(versionId);
    if (!version || !version.activa) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Versión APK no encontrada o inactiva' },
        },
        { status: 404 }
      );
    }

    const { fullPath, size } = appMovilStorageService.readApkStreamInfo(version.archivo_ruta);
    await appMovilRepository.incrementDownloads(version.id).catch(() => null);

    const nodeStream = fs.createReadStream(fullPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${version.archivo_nombre}"`,
        'Content-Length': String(size),
        'X-APK-SHA256': version.sha256,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof ApkValidationError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }

    console.error('[GET /api/v1/app-movil/descargar/:id]', error);
    return NextResponse.json(
      { success: false, error: { code: 'DOWNLOAD_ERROR', message: 'Error al descargar el APK' } },
      { status: 500 }
    );
  }
}
