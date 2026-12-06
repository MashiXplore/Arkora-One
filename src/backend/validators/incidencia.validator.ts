// src/backend/validators/incidencia.validator.ts
// Esquemas Zod para validación de Incidencias TI
// Skill: api-design-principles, typescript-pro

import { z } from 'zod';

export const categoriaIncidenciaEnum = z.enum([
  'hardware',
  'software',
  'red',
  'periferico',
  'usuario',
  'otro',
]);

export const severidadIncidenciaEnum = z.enum([
  'baja',
  'media',
  'alta',
  'critica',
]);

export const estadoIncidenciaEnum = z.enum([
  'abierta',
  'en_analisis',
  'escalada_orden',
  'resuelta',
  'cerrada',
]);

const optionalPositiveInt = z.preprocess(
  (val) => (val === '' || val === null || val === undefined || Number(val) === 0 ? null : Number(val)),
  z.number().int().positive().nullable().optional()
);

export const createIncidenciaSchema = z.object({
  titulo: z
    .string({ required_error: 'El título de la incidencia es obligatorio' })
    .trim()
    .min(3, 'El título debe tener al menos 3 caracteres')
    .max(200, 'El título no puede superar los 200 caracteres'),
  descripcion: z
    .string({ required_error: 'La descripción de la falla es obligatoria' })
    .trim()
    .min(5, 'Describe brevemente la incidencia (mínimo 5 caracteres)'),
  categoria: categoriaIncidenciaEnum.default('hardware'),
  severidad: severidadIncidenciaEnum.default('media'),
  equipo_id: z.coerce
    .number({ required_error: 'Debe seleccionar un equipo TI' })
    .int()
    .positive('Debe seleccionar un equipo válido'),
  funcionario_id: optionalPositiveInt,
  tecnico_id: optionalPositiveInt,
  solucion: z.string().trim().optional().nullable(),
  cerrar: z.boolean().optional().default(false),
});

export const updateIncidenciaSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(3, 'El título debe tener al menos 3 caracteres')
    .max(200, 'El título no puede superar los 200 caracteres')
    .optional(),
  descripcion: z
    .string()
    .trim()
    .min(5, 'La descripción debe tener al menos 5 caracteres')
    .optional(),
  categoria: categoriaIncidenciaEnum.optional(),
  severidad: severidadIncidenciaEnum.optional(),
  estado: estadoIncidenciaEnum.optional(),
  solucion: z.string().trim().optional().nullable(),
  tecnico_id: optionalPositiveInt,
  funcionario_id: optionalPositiveInt,
  cerrar: z.boolean().optional(),
});

export const escalarIncidenciaSchema = z.object({
  id_tecnico: optionalPositiveInt,
  prioridad: z.enum(['baja', 'media', 'alta', 'urgente']).optional(),
  tipo_servicio: z
    .enum([
      'reparacion',
      'mantenimiento_preventivo',
      'mantenimiento_correctivo',
      'diagnostico',
      'instalacion',
    ])
    .optional()
    .default('reparacion'),
  observaciones_adicionales: z.string().trim().optional(),
});

export type CreateIncidenciaInput = z.infer<typeof createIncidenciaSchema>;
export type UpdateIncidenciaInput = z.infer<typeof updateIncidenciaSchema>;
export type EscalarIncidenciaInput = z.infer<typeof escalarIncidenciaSchema>;
