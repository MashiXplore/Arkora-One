// mobile/src/types/mobile.types.ts
// Tipos estrictos de entidades Arkora compartidos con los endpoints /api/v1/* (Cero any)

export type PermisoAccion = 'create' | 'read' | 'update' | 'delete';

export interface PermisoModuloItem {
  slug: string;
  nombre: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface MobileUser {
  userId: number;
  name: string;
  username: string;
  email: string;
  avatar: string | null;
  role: string;
  roleId: number;
}

export interface MobileModulosConfig {
  equipos: boolean;
  funcionarios: boolean;
  ordenes: boolean;
  informes: boolean;
  escanerQr: boolean;
  administracion: boolean;
}

export interface MobileAppAdminConfig {
  modulos: MobileModulosConfig;
  permitirFotosCamara: boolean;
  permitirCompartirPdf: boolean;
  avisoOperativo: string;
  urlServidorSugerida: string | null;
}

export interface FirmaConfig {
  id: string;
  cargo: string;
  nombre?: string;
  aclaracion: string;
  dependencia?: string;
  leyenda?: string;
}

export interface SystemConfig {
  firmasOrdenes: FirmaConfig[];
  firmasInformes: FirmaConfig[];
  firmasAsignaciones: FirmaConfig[];
  institucion: {
    nombre: string;
    subtitulo: string;
    departamento: string;
    ciudad: string;
    logoSistema?: string | null;
    logoInformes?: string | null;
    usarLogoSistemaComoPrincipal?: boolean;
  };
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface ApiSuccessOne<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiSuccessList<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
  message: string;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T> = ApiSuccessOne<T> | ApiError;
export type ApiListResponse<T> = ApiSuccessList<T> | ApiError;

export type EstadoOperativoType = 'operativo' | 'en_mantenimiento' | 'de_baja' | 'en_desuso';
export type EstadoOrden = 'creado' | 'en_proceso' | 'finalizado' | 'entregado' | 'cancelado';
export type TipoServicio =
  | 'reparacion'
  | 'mantenimiento_preventivo'
  | 'mantenimiento_correctivo'
  | 'diagnostico'
  | 'instalacion';
export type Prioridad = 'baja' | 'media' | 'alta' | 'urgente';

export interface MarcaItem {
  id: number;
  nombre: string;
  slug: string;
  estado: boolean;
}

export interface TipoEquipoItem {
  id: number;
  nombre: string;
  slug: string;
  estado: boolean;
  marcaId?: number | null;
}

export interface ModeloItem {
  id: number;
  nombre: string;
  marcaId: number;
  tipo_equipo_id: number | null;
  estado: boolean;
}

export interface SucursalItem {
  id: number;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  estado: boolean;
}

export interface AgenciaItem {
  id: number;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  sucursalId: number | null;
  sucursal?: { id: number; nombre: string } | null;
  estado: boolean;
}

export interface CargoItem {
  id: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface FuncionarioEntity {
  id: number;
  nombre: string;
  correo: string | null;
  telefono: string | null;
  departamento_area: string | null;
  estado: boolean;
  cargoId: number;
  agenciaId: number;
  cargo: CargoItem;
  agencia: AgenciaItem;
}

export interface EquipoEntity {
  id: number;
  numero_etiqueta: string;
  numero_serie: string | null;
  fecha_ingreso: string | null;
  observaciones: string | null;
  imagen: string | null;
  especificaciones?: string | Record<string, unknown> | null;
  estado_operativo: EstadoOperativoType;
  tipo_equipo_id: number;
  marca_id: number;
  modelo_id: number;
  funcionario_id: number | null;
  tipo_equipo: TipoEquipoItem;
  marca: MarcaItem;
  modelo: ModeloItem;
  funcionario?: {
    id: number;
    nombre: string;
    correo?: string | null;
    telefono?: string | null;
    departamento_area?: string | null;
    cargo?: { id: number; nombre: string } | null;
    agencia?: { id: number; nombre: string } | null;
  } | null;
}

export interface OrdenEntity {
  id: number;
  numero_orden: string;
  fecha: string;
  estado: EstadoOrden;
  tipo_servicio: TipoServicio;
  prioridad: Prioridad;
  diagnostico_inicial: string | null;
  fecha_estimada_entrega: string | null;
  especificaciones?: Record<string, unknown> | null;
  id_recepcion: number;
  id_tecnico: number | null;
  id_equipo: number;
  id_funcionario: number;
  recepcionista?: { id: number; name: string; email: string };
  tecnico?: { id: number; name: string; email: string } | null;
  equipo: {
    id: number;
    numero_etiqueta: string;
    numero_serie: string | null;
    imagen?: string | null;
    marca: { id: number; nombre: string };
    modelo: { id: number; nombre: string };
    tipo_equipo: { id: number; nombre: string };
  };
  funcionario: {
    id: number;
    nombre: string;
    correo?: string | null;
    telefono?: string | null;
    departamento_area?: string | null;
    agencia?: { id: number; nombre: string } | null;
    cargo?: { id: number; nombre: string } | null;
  };
  informe?: { id: number; titulo: string } | null;
}

export interface InformeEntity {
  id: number;
  tipo_informe: string;
  titulo: string;
  descripcion: string | null;
  diagnostico_final: string | null;
  solucion_aplicada: string | null;
  fecha: string;
  user_id: number;
  orden_id: number;
  agencia_id: number | null;
  tecnico: { id: number; name: string; email: string };
  agencia?: { id: number; nombre: string } | null;
  orden: {
    id: number;
    numero_orden: string;
    fecha: string;
    estado: EstadoOrden;
    tipo_servicio: TipoServicio;
    prioridad: Prioridad;
    equipo: {
      id: number;
      numero_etiqueta: string;
      numero_serie?: string | null;
      marca: { id: number; nombre: string };
      modelo: { id: number; nombre: string };
      tipo_equipo?: { id: number; nombre: string } | null;
    };
    funcionario: {
      id: number;
      nombre: string;
      departamento_area?: string | null;
      agencia?: { id: number; nombre: string } | null;
    };
  };
}

export interface UserAdminItem {
  id: number;
  name: string;
  username: string;
  email: string;
  roleId: number;
  isActive: boolean;
  role?: { id: number; name: string; description: string | null };
}

export interface RoleItem {
  id: number;
  name: string;
  description: string | null;
}

export interface DispositivoMovilItem {
  id: number;
  user_id: number;
  device_id: string;
  nombre_equipo: string | null;
  marca_modelo: string | null;
  android_version: string | null;
  app_version: string | null;
  ip_ultimo: string | null;
  ultimo_acceso: string;
  revocado: boolean;
  sesionesActivas?: number;
  usuario?: {
    id: number;
    name: string;
    email: string;
    role?: { id: number; name: string };
  };
}

export type CategoriaIncidencia = 'hardware' | 'software' | 'red' | 'periferico' | 'usuario' | 'otro';
export type SeveridadIncidencia = 'baja' | 'media' | 'alta' | 'critica';
export type EstadoIncidencia = 'abierta' | 'en_analisis' | 'escalada_orden' | 'resuelta' | 'cerrada';

export interface IncidenciaEntity {
  id: number;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  categoria: CategoriaIncidencia;
  severidad: SeveridadIncidencia;
  estado: EstadoIncidencia;
  solucion: string | null;
  fecha_reporte: string;
  equipo?: { id: number; numero_etiqueta: string } | null;
  funcionario?: { id: number; nombre: string } | null;
}

export interface VisitaResumenEntity {
  id: number;
  codigo: string;
  fecha_visita: string;
  estado: 'borrador' | 'emitido' | 'cerrado' | 'anulado';
  referencia: string | null;
  incluye_mant_hardware: boolean;
  incluye_act_software: boolean;
  incluye_revision: boolean;
  incluye_incidencia: boolean;
  agencia: { id: number; nombre: string };
  tecnico?: { id: number; name: string } | null;
  _count?: { equipos: number; anexos: number; incidencias: number };
}

export interface AgenteTelemetriaMobileItem {
  id: number;
  hostname: string;
  asset_tag_detectado: string;
  sistema_operativo: string;
  ip_local: string | null;
  cpu_modelo: string | null;
  ram_total_gb: number;
  cumplimiento_ok: boolean;
  fecha_escaneo: string;
  equipo?: { id: number; numero_etiqueta: string } | null;
}

export interface BitacoraEntity {
  id: number;
  codigo: string;
  tipo_evento: string;
  estado: string;
  titulo: string;
  descripcion: string | null;
  observaciones: string | null;
  fecha_evento: string;
  equipo_origen?: { id: number; numero_etiqueta: string } | null;
  funcionario?: { id: number; nombre: string } | null;
}

export interface ReportMetricsData {
  totalEquipos: number;
  equiposOperativos: number;
  equiposEnMantenimiento: number;
  equiposDeBaja: number;
  tasaOperatividad: number;
  totalAsignados: number;
  totalEnStock: number;
  tasaAsignacion: number;
  totalOrdenes: number;
  ordenesFinalizadas: number;
  cumplimientoSLA: number;
  totalInformes: number;
  totalFuncionarios: number;
}
