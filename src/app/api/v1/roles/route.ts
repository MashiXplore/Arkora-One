// src/app/api/v1/roles/route.ts
// GET  /api/v1/roles — Obtiene los roles del sistema
// POST /api/v1/roles — Crea un nuevo rol personalizado (solo Admin / permiso users:create)
// Skill: api-design-principles, security-auditor

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import {
  invalidatePermissionCache,
  requirePermission,
} from '@/backend/middleware/permission.middleware';
import { roleService } from '@/backend/services/role.service';
import { createRoleSchema } from '@/backend/validators/role.validator';

export async function GET() {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'users', 'read');
    if (denied) return denied;

    const roles = await roleService.getRoles();
    return NextResponse.json({
      success: true,
      data: roles,
      message: 'Roles obtenidos correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/roles]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'users', 'create');
    if (denied) return denied;

    const body: unknown = await request.json();
    const validation = createRoleSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.error.issues[0]?.message ?? 'Datos de rol inválidos',
          },
        },
        { status: 400 }
      );
    }

    const created = await roleService.createRole(validation.data);
    invalidatePermissionCache();

    return NextResponse.json(
      {
        success: true,
        data: created,
        message: 'Rol creado correctamente. Configura sus permisos en la matriz.',
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes(':')) {
      const [code, message] = error.message.split(':');
      const status = code === 'DUPLICATE_ROLE' ? 409 : 400;
      return NextResponse.json({ success: false, error: { code, message } }, { status });
    }
    console.error('[POST /api/v1/roles]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error al crear el rol' } },
      { status: 500 }
    );
  }
}
