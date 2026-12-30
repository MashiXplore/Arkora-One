// src/frontend/hooks/useAuth.ts
// Hook de autenticación, sesión actual y permisos efectivos RBAC del usuario
// Skill: react-modernization

'use client';

import { useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authService } from '@/frontend/services/auth.service';
import type { UpdateMeInput } from '@/backend/validators/user.validator';
import type { PermisoModuloItem } from '@/types/app-movil.types';

export const AUTH_ME_QUERY_KEY = ['auth-me'];
export const AUTH_PERMISSIONS_QUERY_KEY = ['auth-me-permisos'];

export interface ModuleRouteEntry {
  slug: string;
  href: string;
  aliases?: string[];
}

/** Mapa único de módulos oficiales a rutas del Dashboard en orden prioritario */
export const MODULE_ROUTE_MAP: ModuleRouteEntry[] = [
  { slug: 'dashboard', href: '/dashboard' },
  { slug: 'users', href: '/users' },
  { slug: 'funcionarios', href: '/funcionarios' },
  { slug: 'inventory', href: '/inventory' },
  { slug: 'agente-arkora', href: '/agente-arkora' },
  {
    slug: 'work-orders',
    href: '/work-orders',
    aliases: ['/ordenes', '/assignments', '/bitacora'],
  },
  { slug: 'informes', href: '/informes' },
  { slug: 'incidents', href: '/incidents' },
  { slug: 'visitas', href: '/visitas' },
  { slug: 'app-movil', href: '/app-movil' },
  { slug: 'reports', href: '/reports' },
  { slug: 'settings', href: '/settings' },
];

export function normalizeRoleName(role: string | undefined | null): string {
  if (!role) return '';
  return role
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function resolveModuleSlugFromPath(pathname: string): string | null {
  for (const entry of MODULE_ROUTE_MAP) {
    if (pathname === entry.href || pathname.startsWith(`${entry.href}/`)) {
      return entry.slug;
    }
    if (
      entry.aliases?.some(
        (alias) => pathname === alias || pathname.startsWith(`${alias}/`)
      )
    ) {
      return entry.slug;
    }
  }
  return null;
}

export function useAuth() {
  const { data: session, isLoading, refetch } = useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => authService.getMe(),
    staleTime: 1000 * 60 * 5,
  });

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
  });

  return {
    session,
    isLoading,
    refetch,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}

export function useMyPermissions() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: AUTH_PERMISSIONS_QUERY_KEY,
    queryFn: () => authService.getMyPermissions(),
    staleTime: 1000 * 30,
  });

  const session = data?.user ?? null;
  const permisos: PermisoModuloItem[] = useMemo(() => data?.permisos ?? [], [data?.permisos]);
  const isAdmin = normalizeRoleName(session?.role) === 'ADMINISTRADOR';

  const permMap = useMemo(() => {
    const map = new Map<string, PermisoModuloItem>();
    for (const p of permisos) {
      map.set(p.slug, p);
    }
    return map;
  }, [permisos]);

  const canRead = useCallback(
    (slug: string): boolean => {
      if (isAdmin) return true;
      return permMap.get(slug)?.canRead ?? false;
    },
    [isAdmin, permMap]
  );

  const canCreate = useCallback(
    (slug: string): boolean => {
      if (isAdmin) return true;
      return permMap.get(slug)?.canCreate ?? false;
    },
    [isAdmin, permMap]
  );

  const canUpdate = useCallback(
    (slug: string): boolean => {
      if (isAdmin) return true;
      return permMap.get(slug)?.canUpdate ?? false;
    },
    [isAdmin, permMap]
  );

  const canDelete = useCallback(
    (slug: string): boolean => {
      if (isAdmin) return true;
      return permMap.get(slug)?.canDelete ?? false;
    },
    [isAdmin, permMap]
  );

  const firstAllowedHref = useMemo<string | null>(() => {
    if (isAdmin) return '/dashboard';
    const first = MODULE_ROUTE_MAP.find((entry) => permMap.get(entry.slug)?.canRead);
    return first?.href ?? null;
  }, [isAdmin, permMap]);

  return {
    session,
    permisos,
    isLoading,
    isAdmin,
    canRead,
    canCreate,
    canUpdate,
    canDelete,
    firstAllowedHref,
    refetch,
  };
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateMeInput) => authService.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: AUTH_PERMISSIONS_QUERY_KEY });
    },
  });
}
