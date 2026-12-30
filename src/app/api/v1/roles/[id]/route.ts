// src/app/api/v1/roles/[id]/route.ts
// PUT    /api/v1/roles/[id] — Actualiza nombre/descripción de un rol personalizado
// DELETE /api/v1/roles/[id] — Elimina un rol personalizado sin usuarios asignados
// Skill: api-design-principles, security-auditor

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import {
  invalidatePermissionCache,
  requirePermission,
} from '@/backend/middleware/permission.middleware';
import { roleService } from '@/backend/services/role.service';
import { updateRoleSchema } from '@/backend/validators/role.validator';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'users', 'update');
    if (denied) return denied;

    const { id } = await context.params;
    const roleId = Number(id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_ID', message: 'ID de rol inválido' } },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();
    const validation = updateRoleSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.error.issues[0]?.message ?? 'Datos inválidos',
          },
        },
        { status: 400 }
      );
    }

    const updated = await roleService.updateRole(roleId, validation.data);
    invalidatePermissionCache();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Rol actualizado correctamente',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes(':')) {
      const [code, message] = error.message.split(':');
      const status =
        code === 'NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : code === 'DUPLICATE_ROLE' ? 409 : 400;
      return NextResponse.json({ success: false, error: { code, message } }, { status });
    }
    console.error('[PUT /api/v1/roles/[id]]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al actualizar el rol' } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'users', 'delete');
    if (denied) return denied;

    const { id } = await context.params;
    const roleId = Number(id);
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_ID', message: 'ID de rol inválido' } },
        { status: 400 }
      );
    }

    await roleService.deleteRole(roleId);
    invalidatePermissionCache();

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Rol eliminado correctamente',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes(':')) {
      const [code, message] = error.message.split(':');
      const status =
        code === 'NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : code === 'CONFLICT' ? 409 : 400;
      return NextResponse.json({ success: false, error: { code, message } }, { status });
    }
    console.error('[DELETE /api/v1/roles/[id]]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al eliminar el rol' } },
      { status: 500 }
    );
  }
}
