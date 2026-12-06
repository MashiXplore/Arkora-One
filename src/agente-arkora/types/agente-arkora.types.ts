// src/agente-arkora/types/agente-arkora.types.ts
// Tipos estrictos de TypeScript para el ecosistema aislado de Agente Arkora
// (Perfiles de Agente, Puntos de Distribución / Nodos, Paquetes e Instaladores y Telemetría)

export type TipoNodoDistribucion = 'principal' | 'pruebas' | 'agencia';

export interface ReglaSoftwareItem {
  nombre: string;
  version_minima: string;
  obligatorio: boolean;
  accion_incumple: 'alerta' | 'instalar_distribuidor';
}

export interface DiscoDetectado {
  unidad: string;
  etiqueta: string;
  tipo_disco: string;
  capacidad_gb: number;
  libre_gb: number;
  porcentaje_uso: number;
  estado_salud: 'Óptimo' | 'Advertencia' | 'Crítico';
}

export interface SoftwareDetectado {
  nombre: string;
  version: string;
  editor: string;
  fecha_instalacion: string;
  cumple_regla: boolean;
}

export interface AlertaCumplimiento {
  tipo: 'software_faltante' | 'version_obsoleta' | 'disco_critico';
  severidad: 'alta' | 'media' | 'baja';
  mensaje: string;
}

export interface PuntoDistribucionEntity {
  id: number;
  nombre: string;
  codigo: string;
  tipo: TipoNodoDistribucion;
  agenciaId: number | null;
  url_host: string;
  puerto: number;
  token_nodo: string;
  intervalo_sync_min: number;
  max_lote_equipos: number;
  limite_ram_mb: number;
  estado_online: boolean;
  equipos_conectados: number;
  ultimo_latido: string | Date | null;
  descargas_count: number;
  estado: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  agencia?: {
    id: number;
    nombre: string;
  } | null;
  _count?: {
    agentes: number;
    paquetes: number;
    telemetrias: number;
  };
}

export interface AgentePerfilEntity {
  id: number;
  nombre: string;
  descripcion: string | null;
  version: string;
  token_agente: string;
  punto_distribucion_id: number;
  fallback_principal: boolean;
  intervalo_escaneo_min: number;
  limite_ram_mb: number;
  scan_hardware: boolean;
  scan_discos: boolean;
  scan_software: boolean;
  scan_red: boolean;
  habilitar_systray: boolean;
  habilitar_panel_tecnico: boolean;
  pin_tecnico: string;
  reglas_software: string | null;
  descargas_count: number;
  estado: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  punto_distribucion?: {
    id: number;
    nombre: string;
    codigo: string;
    tipo: TipoNodoDistribucion;
    url_host: string;
    puerto: number;
  };
  _count?: {
    telemetrias: number;
  };
}

export interface PaqueteDistribucionEntity {
  id: number;
  nombre: string;
  version: string;
  editor: string | null;
  categoria: string;
  descripcion: string | null;
  nombre_archivo: string;
  tamano_mb: number;
  url_descarga: string | null;
  hash_sha256: string | null;
  comando_instalacion: string;
  tipo_despliegue: 'obligatorio' | 'catalogo';
  punto_distribucion_id: number | null;
  instalaciones_count: number;
  estado: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  punto_distribucion?: {
    id: number;
    nombre: string;
    codigo: string;
  } | null;
}

export interface EquipoTelemetriaEntity {
  id: number;
  equipo_id: number | null;
  agente_perfil_id: number | null;
  punto_distribucion_id: number | null;
  numero_serie_detectado: string;
  asset_tag_detectado: string;
  hostname: string;
  sistema_operativo: string;
  ip_local: string | null;
  mac_address: string | null;
  cpu_modelo: string | null;
  ram_total_gb: number;
  ram_agente_mb: number;
  discos_json: string | null;
  software_json: string | null;
  cumplimiento_ok: boolean;
  alertas_json: string | null;
  fecha_escaneo: string | Date;
  equipo?: {
    id: number;
    numero_etiqueta: string;
    numero_serie: string | null;
    estado_operativo: string;
    marca?: { nombre: string };
    modelo?: { nombre: string };
    funcionario?: {
      id: number;
      nombre: string;
      agencia?: { nombre: string };
    } | null;
    ordenes?: Array<{
      id: number;
      numero_orden: string;
      fecha: string | Date;
      estado: string;
      tipo_servicio: string;
      prioridad: string;
      diagnostico_inicial: string | null;
      tecnico?: { name: string } | null;
      informe?: {
        id: number;
        titulo: string;
        diagnostico_final: string | null;
        solucion_aplicada: string | null;
        fecha: string | Date;
      } | null;
    }>;
  } | null;
  agente_perfil?: {
    id: number;
    nombre: string;
    version: string;
  } | null;
  punto_distribucion?: {
    id: number;
    nombre: string;
    codigo: string;
    tipo: TipoNodoDistribucion;
  } | null;
}

export interface AgenteArkoraMetricsData {
  totalPerfiles: number;
  perfilesActivos: number;
  totalNodos: number;
  nodosOnline: number;
  totalPaquetes: number;
  totalEquiposAuditados: number;
  cumplimientoOptimo: number;
  conAlertas: number;
  ramPromedioAgenteMB: number;
  ramPromedioNodoMB: number;
  ahorroCargaServidorPct: number;
  porNodo: Array<{
    id: number;
    nombre: string;
    codigo: string;
    tipo: TipoNodoDistribucion;
    equipos: number;
    online: boolean;
  }>;
  estadoDiscos: {
    optimo: number;
    advertencia: number;
    critico: number;
  };
}

export interface TerminalExecRequest {
  ip: string;
  port?: number;
  shell: 'powershell' | 'cmd';
  command: string;
  pin: string;
  timeout_sec?: number;
}

export interface TerminalExecResult {
  success: boolean;
  shell: string;
  command: string;
  output: string;
  exit_code: number;
  duration_ms: number;
  error?: string;
}

export interface PcExtraMeta {
  usuario_actual?: string;
  dominio_red?: string;
  fabricante?: string;
  modelo_equipo?: string;
  tipo_equipo?: string;
  placa_base?: string;
  bios_version?: string;
  os_build_version?: string;
  os_arquitectura?: string;
  os_fecha_instalacion?: string;
  os_activacion?: string;
  tiempo_encendido?: string;
  gateway?: string;
  dns_servers?: string;
  dhcp?: string;
  ipv6?: string;
  ssid_wifi?: string;
  cpu_nucleos?: number;
  cpu_hilos?: number;
  cpu_frecuencia_mhz?: number;
  cpu_socket?: string;
  cpu_uso_pct?: number;
  gpu_nombre?: string;
  gpu_procesador?: string;
  gpu_vram_mb?: number;
  gpu_driver_version?: string;
  gpu_resolucion?: string;
  ram_usada_mb?: number;
  ram_libre_mb?: number;
  ram_uso_pct?: number;
  ram_detalle_slots?: string;
  top_procesos?: string;
  antivirus_nombre?: string;
  firewall_perfiles?: string;
  secure_boot?: string;
  tpm_info?: string;
  uac_status?: string;
  administradores?: string;
  impresoras?: string;
  dispositivos_usb?: string;
  eventos_recientes?: string;
}


