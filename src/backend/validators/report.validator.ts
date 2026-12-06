// src/backend/validators/report.validator.ts
// Esquemas de validación Zod para el módulo de reportes
// Skill: api-design-principles, typescript-pro

import { z } from 'zod';

export const reportTypeEnum = z.enum([
  'inventario_general',
  'equipos_obsolescencia',
  'equipos_stock',
  'dotacion_funcionarios',
  'ordenes_mantenimiento',
  'productividad_tecnicos',
  'equipos_reincidentes',
  'bajas_raee',
  'informes_tecnicos',
]);

export const getReportQuerySchema = z.object({
  type: reportTypeEnum.default('inventario_general'),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sucursalId: z.coerce.number().int().positive().optional(),
  agenciaId: z.coerce.number().int().positive().optional(),
  tipoEquipoId: z.coerce.number().int().positive().optional(),
  marcaId: z.coerce.number().int().positive().optional(),
  estadoOperativo: z.enum(['operativo', 'en_mantenimiento', 'de_baja', 'en_desuso']).optional(),
  estadoOrden: z.enum(['creado', 'en_proceso', 'finalizado', 'entregado', 'cancelado']).optional(),
  tipoServicio: z
    .enum([
      'reparacion',
      'mantenimiento_preventivo',
      'mantenimiento_correctivo',
      'diagnostico',
      'instalacion',
    ])
    .optional(),
  prioridad: z.enum(['baja', 'media', 'alta', 'urgente']).optional(),
  tecnicoId: z.coerce.number().int().positive().optional(),
  funcionarioId: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(1000).default(50),
});

export type GetReportQueryInput = z.infer<typeof getReportQuerySchema>;
