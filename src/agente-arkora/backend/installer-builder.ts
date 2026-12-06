// src/agente-arkora/backend/installer-builder.ts
// Generador de Ejecutables Instaladores (.exe) Todo-en-Uno para Agente Arkora y Puntos de Distribución.

import fs from 'fs';
import path from 'path';
import os from 'os';
import type { AgentePerfilEntity, PuntoDistribucionEntity, ReglaSoftwareItem } from '../types/agente-arkora.types';

const EMBEDDED_START = '\n---ARKORA_EMBEDDED_CONFIG_START---\n';
const EMBEDDED_END = '\n---ARKORA_EMBEDDED_CONFIG_END---\n';

export interface InstallerBrandingOptions {
  logoSistema?: string | null;
  nombreInstitucion?: string | null;
  iconBgraBase64?: string | null;
}

const BRANDING_FILE_PATH = path.join(
  process.cwd(),
  'src',
  'agente-arkora',
  'go-engine',
  'bin',
  'branding.json'
);

export function readStoredBranding(): InstallerBrandingOptions {
  try {
    if (fs.existsSync(BRANDING_FILE_PATH)) {
      const raw = fs.readFileSync(BRANDING_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as InstallerBrandingOptions;
      return parsed;
    }
  } catch {
    // ignore
  }
  return { logoSistema: '', nombreInstitucion: 'ARKORA TI', iconBgraBase64: '' };
}

export function saveStoredBranding(branding: InstallerBrandingOptions): InstallerBrandingOptions {
  const current = readStoredBranding();
  const merged: InstallerBrandingOptions = {
    logoSistema:
      branding.logoSistema !== undefined ? branding.logoSistema : current.logoSistema ?? '',
    nombreInstitucion:
      branding.nombreInstitucion && branding.nombreInstitucion.trim() !== ''
        ? branding.nombreInstitucion
        : current.nombreInstitucion || 'ARKORA TI',
    iconBgraBase64:
      branding.iconBgraBase64 !== undefined
        ? branding.iconBgraBase64
        : current.iconBgraBase64 ?? '',
  };
  try {
    fs.mkdirSync(path.dirname(BRANDING_FILE_PATH), { recursive: true });
    fs.writeFileSync(BRANDING_FILE_PATH, JSON.stringify(merged, null, 2), 'utf-8');
  } catch {
    // ignore
  }
  return merged;
}

export function resolveEffectiveBranding(
  branding?: InstallerBrandingOptions
): InstallerBrandingOptions {
  const stored = readStoredBranding();
  return {
    logoSistema:
      branding?.logoSistema && branding.logoSistema.trim() !== ''
        ? branding.logoSistema
        : stored.logoSistema || '',
    nombreInstitucion:
      branding?.nombreInstitucion && branding.nombreInstitucion.trim() !== ''
        ? branding.nombreInstitucion
        : stored.nombreInstitucion || 'ARKORA TI',
    iconBgraBase64:
      branding?.iconBgraBase64 && branding.iconBgraBase64.trim() !== ''
        ? branding.iconBgraBase64
        : stored.iconBgraBase64 || '',
  };
}

/**
 * Inyecta los píxeles 64x64 BGRA (32-bit) del logo configurado dentro del recurso RT_ICON
 * del binario PE de Windows (.exe) para que el archivo descargado y la barra de tareas
 * muestren el icono del logo del sistema.
 */
export function patchExeIconResource(
  baseBinary: Buffer,
  iconBgraBase64?: string | null
): Buffer {
  const copy = Buffer.from(baseBinary);
  if (!iconBgraBase64 || iconBgraBase64.trim() === '') {
    return copy;
  }
  try {
    const rawPixels = Buffer.from(iconBgraBase64, 'base64');
    if (rawPixels.length !== 64 * 64 * 4) {
      return copy;
    }
    const magic = Buffer.from('OKRAITAR', 'ascii');
    const magicIdx = copy.indexOf(magic);
    if (magicIdx === -1) {
      return copy;
    }
    const pixelOffset = magicIdx + 16;
    const maskOffset = pixelOffset + 16384;
    if (maskOffset + 512 <= copy.length) {
      rawPixels.copy(copy, pixelOffset, 0, 16384);
      // Limpiar la máscara AND de 1-bit para que el canal Alfa de 32-bits gobierne la transparencia
      copy.fill(0, maskOffset, maskOffset + 512);
    }
  } catch {
    // fallback al icono nativo compilado
  }
  return copy;
}

/**
 * Detecta la dirección IP de red local (LAN) principal de esta máquina
 * para que los instaladores distribuidos a otras computadoras puedan conectarse.
 */
export function getLocalNetworkIp(): string {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal && !iface.address.startsWith('127.')) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

export function resolveLanBaseUrl(baseUrl: string): string {
  try {
    const url = new URL(baseUrl);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      const lanIp = getLocalNetworkIp();
      if (lanIp && lanIp !== '127.0.0.1') {
        url.hostname = lanIp;
        return url.origin;
      }
    }
    return baseUrl;
  } catch {
    return baseUrl;
  }
}

/**
 * Construye el archivo de configuración JSON para un Perfil de Agente específico.
 */
