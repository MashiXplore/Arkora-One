// src/agente-arkora/validators/agente-arkora.validator.ts
// Esquemas Zod para validar Perfiles de Agente, Puntos de Distribución, Paquetes y Telemetría

import { z } from 'zod';

const emptyToNull = (val: unknown) =>
  val === '' || val === null || val === undefined ? null : Number(val);
const emptyToUndefined = (val: unknown) =>
  val === '' || val === null || val === undefined ? undefined : Number(val);

export const reglaSoftwareSchema = z.object({
  nombre: z.string().min(1, 'El nombre del software es obligatorio'),
  version_minima: z.string().min(1, 'La versión mínima es obligatoria'),
  obligatorio: z.boolean().default(true),
  accion_incumple: z.enum(['alerta', 'instalar_distribuidor']).default('alerta'),
});

export const createAgentePerfilSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del agente es obligatorio' })
    .min(3, 'Mínimo 3 caracteres')
    .max(150, 'Máximo 150 caracteres'),
  descripcion: z.string().optional().nullable().or(z.literal('')),
  version: z.string().min(1, 'La versión es obligatoria').default('1.0.0'),
  punto_distribucion_id: z.preprocess(
    emptyToUndefined,
    z
      .number({ required_error: 'Selecciona un Punto de Distribución' })
      .int()
      .positive('Selecciona un Punto de Distribución válido')
  ),
  fallback_principal: z.boolean().default(true),
  intervalo_escaneo_min: z.preprocess(
    emptyToUndefined,
    z.number().int().min(5).max(1440).default(60)
  ),
  limite_ram_mb: z.preprocess(
    emptyToUndefined,
    z.number().int().min(8).max(32).default(12)
  ),
  scan_hardware: z.boolean().default(true),
  scan_discos: z.boolean().default(true),
  scan_software: z.boolean().default(true),
  scan_red: z.boolean().default(true),
  habilitar_systray: z.boolean().default(true),
  habilitar_panel_tecnico: z.boolean().default(true),
  pin_tecnico: z.string().min(4, 'PIN mínimo 4 dígitos').max(20).default('2026'),
  reglas_software: z.string().optional().nullable().or(z.literal('')),
  estado: z.boolean().default(true),
});

export const updateAgentePerfilSchema = createAgentePerfilSchema.partial();

export const createPuntoDistribucionSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del nodo es obligatorio' })
    .min(3, 'Mínimo 3 caracteres')
    .max(150),
  codigo: z
    .string({ required_error: 'El código del nodo es obligatorio' })
    .min(2, 'Mínimo 2 caracteres')
    .max(60),
  tipo: z.enum(['principal', 'pruebas', 'agencia']).default('agencia'),
  agenciaId: z.preprocess(
    emptyToNull,
    z.number().int().positive().nullable().optional()
  ),
  url_host: z
    .string({ required_error: 'El Host o IP del nodo es obligatorio' })
    .min(3, 'Ingresa una IP o Host válido'),
  puerto: z.preprocess(
    emptyToUndefined,
    z.number().int().min(1024).max(65535).default(7480)
  ),
  intervalo_sync_min: z.preprocess(
    emptyToUndefined,
    z.number().int().min(1).max(720).default(15)
  ),
  max_lote_equipos: z.preprocess(
    emptyToUndefined,
    z.number().int().min(5).max(500).default(35)
  ),
  limite_ram_mb: z.preprocess(
    emptyToUndefined,
    z.number().int().min(10).max(64).default(15)
  ),
  estado_online: z.boolean().default(true),
  estado: z.boolean().default(true),
});

export const updatePuntoDistribucionSchema = createPuntoDistribucionSchema.partial();

export const createPaqueteDistribucionSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del paquete es obligatorio' })
    .min(2, 'Mínimo 2 caracteres')
    .max(150),
  version: z.string({ required_error: 'La versión es obligatoria' }).min(1).max(50),
  editor: z.string().max(120).optional().nullable().or(z.literal('')),
  categoria: z.string().default('corporativo'),
  descripcion: z.string().optional().nullable().or(z.literal('')),
  nombre_archivo: z
    .string({ required_error: 'El nombre del instalador es obligatorio' })
    .min(3, 'Ejemplo: instalador.msi o setup.exe'),
  tamano_mb: z.preprocess(
    emptyToUndefined,
    z.number().min(0.1).max(10240).default(15.0)
  ),
  url_descarga: z.string().optional().nullable().or(z.literal('')),
  comando_instalacion: z.string().default('/S /quiet'),
  tipo_despliegue: z.enum(['obligatorio', 'catalogo']).default('catalogo'),
  punto_distribucion_id: z.preprocess(
    emptyToNull,
    z.number().int().positive().nullable().optional()
  ),
  estado: z.boolean().default(true),
});

export const updatePaqueteDistribucionSchema = createPaqueteDistribucionSchema.partial();

