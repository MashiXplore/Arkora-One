// src/backend/services/app-movil.service.ts
// Servicio de negocio para gestión de versiones APK, descargas QR y dispositivos móviles

import { prisma } from '@/backend/db/prisma';
import { appMovilRepository } from '@/backend/repositories/app-movil.repository';
import { authMovilRepository } from '@/backend/repositories/auth-movil.repository';
import { configRepository } from '@/backend/repositories/config.repository';
import {
  ApkValidationError,
  appMovilStorageService,
  getBuiltInCompiledApkInfo,
  resolveLanOrigin,
} from '@/backend/services/app-movil-storage.service';
import {
  invalidateDeviceAuthCache,
  signApkDownloadToken,
} from '@/backend/middleware/auth.middleware';
import type {
  CreateAppMovilVersionMetaInput,
  MobileAppConfigInput,
  UpdateAppMovilVersionInput,
} from '@/backend/validators/app-movil.validator';
import type {
  AppMovilDownloadTokenResponse,
  AppMovilUpdateCheckResponse,
  AppMovilVersionFilters,
  BuiltInApkStatus,
  DispositivoMovilFilters,
  MobileAppAdminConfig,
} from '@/types/app-movil.types';

export const BUILTIN_APK_VERSION_NOMBRE = '1.0.1';
export const BUILTIN_APK_VERSION_CODIGO = 2;
export const BUILTIN_APK_ARCHIVO_NOMBRE = 'Arkora_Movil_v1.0.1.apk';

export class AppMovilServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'APP_MOVIL_ERROR') {
    super(message);
    this.name = 'AppMovilServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const appMovilService = {
  /** Sincroniza automáticamente en MySQL el binario Arkora_Movil.apk compilado en el proyecto */
  async ensureBuiltInApkRegistered() {
    const builtIn = getBuiltInCompiledApkInfo();
    if (!builtIn) return null;

    const existing = await appMovilRepository.findVersionByCodigo(BUILTIN_APK_VERSION_CODIGO);
    if (existing) {
      if (
        existing.sha256 !== builtIn.sha256 ||
        existing.tamano_bytes !== builtIn.size ||
        !existing.activa
      ) {
        return prisma.appMovilVersion.update({
          where: { id: existing.id },
          data: {
            archivo_ruta: 'Arkora_Movil.apk',
            archivo_nombre: BUILTIN_APK_ARCHIVO_NOMBRE,
            tamano_bytes: builtIn.size,
            sha256: builtIn.sha256,
            activa: true,
          },
        });
      }
      return existing;
    }

    const firstUser = await prisma.user.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    if (!firstUser) return null;

    return appMovilRepository.createVersion({
      version_nombre: BUILTIN_APK_VERSION_NOMBRE,
      version_codigo: BUILTIN_APK_VERSION_CODIGO,
      archivo_ruta: 'Arkora_Movil.apk',
      archivo_nombre: BUILTIN_APK_ARCHIVO_NOMBRE,
      tamano_bytes: builtIn.size,
      sha256: builtIn.sha256,
      notas:
        '• Módulos integrados: Equipos, Funcionarios, Órdenes de Servicio e Informes Técnicos\n• Escáner de etiquetas por cámara y generación de PDF institucional\n• Panel de administración móvil según rol',
      obligatoria: false,
      activa: true,
      subido_por: firstUser.id,
    });
  },

