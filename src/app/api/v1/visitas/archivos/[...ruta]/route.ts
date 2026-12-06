// src/app/api/v1/visitas/archivos/[...ruta]/route.ts
// GET /api/v1/visitas/archivos/[...ruta] — Entrega segura y autenticada de fotografías y PDFs firmados

import fs from 'node:fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { visitaStorageService } from '@/backend/services/visita-storage.service';
import { unauthorizedResponse } from '@/backend/utils/api-error';

interface RouteContext {
  params: Promise<{ ruta: string[] }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession();
    if (!session) return unauthorizedResponse();

    const { ruta } = await params;
    const { fullPath, contentType, filename } = visitaStorageService.resolveSafeFilePath(ruta);
    const fileBuffer = await fs.readFile(fullPath);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Archivo no encontrado';
    return NextResponse.json(
      { success: false, error: { code: 'FILE_NOT_FOUND', message } },
      { status: 404 }
    );
  }
}