export const telemetriaSyncSchema = z.object({
  token_agente: z.string().optional(),
  perfil_id: z.preprocess(emptyToNull, z.number().int().nullable().optional()),
  punto_distribucion_id: z.preprocess(emptyToNull, z.number().int().nullable().optional()),
  numero_serie_detectado: z.string().min(1),
  asset_tag_detectado: z.string().min(1),
  hostname: z.string().min(1),
  usuario_actual: z.string().optional().nullable(),
  dominio_red: z.string().optional().nullable(),
  fabricante: z.string().optional().nullable(),
  modelo_equipo: z.string().optional().nullable(),
  tipo_equipo: z.string().optional().nullable(),
  placa_base: z.string().optional().nullable(),
  bios_version: z.string().optional().nullable(),
  sistema_operativo: z.string().default('Windows 11 Pro 64-bit'),
  os_build_version: z.string().optional().nullable(),
  os_arquitectura: z.string().optional().nullable(),
  os_fecha_instalacion: z.string().optional().nullable(),
  os_activacion: z.string().optional().nullable(),
  tiempo_encendido: z.string().optional().nullable(),
  ip_local: z.string().optional().nullable(),
  mac_address: z.string().optional().nullable(),
  gateway: z.string().optional().nullable(),
  dns_servers: z.string().optional().nullable(),
  dhcp: z.string().optional().nullable(),
  ipv6: z.string().optional().nullable(),
  ssid_wifi: z.string().optional().nullable(),
  cpu_modelo: z.string().optional().nullable(),
  cpu_nucleos: z.preprocess(emptyToUndefined, z.number().int().optional()),
  cpu_hilos: z.preprocess(emptyToUndefined, z.number().int().optional()),
  cpu_frecuencia_mhz: z.preprocess(emptyToUndefined, z.number().int().optional()),
  cpu_socket: z.string().optional().nullable(),
  cpu_uso_pct: z.preprocess(emptyToUndefined, z.number().int().optional()),
  gpu_nombre: z.string().optional().nullable(),
  gpu_procesador: z.string().optional().nullable(),
  gpu_vram_mb: z.preprocess(emptyToUndefined, z.number().optional()),
  gpu_driver_version: z.string().optional().nullable(),
  gpu_resolucion: z.string().optional().nullable(),
  ram_total_gb: z.preprocess(emptyToUndefined, z.number().default(8)),
  ram_usada_mb: z.preprocess(emptyToUndefined, z.number().int().optional()),
  ram_libre_mb: z.preprocess(emptyToUndefined, z.number().int().optional()),
  ram_uso_pct: z.preprocess(emptyToUndefined, z.number().optional()),
  ram_detalle_slots: z.string().optional().nullable(),
  ram_agente_mb: z.preprocess(emptyToUndefined, z.number().default(3.8)),
  top_procesos: z.string().optional().nullable(),
  antivirus_nombre: z.string().optional().nullable(),
  firewall_perfiles: z.string().optional().nullable(),
  secure_boot: z.string().optional().nullable(),
  tpm_info: z.string().optional().nullable(),
  uac_status: z.string().optional().nullable(),
  administradores: z.string().optional().nullable(),
  impresoras: z.string().optional().nullable(),
  dispositivos_usb: z.string().optional().nullable(),
  eventos_recientes: z.string().optional().nullable(),
  discos: z.array(z.record(z.unknown())).optional().default([]),
  software: z.array(z.record(z.unknown())).optional().default([]),
  cumplimiento_ok: z.boolean().default(true),
  alertas: z.array(z.record(z.unknown())).optional().default([]),
});

export const terminalExecSchema = z.object({
  ip: z.string().min(1, 'La IP del equipo es requerida'),
  port: z.preprocess(emptyToUndefined, z.number().int().min(1).max(65535).default(17481)),
  shell: z.enum(['powershell', 'cmd']).default('powershell'),
  command: z.string().min(1, 'El comando no puede estar vacío'),
  pin: z.string().min(1, 'El PIN técnico es requerido'),
  timeout_sec: z.preprocess(emptyToUndefined, z.number().int().min(1).max(120).default(30)),
});

export type CreateAgentePerfilInput = z.infer<typeof createAgentePerfilSchema>;
export type UpdateAgentePerfilInput = z.infer<typeof updateAgentePerfilSchema>;
export type CreatePuntoDistribucionInput = z.infer<typeof createPuntoDistribucionSchema>;
export type UpdatePuntoDistribucionInput = z.infer<typeof updatePuntoDistribucionSchema>;
export type CreatePaqueteDistribucionInput = z.infer<typeof createPaqueteDistribucionSchema>;
export type UpdatePaqueteDistribucionInput = z.infer<typeof updatePaqueteDistribucionSchema>;
export type TelemetriaSyncInput = z.infer<typeof telemetriaSyncSchema>;
export type TerminalExecInput = z.infer<typeof terminalExecSchema>;

