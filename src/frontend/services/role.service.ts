// src/frontend/services/role.service.ts
// Servicio frontend para operaciones de Roles y Permisos (RBAC)
// Skill: typescript-pro, react-modernization

import type { ApiResponse } from '@/types/api.types';
import type {
  CreateRolePayload,
  RoleWithPermissions,
  UpdatePermissionPayload,
  UpdateRolePayload,
} from '@/types/role.types';
import type { Role } from '@/types/user.types';

export const roleService = {
  /** Obtiene todos los roles del sistema */
  async getRoles(): Promise<Role[]> {
    const res = await fetch('/api/v1/roles');
    const json: ApiResponse<Role[]> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
    return json.data;
  },

  /** Obtiene la matriz completa de permisos por rol */
  async getPermissions(): Promise<RoleWithPermissions[]> {
    const res = await fetch('/api/v1/permissions');
    const json: ApiResponse<RoleWithPermissions[]> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
    return json.data;
  },

  /** Crea un nuevo rol personalizado (inicia sin módulos habilitados) */
  async createRole(payload: CreateRolePayload): Promise<RoleWithPermissions> {
    const res = await fetch('/api/v1/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json: ApiResponse<RoleWithPermissions> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
    return json.data;
  },

  /** Actualiza nombre o descripción de un rol personalizado */
  async updateRole(id: number, payload: UpdateRolePayload): Promise<Role> {
    const res = await fetch(`/api/v1/roles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json: ApiResponse<Role> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
    return json.data;
  },

  /** Elimina un rol personalizado sin usuarios asignados */
  async deleteRole(id: number): Promise<void> {
    const res = await fetch(`/api/v1/roles/${id}`, {
      method: 'DELETE',
    });
    const json: ApiResponse<null> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
  },

  /** Actualiza un permiso específico */
  async updatePermission(payload: UpdatePermissionPayload): Promise<void> {
    const res = await fetch('/api/v1/permissions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json: ApiResponse<unknown> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
  },

  /** Genera usuarios por defecto para los roles base */
  async seedDemoUsers(): Promise<void> {
    const res = await fetch('/api/v1/users/seed', { method: 'POST' });
    const json: ApiResponse<unknown> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
  },
};
