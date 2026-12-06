// src/app/api/v1/app-movil/versiones/route.ts
// GET  /api/v1/app-movil/versiones — Lista paginada de versiones APK
// POST /api/v1/app-movil/versiones — Publicar nueva versión APK (multipart/form-data)

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService, AppMovilServiceError } from '@/backend/services/app-movil.service';
import { createAppMovilVersionMetaSchema } from '@/backend/validators/app-movil.validator';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const activaParam = searchParams.get('activa');
    const activa =
      activaParam === 'true' ? true : activaParam === 'false' ? false : undefined;

    const { versiones, pagination } = await appMovilService.listarVersiones({
      page,
      pageSize,
      search,
      activa,
    });

    return NextResponse.json({
      success: true,
      data: versiones,
      pagination,
      message: 'Versiones APK obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/app-movil/versiones]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener versiones APK' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'create');
    if (denied) return denied;
    if (!session) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const apkEntry = formData.get('apk');

    if (!apkEntry || !(apkEntry instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'MISSING_APK', message: 'Debe adjuntar un archivo .apk válido' },
        },
        { status: 400 }
      );
    }

    const rawMeta = {
      version_nombre: String(formData.get('version_nombre') ?? ''),
      version_codigo: Number(formData.get('version_codigo') ?? '0'),
      notas: formData.get('notas') ? String(formData.get('notas')) : null,
      obligatoria: String(formData.get('obligatoria') ?? 'false') === 'true',
      activa: String(formData.get('activa') ?? 'true') !== 'false',
    };

    const parsed = createAppMovilVersionMetaSchema.safeParse(rawMeta);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await apkEntry.arrayBuffer();
    const apkBuffer = Buffer.from(arrayBuffer);

    const created = await appMovilService.publicarVersion({
      meta: parsed.data,
      apkBuffer,
      subidoPor: session.userId,
    });

    return NextResponse.json(
      {
        success: true,
        data: created,
        message: `Versión v${created.version_nombre} publicada correctamente`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AppMovilServiceError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }

    console.error('[POST /api/v1/app-movil/versiones]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al publicar versión APK' } },
      { status: 500 }
    );
  }
}