export function buildAgentConfigJson(
  perfil: AgentePerfilEntity,
  baseUrl: string,
  branding?: InstallerBrandingOptions
): string {
  let reglas: ReglaSoftwareItem[] = [];
  if (perfil.reglas_software) {
    try {
      reglas = JSON.parse(perfil.reglas_software) as ReglaSoftwareItem[];
    } catch {
      reglas = [];
    }
  }

  const lanBaseUrl = resolveLanBaseUrl(baseUrl);
  const lanIp = getLocalNetworkIp();

  const nodo = perfil.punto_distribucion;
  let effectiveNodoHost = nodo?.url_host?.replace(/^https?:\/\//, '') || lanIp;
  if (effectiveNodoHost === '127.0.0.1' || effectiveNodoHost === 'localhost') {
    effectiveNodoHost = lanIp;
  }

  const nodoUrl =
    nodo && nodo.tipo !== 'principal'
      ? `http://${effectiveNodoHost}:${nodo.puerto}`
      : `${lanBaseUrl}/api/v1/agente-arkora`;

  const configPayload = {
    perfil_id: perfil.id,
    nombre_perfil: perfil.nombre,
    version_agente: perfil.version,
    token_agente: perfil.token_agente,
    punto_distribucion_id: perfil.punto_distribucion_id,
    punto_distribucion_nombre: nodo?.nombre ?? 'Servidor Principal Arkora (Master)',
    punto_distribucion_codigo: nodo?.codigo ?? 'DP-MASTER-001',
    punto_distribucion_url: nodoUrl,
    servidor_principal_url: `${lanBaseUrl}/api/v1/agente-arkora`,
    fallback_principal: perfil.fallback_principal,
    intervalo_escaneo_min: perfil.intervalo_escaneo_min,
    limite_ram_mb: perfil.limite_ram_mb,
    scan_hardware: perfil.scan_hardware,
    scan_discos: perfil.scan_discos,
    scan_software: perfil.scan_software,
    scan_red: perfil.scan_red,
    habilitar_systray: perfil.habilitar_systray,
    habilitar_panel_tecnico: perfil.habilitar_panel_tecnico,
    pin_tecnico: perfil.pin_tecnico,
    puerto_panel_local: 17481,
    logo_sistema: branding?.logoSistema ?? '',
    nombre_institucion: branding?.nombreInstitucion ?? 'ARKORA TI',
    reglas_software: reglas,
  };

  return JSON.stringify(configPayload, null, 2);
}

/**
 * Construye el JSON de configuración para un Punto de Distribución (Nodo).
 */
export function buildNodeConfigJson(
  nodo: PuntoDistribucionEntity,
  baseUrl: string,
  branding?: InstallerBrandingOptions
): string {
  const lanBaseUrl = resolveLanBaseUrl(baseUrl);
  return JSON.stringify(
    {
      nodo_id: nodo.id,
      nombre_nodo: nodo.nombre,
      codigo_nodo: nodo.codigo,
      tipo_nodo: nodo.tipo,
      puerto_escucha: nodo.puerto,
      token_nodo: nodo.token_nodo,
      servidor_principal_url: `${lanBaseUrl}/api/v1/agente-arkora`,
      intervalo_sync_min: nodo.intervalo_sync_min,
      max_lote_equipos: nodo.max_lote_equipos,
      limite_ram_mb: nodo.limite_ram_mb,
      directorio_paquetes: './packages_cache',
      logo_sistema: branding?.logoSistema ?? '',
      nombre_institucion: branding?.nombreInstitucion ?? 'ARKORA TI',
    },
    null,
    2
  );
}

/**
 * Devuelve la ruta al binario Go compilado (arkora-agent.exe o arkora-node.exe).
 */
export function getCompiledGoBinaryPath(target: 'agent' | 'node'): string | null {
  const fileName = target === 'agent' ? 'arkora-agent.exe' : 'arkora-node.exe';
  const candidate = path.join(process.cwd(), 'src', 'agente-arkora', 'go-engine', 'bin', fileName);
  if (fs.existsSync(candidate)) {
    return candidate;
  }
  return null;
}

/**
 * Construye el ejecutable .exe personalizado incrustando el JSON de configuración al final del binario PE.
 */
export function buildPersonalizedAgentExe(
  perfil: AgentePerfilEntity,
  baseUrl: string,
  branding?: InstallerBrandingOptions
): Buffer | null {
  const binPath = getCompiledGoBinaryPath('agent');
  if (!binPath) return null;

  const effectiveBranding = resolveEffectiveBranding(branding);
  const rawBinary = fs.readFileSync(binPath);
  const patchedBinary = patchExeIconResource(rawBinary, effectiveBranding.iconBgraBase64);
  const configJson = buildAgentConfigJson(perfil, baseUrl, effectiveBranding);
  const trailer = Buffer.from(`${EMBEDDED_START}${configJson}${EMBEDDED_END}`, 'utf-8');

  return Buffer.concat([patchedBinary, trailer]);
}

/**
 * Construye el ejecutable .exe personalizado para un Punto de Distribución con su configuración incrustada.
 */
export function buildPersonalizedNodeExe(
  nodo: PuntoDistribucionEntity,
  baseUrl: string,
  branding?: InstallerBrandingOptions
): Buffer | null {
  const binPath = getCompiledGoBinaryPath('node');
  if (!binPath) return null;

  const effectiveBranding = resolveEffectiveBranding(branding);
  const rawBinary = fs.readFileSync(binPath);
  const patchedBinary = patchExeIconResource(rawBinary, effectiveBranding.iconBgraBase64);
  const configJson = buildNodeConfigJson(nodo, baseUrl, effectiveBranding);
  const trailer = Buffer.from(`${EMBEDDED_START}${configJson}${EMBEDDED_END}`, 'utf-8');

  return Buffer.concat([patchedBinary, trailer]);
}
