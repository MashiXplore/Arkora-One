// src/types/visita.types.ts
// Tipos compartidos (Frontend y Backend) para el módulo de Visitas a Agencias
// Skill: typescript-pro

import type {
  AlertaCumplimiento,
  DiscoDetectado,
  SoftwareDetectado,
} from '@/agente-arkora/types/agente-arkora.types';

export type EstadoVisita = 'borrador' | 'emitido' | 'cerrado' | 'anulado';
export type RolParticipanteVisita = 'para' | 'via' | 'de' | 'copia';
export type CategoriaTrabajoVisita = 'hardware' | 'software' | 'general';

export interface CatalogoTrabajoVisitaItem {
  id: number;
  nombre: string;
  categoria: CategoriaTrabajoVisita;
  estado: boolean;
  createdAt: string | Date;
}

export interface VisitaParticipanteItem {
  id?: number;
  rol: RolParticipanteVisita;
  nombre: string;
  cargo: string | null;
  orden: number;
}

export interface VisitaEquipoItem {
  id?: number;
  funcionario_id: number | null;
  funcionario_nombre: string;
  funcionario_cargo: string | null;
  cpu_equipo_id: number | null;
  cpu_codigo: string | null;
  pantalla_equipo_id: number | null;
  pantalla_codigo: string | null;
  mant_hardware: boolean;
  act_software: boolean;
  revision: boolean;
  detalle_software: string | null;
  observacion: string | null;
  cambio_detectado: string | null;
  orden: number;
}

export interface VisitaTrabajoItem {
  id?: number;
  categoria: CategoriaTrabajoVisita;
  descripcion: string;
  orden: number;
}

export interface VisitaRecomendacionItem {
  id?: number;
  texto: string;
  orden: number;
}

export interface VisitaIncidenciaItem {
  id?: number;
  motivo: string;
  equipo_id: number | null;
  activo_descripcion: string | null;
  diagnostico: string | null;
  solucion: string | null;
  incidencia_id: number | null;
  orden: number;
  equipo?: {
    id: number;
    numero_etiqueta: string;
    tipo_equipo?: { nombre: string };
    marca?: { nombre: string };
    modelo?: { nombre: string };
  } | null;
  incidencia?: {
    id: number;
    codigo: string;
    titulo: string;
    estado: string;
  } | null;
}

export interface VisitaAnexoFotoItem {
  id: number;
  anexo_id: number;
  ruta_imagen: string;
  orden: number;
}

export interface VisitaAnexoItem {
  id: number;
  visita_id: number;
  titulo: string;
  descripcion: string | null;
  orden: number;
  fotos: VisitaAnexoFotoItem[];
}

export interface VisitaAgenciaWithRelations {
  id: number;
  codigo: string;
  agencia_id: number;
  fecha_visita: string | Date;
  tecnico_id: number;
  incluye_mant_hardware: boolean;
  incluye_act_software: boolean;
  incluye_revision: boolean;
  incluye_incidencia: boolean;
  referencia: string | null;
  antecedentes: string | null;
  introduccion: string | null;
  estado: EstadoVisita;
  visita_anterior_id: number | null;
  escanear_agente: boolean;
  incluir_reporte_agente: boolean;
  reporte_agente_json: string | null;
  pdf_firmado_ruta: string | null;
  pdf_firmado_nombre: string | null;
  fecha_emision: string | Date | null;
  fecha_cierre: string | Date | null;
  cerrado_por_id: number | null;
  createdAt: string | Date;
  updatedAt: string | Date;

  agencia: {
    id: number;
    nombre: string;
    direccion: string | null;
    telefono: string | null;
    sucursal?: {
      id: number;
      nombre: string;
    } | null;
  };
  tecnico: {
    id: number;
    name: string;
    username: string;
    email: string;
  };
  cerrado_por?: {
    id: number;
    name: string;
  } | null;
  visita_anterior?: {
    id: number;
    codigo: string;
    fecha_visita: string | Date;
    referencia: string | null;
  } | null;

  participantes: VisitaParticipanteItem[];
  equipos: VisitaEquipoItem[];
  trabajos: VisitaTrabajoItem[];
  recomendaciones: VisitaRecomendacionItem[];
  incidencias: VisitaIncidenciaItem[];
  anexos: VisitaAnexoItem[];
  _count?: {
    equipos: number;
    anexos: number;
    incidencias: number;
  };
}

export interface VisitaEquipoPrecargaItem extends VisitaEquipoItem {
  origen: 'visita_anterior' | 'inventario_nuevo';
  cpu_actual_id: number | null;
  cpu_actual_codigo: string | null;
  pantalla_actual_id: number | null;
  pantalla_actual_codigo: string | null;
  funcionario_activo_en_agencia: boolean;
}

