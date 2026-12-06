// src/backend/middleware/permission.middleware.ts
// Validación de permisos RBAC en servidor por rol y módulo (Web + App Móvil)
// Skill: security-auditor, api-design-principles

import { NextResponse } from 'next/server';
import { prisma } from '@/backend/db/prisma';
import type { AuthSession } from '@/types/user.types';
import type { PermisoAccion, PermisoModuloItem } from '@/types/app-movil.types';

const PERM_CACHE_TTL_MS = 15_000;
const rolePermCache = new Map<string, { items: PermisoModuloItem[]; expiresAt: number }>();

export function normalizeRoleKey(roleName: string | undefined | null): string {
  if (!roleName) return '';
  return roleName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function isAdminRole(roleName: string | undefined | null): boolean {
  return normalizeRoleKey(roleName) === 'ADMINISTRADOR';
}

export function invalidatePermissionCache(): void {
  rolePermCache.clear();
}

/** Obtiene la matriz efectiva de permisos para un rol desde MySQL con caché corta */
export async function getPermisosForRole(roleName: string): Promise<PermisoModuloItem[]> {
  const key = normalizeRoleKey(roleName);
  const now = Date.now();
  const cached = rolePermCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.items;
  }

  const [roles, modules] = await Promise.all([
    prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { module: true },
        },
      },
    }),
    prisma.module.findMany({ orderBy: { id: 'asc' } }),
  ]);

  const matchedRole = roles.find((r) => normalizeRoleKey(r.name) === key);
  const admin = key === 'ADMINISTRADOR';

  const items: PermisoModuloItem[] = modules.map((mod) => {
    if (admin) {
      return {
        slug: mod.slug,
        nombre: mod.name,
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: true,
      };
    }

    const rp = matchedRole?.rolePermissions.find((p) => p.moduleId === mod.id);
    return {
      slug: mod.slug,
      nombre: mod.name,
      canCreate: rp?.canCreate ?? false,
      canRead: rp?.canRead ?? true,
      canUpdate: rp?.canUpdate ?? false,
      canDelete: rp?.canDelete ?? false,
    };
  });

  rolePermCache.set(key, { items, expiresAt: now + PERM_CACHE_TTL_MS });
  return items;
}

/** Evalúa booleano de permiso para un rol, módulo y acción */
export async function hasModulePermission(
  roleName: string,
  moduleSlug: string,
  action: PermisoAccion
): Promise<boolean> {
  if (isAdminRole(roleName)) return true;

  const permisos = await getPermisosForRole(roleName);
  const found = permisos.find((p) => p.slug === moduleSlug);
  if (!found) {
    return action === 'read';
  }

  switch (action) {
    case 'create':
      return found.canCreate;
    case 'read':
      return found.canRead;
    case 'update':
      return found.canUpdate;
    case 'delete':
      return found.canDelete;
    default:
      return false;
  }
}

/**
 * Helper para Route Handlers:
 * Devuelve `null` si la sesión tiene permiso; de lo contrario retorna `NextResponse` 401 o 403.
 */
export async function requirePermission(
  session: AuthSession | null,
  moduleSlug: string,
  action: PermisoAccion
): Promise<NextResponse | null> {
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
      { status: 401 }
    );
  }

  const allowed = await hasModulePermission(session.role, moduleSlug, action);
  if (!allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Su rol (${session.role}) no tiene permiso de ${action} en este módulo`,
        },
      },
      { status: 403 }
    );
  }

  return null;
}
