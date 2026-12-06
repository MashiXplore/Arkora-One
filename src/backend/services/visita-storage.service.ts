// src/backend/services/visita-storage.service.ts
// Gestión segura de archivos privados para Visitas a Agencias (fotos de anexos y PDFs firmados)
// Valida magic bytes, límites de tamaño y previene Path Traversal

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'visitas');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB por fotografía
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB por PDF firmado

export type AllowedImageType = 'jpg' | 'png' | 'webp';

/**
 * Verifica por magic bytes que el buffer sea una imagen válida JPG, PNG o WEBP
 */
export function detectImageTypeFromBuffer(buf: Buffer): AllowedImageType | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

/**
 * Verifica por magic bytes que el buffer sea un documento PDF válido (%PDF-)
 */
export function isPdfBuffer(buf: Buffer): boolean {
  if (buf.length < 5) return false;
  return buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

export const visitaStorageService = {
  getStorageRoot(): string {
    return STORAGE_ROOT;
  },

  /**
   * Guarda una imagen de anexo en storage/visitas/[visitaId]/anexos/ y retorna ruta relativa
   */
  async saveAnexoImage(visitaId: number, file: File): Promise<string> {
    if (file.size === 0) {
      throw new Error('La fotografía seleccionada está vacía');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Cada fotografía de anexo no puede superar los 5 MB');
    }

    const arrayBuf = await file.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    const ext = detectImageTypeFromBuffer(buf);

    if (!ext) {
      throw new Error('Formato de imagen inválido. Solo se admiten JPG, PNG o WEBP');
    }

    const dir = path.join(STORAGE_ROOT, String(visitaId), 'anexos');
    await fs.mkdir(dir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const fullPath = path.join(dir, filename);
    await fs.writeFile(fullPath, buf);

    return `${visitaId}/anexos/${filename}`;
  },

  /**
   * Guarda el PDF firmado y sellado en storage/visitas/[visitaId]/firmado/ y retorna ruta relativa
   */
  async saveSignedPdf(visitaId: number, file: File): Promise<{ ruta: string; nombreOriginal: string }> {
    if (file.size === 0) {
      throw new Error('El archivo PDF está vacío');
    }
    if (file.size > MAX_PDF_BYTES) {
      throw new Error('El archivo PDF firmado no puede superar los 15 MB');
    }

    const arrayBuf = await file.arrayBuffer();
    const buf = Buffer.from(arrayBuf);

    if (!isPdfBuffer(buf)) {
      throw new Error('El archivo seleccionado no es un documento PDF válido');
    }

    const dir = path.join(STORAGE_ROOT, String(visitaId), 'firmado');
    await fs.mkdir(dir, { recursive: true });

    const filename = `informe-firmado-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.pdf`;
    const fullPath = path.join(dir, filename);
    await fs.writeFile(fullPath, buf);

    return {
      ruta: `${visitaId}/firmado/${filename}`,
      nombreOriginal: file.name || filename,
    };
  },

  /**
   * Resuelve de forma segura una ruta relativa dentro de STORAGE_ROOT evitando Path Traversal
   */
  resolveSafeFilePath(relativeSegments: string[]): {
    fullPath: string;
    contentType: string;
    filename: string;
  } {
    const cleanJoined = relativeSegments.join('/');
    if (!cleanJoined || cleanJoined.includes('..') || cleanJoined.includes('\0')) {
      throw new Error('Ruta de archivo inválida');
    }

    const resolved = path.resolve(STORAGE_ROOT, ...relativeSegments);
    if (!resolved.startsWith(STORAGE_ROOT + path.sep) && resolved !== STORAGE_ROOT) {
      throw new Error('Acceso denegado fuera del directorio de almacenamiento');
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentTypeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.pdf': 'application/pdf',
    };

    const contentType = contentTypeMap[ext];
    if (!contentType) {
      throw new Error('Tipo de archivo no permitido');
    }

    return {
      fullPath: resolved,
      contentType,
      filename: path.basename(resolved),
    };
  },

  /**
   * Elimina silenciosamente un archivo relativo dentro de STORAGE_ROOT
   */
  async deleteRelativeFile(relativePath: string | null | undefined): Promise<void> {
    if (!relativePath) return;
    try {
      const segments = relativePath.split('/').filter(Boolean);
      const { fullPath } = this.resolveSafeFilePath(segments);
      await fs.unlink(fullPath);
    } catch {
      // Silencioso si ya no existe
    }
  },
};
