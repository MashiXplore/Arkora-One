// src/backend/services/app-movil-storage.service.ts
// Almacenamiento seguro en disco para paquetes Android (.apk) en storage/app-movil/
// Valida cabecera ZIP/PK + presencia de AndroidManifest.xml, calcula SHA-256 y bloquea Path Traversal

import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'app-movil');
const MAX_APK_BYTES = 250 * 1024 * 1024; // 250 MB máximo

let cachedBuiltInHash: { key: string; sha256: string } | null = null;

/** Localiza el paquete APK compilado e integrado dentro del proyecto (estilo Agente Arkora) */
export function getBuiltInCompiledApkInfo(): {
  fullPath: string;
  size: number;
  sha256: string;
  mtimeIso: string;
} | null {
  const candidates = [
    path.resolve(STORAGE_ROOT, 'Arkora_Movil.apk'),
    path.resolve(
      process.cwd(),
      'mobile',
      'android',
      'app',
      'build',
      'outputs',
      'apk',
      'release',
      'app-release.apk'
    ),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const stat = fs.statSync(candidate);
      if (stat.size > 64) {
        const cacheKey = `${candidate}:${stat.size}:${stat.mtimeMs}`;
        if (!cachedBuiltInHash || cachedBuiltInHash.key !== cacheKey) {
          const buf = fs.readFileSync(candidate);
          const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
          cachedBuiltInHash = { key: cacheKey, sha256 };
        }
        return {
          fullPath: candidate,
          size: stat.size,
          sha256: cachedBuiltInHash.sha256,
          mtimeIso: stat.mtime.toISOString(),
        };
      }
    }
  }

  return null;
}

export class ApkValidationError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'INVALID_APK') {
    super(message);
    this.name = 'ApkValidationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/** Verifica magic bytes PK\x03\x04 y presencia de AndroidManifest.xml en el archivo APK */
export function validateApkBuffer(buffer: Buffer): { sha256: string; tamanoBytes: number } {
  if (!buffer || buffer.length < 64) {
    throw new ApkValidationError('El archivo APK está vacío o incompleto');
  }

  if (buffer.length > MAX_APK_BYTES) {
    throw new ApkValidationError('El archivo APK supera el límite permitido de 250 MB');
  }

  // Firma estándar ZIP/JAR/APK: 0x50 0x4B 0x03 0x04 ("PK\x03\x04")
  const isPkZip =
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  if (!isPkZip) {
    throw new ApkValidationError(
      'El archivo subido no tiene firma binaria válida de paquete Android (.apk)'
    );
  }

  // Todo APK válido contiene la entrada "AndroidManifest.xml" en su directorio ZIP
  const hasManifest = buffer.includes(Buffer.from('AndroidManifest.xml', 'utf8'));
  if (!hasManifest) {
    throw new ApkValidationError(
      'El archivo comprimido no contiene AndroidManifest.xml (no es un APK válido)'
    );
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { sha256, tamanoBytes: buffer.length };
}

/** Resuelve una ruta relativa dentro de storage/app-movil bloqueando Path Traversal */
export function resolveSafeApkPath(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const fullPath = path.resolve(STORAGE_ROOT, normalized);
  const rootWithSep = STORAGE_ROOT.endsWith(path.sep) ? STORAGE_ROOT : STORAGE_ROOT + path.sep;

  if (fullPath !== STORAGE_ROOT && !fullPath.startsWith(rootWithSep)) {
    throw new ApkValidationError('Ruta de archivo APK no permitida', 403, 'PATH_TRAVERSAL');
  }

  return fullPath;
}

/** Detecta la IP IPv4 de red local (LAN Wi-Fi / Ethernet) para que el QR funcione desde celulares */
export function detectLocalLanIp(): string | null {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];

  for (const name of Object.keys(nets)) {
    const entries = nets[name] ?? [];
    for (const net of entries) {
      if (net.family === 'IPv4' && !net.internal) {
        // Priorizar redes privadas estándar 192.168.x.x / 10.x.x.x / 172.16-31.x.x
        if (net.address.startsWith('192.168.')) {
          return net.address;
        }
        candidates.push(net.address);
      }
    }
  }

  return candidates[0] ?? null;
}

/** Reemplaza localhost/127.0.0.1 por la IP LAN de esta PC para escaneo desde Android */
export function resolveLanOrigin(origin: string): string {
  try {
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      const lanIp = detectLocalLanIp();
      if (lanIp) {
        url.hostname = lanIp;
        return url.origin;
      }
    }
    return url.origin;
  } catch {
    return origin;
  }
}

export const appMovilStorageService = {
  saveApkFile(params: {
    versionCodigo: number;
    versionNombre: string;
    buffer: Buffer;
  }): {
    archivoRuta: string;
    archivoNombre: string;
    sha256: string;
    tamanoBytes: number;
  } {
    const { sha256, tamanoBytes } = validateApkBuffer(params.buffer);
    const safeVersion = params.versionNombre.replace(/[^a-zA-Z0-9._-]/g, '_');
    const archivoNombre = `Arkora_Movil_v${safeVersion}.apk`;
    const relativeDir = `v${params.versionCodigo}`;
    const relativeFile = `${relativeDir}/${archivoNombre}`;

    const fullPath = resolveSafeApkPath(relativeFile);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, params.buffer);

    return {
      archivoRuta: relativeFile,
      archivoNombre,
      sha256,
      tamanoBytes,
    };
  },

  deleteApkFile(relativePath: string): void {
    try {
      const fullPath = resolveSafeApkPath(relativePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      const parentDir = path.dirname(fullPath);
      if (parentDir !== STORAGE_ROOT && fs.existsSync(parentDir)) {
        const remaining = fs.readdirSync(parentDir);
        if (remaining.length === 0) {
          fs.rmdirSync(parentDir);
        }
      }
    } catch {
      // Ignorar si ya no existe en disco
    }
  },

  readApkStreamInfo(relativePath: string): { fullPath: string; size: number } {
    const fullPath = resolveSafeApkPath(relativePath);
    if (!fs.existsSync(fullPath)) {
      throw new ApkValidationError('El archivo APK no se encuentra en el almacenamiento local', 404, 'APK_NOT_FOUND');
    }
    const stat = fs.statSync(fullPath);
    return { fullPath, size: stat.size };
  },
};
