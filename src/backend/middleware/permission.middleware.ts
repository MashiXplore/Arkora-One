// src/backend/middleware/permission.middleware.ts
// Validación estricta de permisos RBAC en servidor por rol y módulo (Web + App Móvil)
// Skill: security-auditor, api-design-principles

import { NextResponse } from 'next/server';
import { prisma } from '@/backend/db/prisma';
import {
  CANONICAL_MODULES,
  LEGACY_MERGED_SLUGS,
  getDefaultPermissionForRole,
  roleRepository,
} from '@/backend/repositories/role.repository';
import type { AuthSession } from '@/types/user.types';
import type { PermisoAccion, PermisoModuloItem } from '@/types/app-movil.types';

const PERM_CACHE_TTL_MS = 15_000;
const rolePermCache = new Map<string, { items: PermisoModuloItem[]; expiresAt: number }>();

const LEGACY_SLUG_ALIAS: Record<string, string> = {
  assignments: 'work-orders',
  bitacora: 'work-orders',
};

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

function resolveCanonicalSlug(moduleSlug: string): string {
  return LEGACY_SLUG_ALIAS[moduleSlug] ?? moduleSlug;
}

/** Obtiene la matriz efectiva de permisos para un rol desde MySQL con caché corta */
export async function getPermisosForRole(roleName: string): Promise<PermisoModuloItem[]> {
  const key = normalizeRoleKey(roleName);
  const now = Date.now();
  const cached = rolePermCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.items;
  }

  // Asegurar que los 12 módulos oficiales existan
  const canonicalModules = await roleRepository.ensureCanonicalModules();
  const canonicalOrder = new Map<string, number>(
    CANONICAL_MODULES.map((m, idx) => [m.slug, idx])
  );

  const roles = await prisma.role.findMany({
    include: {
      rolePermissions: {
        include: { module: true },
      },
    },
  });

  const matchedRole = roles.find((r) => normalizeRoleKey(r.name) === key);
  const admin = key === 'ADMINISTRADOR';

  const items: PermisoModuloItem[] = canonicalModules
    .filter((mod) => !LEGACY_MERGED_SLUGS.has(mod.slug))
    .sort((a, b) => (canonicalOrder.get(a.slug) ?? 999) - (canonicalOrder.get(b.slug) ?? 999))
    .map((mod) => {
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
      if (rp) {
        return {
          slug: mod.slug,
          nombre: mod.name,
          canCreate: rp.canCreate,
          canRead: rp.canRead,
          canUpdate: rp.canUpdate,
          canDelete: rp.canDelete,
        };
      }

      // Fallback seguro: perfil inicial del rol base o denegado (false) para roles personalizados
      const defaults = getDefaultPermissionForRole(roleName, mod.slug);
      return {
        slug: mod.slug,
        nombre: mod.name,
        ...defaults,
      };
    });

  rolePermCache.set(key, { items, expiresAt: now + PERM_CACHE_TTL_MS });
  return items;
}

/** Evalúa booleano de permiso para un rol, módulo y acción (denegación por defecto) */
export async function hasModulePermission(
  roleName: string,
  moduleSlug: string,
  action: PermisoAccion
): Promise<boolean> {
  if (isAdminRole(roleName)) return true;

  const targetSlug = resolveCanonicalSlug(moduleSlug);
  const permisos = await getPermisosForRole(roleName);
  const found = permisos.find((p) => p.slug === targetSlug);
  if (!found) {
    return false;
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

/**
 * Permite acceso si el rol tiene el permiso solicitado en AL MENOS UNO de los módulos indicados.
 * Útil para lecturas de catálogos compartidos en formularios (ej. seleccionar equipo/funcionario al crear una orden).
 */
export async function requireAnyPermission(
  session: AuthSession | null,
  moduleSlugs: string[],
  action: PermisoAccion
): Promise<NextResponse | null> {
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
      { status: 401 }
    );
  }

  if (isAdminRole(session.role)) return null;

  for (const slug of moduleSlugs) {
    if (await hasModulePermission(session.role, slug, action)) {
      return null;
    }
  }

  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: `Su rol (${session.role}) no tiene permiso de ${action} para este recurso`,
      },
    },
    { status: 403 }
  );
}
