// src/backend/validators/bitacora.validator.ts
// Esquemas Zod para validación de Bitácora Técnica y Movimientos Internos
// Skill: api-design-principles, typescript-pro

import { z } from 'zod';

export const tipoEventoBitacoraEnum = z.enum([
  'recepcion_tecnico',
  'laboratorio',
  'prestamo',
  'trasvase_pieza',
  'cambio_repuesto',
  'observacion',
]);

export const estadoBitacoraEnum = z.enum([
  'activo',
  'en_laboratorio',
  'prestado',
  'devuelto',
  'finalizado',
]);

const optionalPositiveInt = z.preprocess(
  (val) => (val === '' || val === null || val === undefined || Number(val) === 0 ? null : Number(val)),
  z.number().int().positive().nullable().optional()
);

const optionalDate = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? null : val),
  z
    .string()
    .or(z.date())
    .nullable()
    .optional()
    .transform((val) => (val ? new Date(val) : null))
);

export const createBitacoraSchema = z
  .object({
    tipo_evento: tipoEventoBitacoraEnum.default('observacion'),
    estado: estadoBitacoraEnum.optional(),
    titulo: z
      .string({ required_error: 'El título del movimiento es obligatorio' })
      .trim()
      .min(3, 'El título debe tener al menos 3 caracteres')
      .max(200, 'El título no puede superar los 200 caracteres'),
    descripcion: z
      .string({ required_error: 'El detalle técnico es obligatorio' })
      .trim()
      .min(5, 'Describe el movimiento técnico (mínimo 5 caracteres)'),
    componente: z.string().trim().max(150).optional().nullable(),
    observaciones: z.string().trim().optional().nullable(),
    fecha_evento: optionalDate,
    fecha_retorno_estimada: optionalDate,
    equipo_id: z.coerce
      .number({ required_error: 'Debe seleccionar el equipo principal' })
      .int()
      .positive('Debe seleccionar un equipo válido'),
    equipo_destino_id: optionalPositiveInt,
    funcionario_id: optionalPositiveInt,
    tecnico_id: optionalPositiveInt,
  })
  .superRefine((data, ctx) => {
    if (data.tipo_evento === 'trasvase_pieza') {
      if (!data.equipo_destino_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Seleccione el equipo destino que recibe la pieza',
          path: ['equipo_destino_id'],
        });
      } else if (data.equipo_destino_id === data.equipo_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'El equipo destino debe ser diferente al equipo origen',
          path: ['equipo_destino_id'],
        });
      }
      if (!data.componente || data.componente.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Indique el componente transferido',
          path: ['componente'],
        });
      }
    }

    if (data.tipo_evento === 'prestamo' && !data.funcionario_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Seleccione el funcionario al que se presta el equipo',
        path: ['funcionario_id'],
      });
    }
  });

export const updateBitacoraSchema = z.object({
  tipo_evento: tipoEventoBitacoraEnum.optional(),
  estado: estadoBitacoraEnum.optional(),
  titulo: z.string().trim().min(3).max(200).optional(),
  descripcion: z.string().trim().min(5).optional(),
  componente: z.string().trim().max(150).optional().nullable(),
  observaciones: z.string().trim().optional().nullable(),
  fecha_retorno_estimada: optionalDate,
  fecha_retorno_real: optionalDate,
  equipo_destino_id: optionalPositiveInt,
  funcionario_id: optionalPositiveInt,
  tecnico_id: optionalPositiveInt,
  marcar_devuelto: z.boolean().optional(),
  marcar_finalizado: z.boolean().optional(),
});

export type CreateBitacoraInput = z.infer<typeof createBitacoraSchema>;
export type UpdateBitacoraInput = z.infer<typeof updateBitacoraSchema>;
