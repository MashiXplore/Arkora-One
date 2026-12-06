// src/backend/validators/visita.validator.ts
// Esquemas de validación Zod para el módulo de Visitas a Agencias (Backend + Frontend)
// Cumple Regla 4 y Validaciones V1-V11 del plan aprobado

import { z } from 'zod';

const optionalInt = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
  z.number().int().positive().nullable().optional()
);

const optionalStr = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v === undefined || v === null ? null : v.trim() === '' ? null : v.trim()));

export const visitaParticipanteSchema = z.object({
  id: z.number().int().positive().optional(),
  rol: z.enum(['para', 'via', 'de', 'copia']),
  nombre: z
    .string({ required_error: 'El nombre del participante es obligatorio' })
    .trim()
    .min(2, 'Nombre de participante demasiado corto')
    .max(150, 'Máximo 150 caracteres'),
  cargo: optionalStr,
  orden: z.number().int().min(0).default(0),
});

export const visitaEquipoSchema = z.object({
  id: z.number().int().positive().optional(),
  funcionario_id: optionalInt,
  funcionario_nombre: z
    .string({ required_error: 'El funcionario es obligatorio en cada fila' })
    .trim()
    .min(2, 'Nombre de funcionario obligatorio')
    .max(150),
  funcionario_cargo: optionalStr,
  cpu_equipo_id: optionalInt,
  cpu_codigo: optionalStr,
  pantalla_equipo_id: optionalInt,
  pantalla_codigo: optionalStr,
  mant_hardware: z.boolean().default(false),
  act_software: z.boolean().default(false),
  revision: z.boolean().default(false),
  detalle_software: optionalStr,
  observacion: optionalStr,
  cambio_detectado: optionalStr,
  orden: z.number().int().min(0).default(0),
});

export const visitaTrabajoSchema = z.object({
  id: z.number().int().positive().optional(),
  categoria: z.enum(['hardware', 'software', 'general']).default('hardware'),
  descripcion: z
    .string({ required_error: 'La descripción del trabajo es obligatoria' })
    .trim()
    .min(3, 'Describe el trabajo realizado')
    .max(300),
  orden: z.number().int().min(0).default(0),
});

export const visitaRecomendacionSchema = z.object({
  id: z.number().int().positive().optional(),
  texto: z
    .string({ required_error: 'El texto de la recomendación es obligatorio' })
    .trim()
    .min(3, 'Escribe una recomendación o observación válida')
    .max(2000),
  orden: z.number().int().min(0).default(0),
});

export const visitaIncidenciaSchema = z.object({
  id: z.number().int().positive().optional(),
  motivo: z
    .string({ required_error: 'El motivo de visita por incidencia es obligatorio' })
    .trim()
    .min(3, 'Indica el motivo de la incidencia')
    .max(300),
  equipo_id: optionalInt,
  activo_descripcion: optionalStr,
  diagnostico: optionalStr,
  solucion: optionalStr,
  incidencia_id: optionalInt,
  orden: z.number().int().min(0).default(0),
});

export const createVisitaSchema = z
  .object({
    agencia_id: z.preprocess(
      (val) => Number(val),
      z
        .number({ required_error: 'Selecciona una agencia' })
        .int()
        .positive('Selecciona una agencia válida')
    ),
    fecha_visita: z
      .string({ required_error: 'La fecha de visita es obligatoria' })
      .min(8, 'Ingresa una fecha válida'),
    incluye_mant_hardware: z.boolean().default(false),
    incluye_act_software: z.boolean().default(false),
    incluye_revision: z.boolean().default(false),
    incluye_incidencia: z.boolean().default(false),
    referencia: optionalStr,
    antecedentes: optionalStr,
    introduccion: optionalStr,
    visita_anterior_id: optionalInt,
    escanear_agente: z.boolean().default(false),
    incluir_reporte_agente: z.boolean().default(false),
    participantes: z.array(visitaParticipanteSchema).default([]),
    equipos: z.array(visitaEquipoSchema).default([]),
    trabajos: z.array(visitaTrabajoSchema).default([]),
    recomendaciones: z.array(visitaRecomendacionSchema).default([]),
    incidencias: z.array(visitaIncidenciaSchema).default([]),
  })
  .superRefine((data, ctx) => {
    // V1: Al menos un tipo de trabajo marcado
    if (
      !data.incluye_mant_hardware &&
      !data.incluye_act_software &&
      !data.incluye_revision &&
      !data.incluye_incidencia
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Debes seleccionar al menos un tipo de trabajo para la visita',
        path: ['incluye_mant_hardware'],
      });
    }
  });

export const updateVisitaSchema = z
  .object({
    fecha_visita: z.string().min(8).optional(),
    incluye_mant_hardware: z.boolean().optional(),
    incluye_act_software: z.boolean().optional(),
    incluye_revision: z.boolean().optional(),
    incluye_incidencia: z.boolean().optional(),
    referencia: optionalStr,
    antecedentes: optionalStr,
    introduccion: optionalStr,
    visita_anterior_id: optionalInt,
    escanear_agente: z.boolean().optional(),
    incluir_reporte_agente: z.boolean().optional(),
    participantes: z.array(visitaParticipanteSchema).optional(),
    equipos: z.array(visitaEquipoSchema).optional(),
    trabajos: z.array(visitaTrabajoSchema).optional(),
    recomendaciones: z.array(visitaRecomendacionSchema).optional(),
    incidencias: z.array(visitaIncidenciaSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const hasFlags =
      data.incluye_mant_hardware !== undefined ||
      data.incluye_act_software !== undefined ||
      data.incluye_revision !== undefined ||
      data.incluye_incidencia !== undefined;
    if (
      hasFlags &&
      !data.incluye_mant_hardware &&
      !data.incluye_act_software &&
      !data.incluye_revision &&
      !data.incluye_incidencia
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La visita debe tener al menos un tipo de trabajo activo',
        path: ['incluye_mant_hardware'],
      });
    }
  });

export const createCatalogoTrabajoSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del trabajo es obligatorio' })
    .trim()
    .min(3, 'Mínimo 3 caracteres')
    .max(200, 'Máximo 200 caracteres'),
  categoria: z.enum(['hardware', 'software', 'general']).default('hardware'),
});

export const sincronizarEquipoVisitaSchema = z.object({
  equipoId: z.preprocess((v) => Number(v), z.number().int().positive()),
  funcionarioId: optionalInt,
});

export type CreateVisitaInput = z.infer<typeof createVisitaSchema>;
export type UpdateVisitaInput = z.infer<typeof updateVisitaSchema>;
export type CreateCatalogoTrabajoInput = z.infer<typeof createCatalogoTrabajoSchema>;
