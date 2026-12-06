// src/backend/validators/app-movil.validator.ts
// Esquemas Zod para Auth Móvil, Versiones APK, Dispositivos y Configuración Institucional

import { z } from 'zod';

export const mobileDeviceSchema = z.object({
  device_id: z.string().trim().min(3, 'Identificador de dispositivo inválido').max(120),
  nombre_equipo: z.string().trim().max(150).optional().nullable(),
  marca_modelo: z.string().trim().max(150).optional().nullable(),
  android_version: z.string().trim().max(50).optional().nullable(),
  app_version: z.string().trim().max(30).optional().nullable(),
});

export const mobileLoginSchema = z.object({
  email: z.string().trim().min(3, 'Ingrese su correo o usuario'),
  password: z.string().min(1, 'Ingrese su contraseña'),
  dispositivo: mobileDeviceSchema,
});

export const mobileRefreshSchema = z.object({
  refreshToken: z.string().trim().min(20, 'Refresh token inválido'),
  app_version: z.string().trim().max(30).optional().nullable(),
});

export const mobileLogoutSchema = z.object({
  refreshToken: z.string().trim().optional().nullable(),
  revocarTodos: z.boolean().optional().default(false),
});

export const createAppMovilVersionMetaSchema = z.object({
  version_nombre: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/, 'Formato de versión inválido (use X.Y.Z)'),
  version_codigo: z.coerce.number().int().min(1, 'El código numérico de versión debe ser mayor a 0'),
  notas: z.string().trim().max(5000).optional().nullable(),
  obligatoria: z.boolean().optional().default(false),
  activa: z.boolean().optional().default(true),
});

export const updateAppMovilVersionSchema = z.object({
  version_nombre: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/, 'Formato de versión inválido (use X.Y.Z)')
    .optional(),
  notas: z.string().trim().max(5000).optional().nullable(),
  obligatoria: z.boolean().optional(),
  activa: z.boolean().optional(),
});

export const revocarDispositivoSchema = z.object({
  revocado: z.boolean().default(true),
});

export const mobileAppConfigSchema = z.object({
  modulos: z.object({
    equipos: z.boolean().default(true),
    funcionarios: z.boolean().default(true),
    ordenes: z.boolean().default(true),
    informes: z.boolean().default(true),
    escanerQr: z.boolean().default(true),
    administracion: z.boolean().default(true),
  }),
  permitirFotosCamara: z.boolean().default(true),
  permitirCompartirPdf: z.boolean().default(true),
  avisoOperativo: z.string().trim().max(500).default(''),
  urlServidorSugerida: z.string().trim().max(255).nullable().optional(),
});

export type MobileAppConfigInput = z.infer<typeof mobileAppConfigSchema>;

const firmaConfigSchema = z.object({
  id: z.string().min(1),
  cargo: z.string().min(1),
  nombre: z.string().optional().default(''),
  aclaracion: z.string().min(1),
  dependencia: z.string().optional(),
  leyenda: z.string().optional(),
});

export const systemConfigSchema = z.object({
  firmasOrdenes: z.array(firmaConfigSchema),
  firmasInformes: z.array(firmaConfigSchema),
  firmasAsignaciones: z.array(firmaConfigSchema),
  institucion: z.object({
    nombre: z.string().min(1),
    subtitulo: z.string().default(''),
    departamento: z.string().default(''),
    ciudad: z.string().default(''),
    logoSistema: z.string().nullable().optional(),
    logoInformes: z.string().nullable().optional(),
    usarLogoSistemaComoPrincipal: z.boolean().optional().default(true),
  }),
});

export type MobileLoginInput = z.infer<typeof mobileLoginSchema>;
export type MobileRefreshInput = z.infer<typeof mobileRefreshSchema>;
export type CreateAppMovilVersionMetaInput = z.infer<typeof createAppMovilVersionMetaSchema>;
export type UpdateAppMovilVersionInput = z.infer<typeof updateAppMovilVersionSchema>;
export type SystemConfigInput = z.infer<typeof systemConfigSchema>;
