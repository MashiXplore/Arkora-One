// src/app/api/v1/app-movil/descargar/route.ts
// GET /api/v1/app-movil/descargar — Descarga directa del instalador Arkora_Movil.apk integrado (estilo Agente Arkora)

import fs from 'fs';
import { Readable } from 'stream';
import { NextRequest, NextResponse } from 'next/server';
import { verifyApkDownloadToken, verifySession } from '@/backend/middleware/auth.middleware';
import { appMovilRepository } from '@/backend/repositories/app-movil.repository';
import {
  appMovilService,
  BUILTIN_APK_ARCHIVO_NOMBRE,
} from '@/backend/services/app-movil.service';
import {
  appMovilStorageService,
  getBuiltInCompiledApkInfo,
} from '@/backend/services/app-movil-storage.service';

export async function GET(request: NextRequest) {
  try {
    const qrToken = request.nextUrl.searchParams.get('token');
    const verParam = Number(request.nextUrl.searchParams.get('v') ?? '1');

    let authorized = false;
    if (qrToken && Number.isInteger(verParam) && verParam > 0) {
      authorized = await verifyApkDownloadToken(qrToken, verParam);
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
            message: 'Enlace expirado o sin sesión activa. Genere un nuevo QR desde el sistema web.',
          },
        },
        { status: 401 }
      );
    }

    const registered = await appMovilService.ensureBuiltInApkRegistered();
    const builtIn = getBuiltInCompiledApkInfo();

    let fullPath: string;
    let size: number;
    let fileName = BUILTIN_APK_ARCHIVO_NOMBRE;
    let sha256 = '';

    if (builtIn) {
      fullPath = builtIn.fullPath;
      size = builtIn.size;
      sha256 = builtIn.sha256;
      if (registered) {
        await appMovilRepository.incrementDownloads(registered.id).catch(() => null);
      }
    } else {
      const latest = await appMovilRepository.findLatestActiveVersion();
      if (!latest) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'APK_NOT_FOUND',
              message: 'El instalador APK aún no ha sido compilado en storage/app-movil',
            },
          },
          { status: 404 }
        );
      }
      const streamInfo = appMovilStorageService.readApkStreamInfo(latest.archivo_ruta);
      fullPath = streamInfo.fullPath;
      size = streamInfo.size;
      fileName = latest.archivo_nombre;
      sha256 = latest.sha256;
      await appMovilRepository.incrementDownloads(latest.id).catch(() => null);
    }

    const nodeStream = fs.createReadStream(fullPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': String(size),
        'X-APK-SHA256': sha256,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/descargar]', error);
    return NextResponse.json(
      { success: false, error: { code: 'DOWNLOAD_ERROR', message: 'Error al descargar el APK' } },
      { status: 500 }
    );
  }
}