export interface VisitaPrecargaResult {
  agencia: {
    id: number;
    nombre: string;
    direccion: string | null;
    sucursalNombre: string | null;
  };
  esPrimerInforme: boolean;
  visitaAnterior: {
    id: number;
    codigo: string;
    fecha_visita: string | Date;
    estado: EstadoVisita;
    referencia: string | null;
    incluye_mant_hardware: boolean;
    incluye_act_software: boolean;
    incluye_revision: boolean;
    incluye_incidencia: boolean;
  } | null;
  antecedentesSugeridos: string;
  introduccionSugerida: string;
  trabajosSugeridos: VisitaTrabajoItem[];
  recomendacionesSugeridas: VisitaRecomendacionItem[];
  participantesSugeridos: VisitaParticipanteItem[];
  equiposSugeridos: VisitaEquipoPrecargaItem[];
  visitasMismaFecha: {
    id: number;
    codigo: string;
    referencia: string | null;
    estado: EstadoVisita;
  }[];
  resumenCambios: {
    totalEquipos: number;
    cambiosDetectados: number;
    nuevosFuncionarios: number;
    bajasFuncionarios: number;
  };
}

export interface VisitaHistorialAgenciaItem {
  id: number;
  codigo: string;
  fecha_visita: string | Date;
  estado: EstadoVisita;
  incluye_mant_hardware: boolean;
  incluye_act_software: boolean;
  incluye_revision: boolean;
  incluye_incidencia: boolean;
  referencia: string | null;
  pdf_firmado_ruta: string | null;
  tecnicoNombre: string;
  totalEquipos: number;
  totalAnexos: number;
  totalIncidencias: number;
}

export interface AgenciaTelemetriaEquipoItem {
  telemetria_id: number;
  equipo_id: number | null;
  equipo_etiqueta: string | null;
  funcionario_nombre: string | null;
  hostname: string;
  asset_tag_detectado: string;
  numero_serie_detectado: string;
  sistema_operativo: string;
  ip_local: string | null;
  mac_address: string | null;
  cpu_modelo: string | null;
  ram_total_gb: number;
  usuario_actual: string | null;
  gpu: string | null;
  cumplimiento_ok: boolean;
  fecha_escaneo: string;
  desactualizado_7_dias: boolean;
  discos: DiscoDetectado[];
  software: SoftwareDetectado[];
  alertas: AlertaCumplimiento[];
}

export interface AgenciaEquipoSinAgente {
  id: number;
  numero_etiqueta: string;
  tipo: string;
  marca: string;
  modelo: string;
  funcionario_nombre: string | null;
}

export interface AgenciaTelemetriaResumen {
  agencia_id: number;
  agencia_nombre: string;
  fecha_generacion: string;
  total_equipos_cpu: number;
  total_escaneados: number;
  equipos_desactualizados: number;
  items: AgenciaTelemetriaEquipoItem[];
  equipos_sin_agente: AgenciaEquipoSinAgente[];
}

export interface VisitaMetrics {
  total: number;
  borradores: number;
  emitidos: number;
  cerrados: number;
  anuladas: number;
  tasaCierreFormal: number;
  porEstado: { estado: EstadoVisita; cantidad: number }[];
  porTipo: {
    mantHardware: number;
    actSoftware: number;
    revision: number;
    incidencia: number;
  };
  visitasPorMes: { mes: string; total: number; cerradas: number }[];
  agenciasRezagadas: {
    agenciaId: number;
    agenciaNombre: string;
    ultimaVisitaMant: string | null;
    diasSinMant: number | null;
    totalVisitas: number;
  }[];
}

export interface VisitaFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  agencia_id?: number;
  estado?: EstadoVisita;
  tipo?: 'mant_hardware' | 'act_software' | 'revision' | 'incidencia';
  fecha_desde?: string;
  fecha_hasta?: string;
}

export interface CreateVisitaPayload {
  agencia_id: number;
  fecha_visita: string;
  incluye_mant_hardware: boolean;
  incluye_act_software: boolean;
  incluye_revision: boolean;
  incluye_incidencia: boolean;
  referencia?: string | null;
  antecedentes?: string | null;
  introduccion?: string | null;
  visita_anterior_id?: number | null;
  escanear_agente?: boolean;
  incluir_reporte_agente?: boolean;
  participantes: VisitaParticipanteItem[];
  equipos?: VisitaEquipoItem[];
  trabajos?: VisitaTrabajoItem[];
  recomendaciones?: VisitaRecomendacionItem[];
  incidencias?: VisitaIncidenciaItem[];
}

export interface UpdateVisitaPayload {
  fecha_visita?: string;
  incluye_mant_hardware?: boolean;
  incluye_act_software?: boolean;
  incluye_revision?: boolean;
  incluye_incidencia?: boolean;
  referencia?: string | null;
  antecedentes?: string | null;
  introduccion?: string | null;
  visita_anterior_id?: number | null;
  escanear_agente?: boolean;
  incluir_reporte_agente?: boolean;
  participantes?: VisitaParticipanteItem[];
  equipos?: VisitaEquipoItem[];
  trabajos?: VisitaTrabajoItem[];
  recomendaciones?: VisitaRecomendacionItem[];
  incidencias?: VisitaIncidenciaItem[];
}
