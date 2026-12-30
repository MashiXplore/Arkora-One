// src/backend/services/role.service.ts
// Lógica de negocio para la gestión de roles y matriz de permisos RBAC
// Skill: api-design-principles, typescript-pro

import { roleRepository } from '@/backend/repositories/role.repository';
import type {
  CreateRoleInput,
  UpdatePermissionInput,
  UpdateRoleInput,
} from '@/backend/validators/role.validator';

export const roleService = {
  async getRoles() {
    return roleRepository.findAll();
  },

  async getPermissionsMatrix() {
    return roleRepository.findAllWithPermissions();
  },

  async createRole(data: CreateRoleInput) {
    return roleRepository.createRole(data);
  },

  async updateRole(id: number, data: UpdateRoleInput) {
    return roleRepository.updateRole(id, data);
  },

  async deleteRole(id: number) {
    return roleRepository.deleteRole(id);
  },

  async updatePermission(data: UpdatePermissionInput) {
    return roleRepository.updatePermission(data);
  },

  async seedDemoUsers() {
    return roleRepository.seedDemoUsers();
  },
};