  async obtenerEstadoIntegrado(requestOrigin: string): Promise<BuiltInApkStatus> {
    const builtIn = getBuiltInCompiledApkInfo();
    const registered = await this.ensureBuiltInApkRegistered();
    const serverLanUrl = resolveLanOrigin(requestOrigin);

    if (!builtIn) {
      const latestDb = await appMovilRepository.findLatestActiveVersion();
      return {
        disponible: Boolean(latestDb),
        version_nombre: latestDb?.version_nombre ?? BUILTIN_APK_VERSION_NOMBRE,
        version_codigo: latestDb?.version_codigo ?? BUILTIN_APK_VERSION_CODIGO,
        archivo_nombre: latestDb?.archivo_nombre ?? BUILTIN_APK_ARCHIVO_NOMBRE,
        tamano_bytes: latestDb?.tamano_bytes ?? 0,
        sha256: latestDb?.sha256 ?? '',
        descargas: latestDb?.descargas ?? 0,
        compilado_en: latestDb ? latestDb.updatedAt.toISOString() : null,
        serverLanUrl,
      };
    }

    return {
      disponible: true,
      version_nombre: registered?.version_nombre ?? BUILTIN_APK_VERSION_NOMBRE,
      version_codigo: registered?.version_codigo ?? BUILTIN_APK_VERSION_CODIGO,
      archivo_nombre: BUILTIN_APK_ARCHIVO_NOMBRE,
      tamano_bytes: builtIn.size,
      sha256: builtIn.sha256,
      descargas: registered?.descargas ?? 0,
      compilado_en: builtIn.mtimeIso,
      serverLanUrl,
    };
  },

  async generarEnlaceQrIntegrado(
    requestOrigin: string
  ): Promise<AppMovilDownloadTokenResponse> {
    const builtIn = getBuiltInCompiledApkInfo();
    const registered = await this.ensureBuiltInApkRegistered();
    const targetVersion =
      registered ?? (await appMovilRepository.findLatestActiveVersion());

    if (!builtIn && !targetVersion) {
      throw new AppMovilServiceError(
        'El instalador APK aún se está compilando en el entorno local',
        404,
        'APK_NOT_READY'
      );
    }

    const versionId = targetVersion?.id ?? 1;
    const { token, expiresAt } = await signApkDownloadToken(versionId);
    const lanOrigin = resolveLanOrigin(requestOrigin);
    const downloadUrl = `${lanOrigin}/api/v1/app-movil/descargar?token=${encodeURIComponent(token)}&v=${versionId}`;

    return {
      downloadUrl,
      qrPayload: downloadUrl,
      token,
      expiresAt: expiresAt.toISOString(),
      version: {
        id: versionId,
        version_nombre: targetVersion?.version_nombre ?? BUILTIN_APK_VERSION_NOMBRE,
        version_codigo: targetVersion?.version_codigo ?? BUILTIN_APK_VERSION_CODIGO,
        sha256: builtIn?.sha256 ?? targetVersion?.sha256 ?? '',
        tamano_bytes: builtIn?.size ?? targetVersion?.tamano_bytes ?? 0,
      },
    };
  },

  async obtenerConfigMovil(): Promise<MobileAppAdminConfig> {
    return configRepository.getMobileAppConfig();
  },

  async guardarConfigMovil(
    input: MobileAppConfigInput,
    updatedBy?: number
  ): Promise<MobileAppAdminConfig> {
    return configRepository.saveMobileAppConfig(
      {
        modulos: input.modulos,
        permitirFotosCamara: input.permitirFotosCamara,
        permitirCompartirPdf: input.permitirCompartirPdf,
        avisoOperativo: input.avisoOperativo,
        urlServidorSugerida: input.urlServidorSugerida ?? null,
      },
      updatedBy
    );
  },

  async listarVersiones(filters: AppMovilVersionFilters) {
    await this.ensureBuiltInApkRegistered();
    return appMovilRepository.findAllVersiones(filters);
  },

  async obtenerVersion(id: number) {
    const version = await appMovilRepository.findVersionById(id);
    if (!version) {
      throw new AppMovilServiceError('Versión APK no encontrada', 404, 'NOT_FOUND');
    }
    return version;
  },

