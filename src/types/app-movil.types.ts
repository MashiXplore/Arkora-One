// src/types/app-movil.types.ts
// Tipos compartidos (Web + App Android Expo) para App Móvil, Sesiones y Permisos

import type { UserRole } from '@/types/user.types';

export type PermisoAccion = 'create' | 'read' | 'update' | 'delete';

export interface PermisoModuloItem {
  slug: string;
  nombre: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface MobileDevicePayload {
  device_id: string;
  nombre_equipo?: string | null;
  marca_modelo?: string | null;
  android_version?: string | null;
  app_version?: string | null;
}

export interface MobileLoginPayload {
  email: string;
  password: string;
  dispositivo: MobileDevicePayload;
}

export interface MobileLoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  dispositivoId: number;
  user: {
    userId: number;
    name: string;
    username: string;
    email: string;
    avatar: string | null;
    role: UserRole | string;
    roleId: number;
  };
  permisos: PermisoModuloItem[];
}

export interface AppMovilVersionEntity {
  id: number;
  version_nombre: string;
  version_codigo: number;
  archivo_ruta: string;
  archivo_nombre: string;
  tamano_bytes: number;
  sha256: string;
  notas: string | null;
  obligatoria: boolean;
  activa: boolean;
  descargas: number;
  subido_por: number;
  createdAt: string;
  updatedAt: string;
  subidor?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface DispositivoMovilEntity {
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
  createdAt: string;
  updatedAt: string;
  usuario?: {
    id: number;
    name: string;
    username: string;
    email: string;
    role?: {
      id: number;
      name: string;
    };
  };
  sesionesActivas?: number;
}

export interface AppMovilMetrics {
  totalVersiones: number;
  versionActual: {
    version_nombre: string;
    version_codigo: number;
    descargas: number;
    obligatoria: boolean;
  } | null;
  totalDescargas: number;
  dispositivosActivos: number;
  dispositivosRevocados: number;
  sesionesVigentes: number;
  porVersionInstalada: {
    version: string;
    cantidad: number;
  }[];
  sesionesPorRol: {
    rol: string;
    cantidad: number;
  }[];
  descargasPorVersion: {
    version: string;
    descargas: number;
    tamanoMb: number;
  }[];
}

export interface AppMovilVersionFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  activa?: boolean;
}

export interface DispositivoMovilFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  revocado?: boolean;
}

export interface AppMovilDownloadTokenResponse {
  downloadUrl: string;
  qrPayload: string;
  token: string;
  expiresAt: string;
  version: {
    id: number;
    version_nombre: string;
    version_codigo: number;
    sha256: string;
    tamano_bytes: number;
  };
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

export const DEFAULT_MOBILE_APP_CONFIG: MobileAppAdminConfig = {
  modulos: {
    equipos: true,
    funcionarios: true,
    ordenes: true,
    informes: true,
    escanerQr: true,
    administracion: true,
  },
  permitirFotosCamara: true,
  permitirCompartirPdf: true,
  avisoOperativo: '',
  urlServidorSugerida: null,
};

export interface BuiltInApkStatus {
  disponible: boolean;
  version_nombre: string;
  version_codigo: number;
  archivo_nombre: string;
  tamano_bytes: number;
  sha256: string;
  descargas: number;
  compilado_en: string | null;
  serverLanUrl: string;
}

export interface AppMovilUpdateCheckResponse {
  hayVersionPublicada: boolean;
  actualizacionDisponible: boolean;
  obligatoria: boolean;
  versionActualServidor: {
    id: number;
    version_nombre: string;
    version_codigo: number;
    tamano_bytes: number;
    sha256: string;
    notas: string | null;
    createdAt: string;
  } | null;
}
