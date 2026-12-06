// mobile/src/config/server.ts
// Gestión de la URL del servidor Arkora (preconfigurada con la IP LAN del servidor local)

import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_SERVER_URL = 'http://192.168.0.21:3000';
export const APP_VERSION_NAME = '1.0.1';
export const APP_VERSION_CODE = 2;

const SERVER_URL_STORAGE_KEY = 'arkora_mobile_server_url';

let currentServerUrl = DEFAULT_SERVER_URL;

export function normalizeServerUrl(raw: string): string {
  let clean = raw.trim().replace(/\/+$/, '');
  if (!clean) return DEFAULT_SERVER_URL;

  // Si escaneó un enlace completo de descarga QR, extraer el protocolo + host:puerto
  try {
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      const parsed = new URL(clean);
      return parsed.origin;
    }
  } catch {
    // Continuar con normalización básica
  }

  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `http://${clean}`;
  }
  return clean;
}

export async function loadSavedServerUrl(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(SERVER_URL_STORAGE_KEY);
    if (stored) {
      currentServerUrl = normalizeServerUrl(stored);
    }
  } catch {
    // Usar URL LAN por defecto
  }
  return currentServerUrl;
}

export function getServerUrl(): string {
  return currentServerUrl;
}

export async function saveServerUrl(nextUrl: string): Promise<string> {
  const normalized = normalizeServerUrl(nextUrl);
  currentServerUrl = normalized;
  await AsyncStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
  return normalized;
}
