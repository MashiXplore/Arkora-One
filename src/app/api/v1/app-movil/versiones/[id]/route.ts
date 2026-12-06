// src/app/api/v1/app-movil/versiones/[id]/route.ts
// GET, PUT, DELETE para versión APK específica

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { appMovilService, AppMovilServiceError } from '@/backend/services/app-movil.service';
import { updateAppMovilVersionSchema } from '@/backend/validators/app-movil.validator';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'read');
    if (denied) return denied;

    const { id } = await params;
    const version = await appMovilService.obtenerVersion(Number(id));

    return NextResponse.json({
      success: true,
      data: version,
      message: 'Versión obtenida correctamente',
    });
  } catch (error) {
    if (error instanceof AppMovilServiceError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al obtener versión' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'update');
    if (denied) return denied;

    const { id } = await params;
    const body = await request.json();
    const parsed = updateAppMovilVersionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0].message },
        },
        { status: 400 }
      );
    }

    const updated = await appMovilService.actualizarVersion(Number(id), parsed.data);
    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Versión APK actualizada correctamente',
    });
  } catch (error) {
    if (error instanceof AppMovilServiceError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al actualizar versión' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await verifySession(request);
    const denied = await requirePermission(session, 'app-movil', 'delete');
    if (denied) return denied;

    const { id } = await params;
    await appMovilService.eliminarVersion(Number(id));

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Versión APK eliminada correctamente',
    });
  } catch (error) {
    if (error instanceof AppMovilServiceError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al eliminar versión' } },
      { status: 500 }
    );
  }
}