  async publicarVersion(params: {
    meta: CreateAppMovilVersionMetaInput;
    apkBuffer: Buffer;
    subidoPor: number;
  }) {
    const existing = await appMovilRepository.findVersionByCodigo(params.meta.version_codigo);
    if (existing) {
      throw new AppMovilServiceError(
        `Ya existe una versión registrada con el código numérico ${params.meta.version_codigo}`,
        409,
        'DUPLICATE_VERSION_CODE'
      );
    }

    let savedFile: ReturnType<typeof appMovilStorageService.saveApkFile>;
    try {
      savedFile = appMovilStorageService.saveApkFile({
        versionCodigo: params.meta.version_codigo,
        versionNombre: params.meta.version_nombre,
        buffer: params.apkBuffer,
      });
    } catch (err) {
      if (err instanceof ApkValidationError) {
        throw new AppMovilServiceError(err.message, err.statusCode, err.code);
      }
      throw err;
    }

    return appMovilRepository.createVersion({
      version_nombre: params.meta.version_nombre,
      version_codigo: params.meta.version_codigo,
      archivo_ruta: savedFile.archivoRuta,
      archivo_nombre: savedFile.archivoNombre,
      tamano_bytes: savedFile.tamanoBytes,
      sha256: savedFile.sha256,
      notas: params.meta.notas?.trim() || null,
      obligatoria: params.meta.obligatoria ?? false,
      activa: params.meta.activa ?? true,
      subido_por: params.subidoPor,
    });
  },

  async actualizarVersion(id: number, data: UpdateAppMovilVersionInput) {
    await this.obtenerVersion(id);
    return appMovilRepository.updateVersion(id, data);
  },

  async eliminarVersion(id: number) {
    const version = await this.obtenerVersion(id);
    await appMovilRepository.deleteVersion(id);
    appMovilStorageService.deleteApkFile(version.archivo_ruta);
  },

  async generarEnlaceDescargaQr(
    id: number,
    requestOrigin: string
  ): Promise<AppMovilDownloadTokenResponse> {
    const version = await this.obtenerVersion(id);
    if (!version.activa) {
      throw new AppMovilServiceError(
        'Esta versión está inactiva. Actívela antes de generar un código QR de descarga.',
        400,
        'VERSION_INACTIVE'
      );
    }

    const { token, expiresAt } = await signApkDownloadToken(version.id);
    const lanOrigin = resolveLanOrigin(requestOrigin);
    const downloadUrl = `${lanOrigin}/api/v1/app-movil/descargar/${version.id}?token=${encodeURIComponent(token)}`;

    return {
      downloadUrl,
      qrPayload: downloadUrl,
      token,
      expiresAt: expiresAt.toISOString(),
      version: {
        id: version.id,
        version_nombre: version.version_nombre,
        version_codigo: version.version_codigo,
        sha256: version.sha256,
        tamano_bytes: version.tamano_bytes,
      },
    };
  },

  async verificarActualizacion(currentVersionCode: number): Promise<AppMovilUpdateCheckResponse> {
    const latest = await appMovilRepository.findLatestActiveVersion();
    if (!latest) {
      return {
        hayVersionPublicada: false,
        actualizacionDisponible: false,
        obligatoria: false,
        versionActualServidor: null,
      };
    }

    const actualizacionDisponible = latest.version_codigo > currentVersionCode;
    return {
      hayVersionPublicada: true,
      actualizacionDisponible,
      obligatoria: actualizacionDisponible ? latest.obligatoria : false,
      versionActualServidor: {
        id: latest.id,
        version_nombre: latest.version_nombre,
        version_codigo: latest.version_codigo,
        tamano_bytes: latest.tamano_bytes,
        sha256: latest.sha256,
        notas: latest.notas,
        createdAt: latest.createdAt.toISOString(),
      },
    };
  },

  async listarDispositivos(filters: DispositivoMovilFilters) {
    return appMovilRepository.findAllDispositivos(filters);
  },

  async cambiarEstadoDispositivo(id: number, revocado: boolean) {
    const updated = await authMovilRepository.setDispositivoRevocado(id, revocado);
    invalidateDeviceAuthCache(id);
    return updated;
  },

  async obtenerMetricas() {
    await this.ensureBuiltInApkRegistered();
    return appMovilRepository.getMetrics();
  },
};
