// src/backend/validators/role.validator.ts
// Esquemas Zod para validación de Roles y Permisos (RBAC)
// Skill: api-design-principles, typescript-pro

import { z } from 'zod';

export const updatePermissionSchema = z.object({
  roleId: z.number({ required_error: 'El ID de rol es obligatorio' }).int().positive(),
  moduleId: z.number({ required_error: 'El ID de módulo es obligatorio' }).int().positive(),
  canCreate: z.boolean().optional(),
  canRead: z.boolean().optional(),
  canUpdate: z.boolean().optional(),
  canDelete: z.boolean().optional(),
});

export const createRoleSchema = z.object({
  name: z
    .string({ required_error: 'El nombre del rol es obligatorio' })
    .trim()
    .min(2, 'El nombre del rol debe tener al menos 2 caracteres')
    .max(50, 'El nombre del rol no puede exceder 50 caracteres'),
  description: z
    .string()
    .trim()
    .max(255, 'La descripción no puede exceder 255 caracteres')
    .optional()
    .nullable(),
});

export const updateRoleSchema = createRoleSchema.partial();

export type UpdatePermissionInput = z.infer<typeof updatePermissionSchema>;
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
