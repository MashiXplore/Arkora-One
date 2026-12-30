// src/frontend/hooks/usePermissions.ts
// Hooks para gestión de roles personalizados y matriz de permisos RBAC
// Skill: react-modernization

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roleService } from '@/frontend/services/role.service';
import type {
  CreateRolePayload,
  UpdatePermissionPayload,
  UpdateRolePayload,
} from '@/types/role.types';
import { USERS_QUERY_KEY } from './useUsers';
import { AUTH_PERMISSIONS_QUERY_KEY } from './useAuth';

export function usePermissions() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: () => roleService.getPermissions(),
  });
}

export function useUpdatePermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePermissionPayload) => roleService.updatePermission(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      queryClient.invalidateQueries({ queryKey: AUTH_PERMISSIONS_QUERY_KEY });
    },
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) => roleService.createRole(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      queryClient.invalidateQueries({ queryKey: AUTH_PERMISSIONS_QUERY_KEY });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateRolePayload }) =>
      roleService.updateRole(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      queryClient.invalidateQueries({ queryKey: AUTH_PERMISSIONS_QUERY_KEY });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roleService.deleteRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      queryClient.invalidateQueries({ queryKey: AUTH_PERMISSIONS_QUERY_KEY });
    },
  });
}

export function useSeedDemoUsers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => roleService.seedDemoUsers(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
  });
}
