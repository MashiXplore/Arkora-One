// mobile/src/services/apiClient.ts
// Cliente HTTP centralizado para Arkora Móvil: Bearer JWT en SecureStore + Refresh automático + Caché de lectura

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { APP_VERSION_NAME, getServerUrl } from '../config/server';
import type { ApiResponse, MobileUser, PermisoModuloItem } from '../types/mobile.types';

const ACCESS_TOKEN_KEY = 'arkora_mobile_access_token';
const REFRESH_TOKEN_KEY = 'arkora_mobile_refresh_token';
const SESSION_USER_KEY = 'arkora_mobile_user_json';
const SESSION_PERMS_KEY = 'arkora_mobile_perms_json';
const READ_CACHE_PREFIX = 'arkora_read_cache:';

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let onUnauthorizedLogout: (() => void) | null = null;

export function registerUnauthorizedHandler(cb: (() => void) | null): void {
  onUnauthorizedLogout = cb;
}

async function secureSet(key: string, val: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, val);
  } else {
    await SecureStore.setItemAsync(key, val);
  }
}

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function persistMobileSession(params: {
  accessToken: string;
  refreshToken: string;
  user: MobileUser;
  permisos: PermisoModuloItem[];
}): Promise<void> {
  memoryAccessToken = params.accessToken;
  memoryRefreshToken = params.refreshToken;
  await Promise.all([
    secureSet(ACCESS_TOKEN_KEY, params.accessToken),
    secureSet(REFRESH_TOKEN_KEY, params.refreshToken),
    AsyncStorage.setItem(SESSION_USER_KEY, JSON.stringify(params.user)),
    AsyncStorage.setItem(SESSION_PERMS_KEY, JSON.stringify(params.permisos)),
  ]);
}

export async function restoreMobileSession(): Promise<{
  accessToken: string;
  refreshToken: string;
  user: MobileUser;
  permisos: PermisoModuloItem[];
} | null> {
  const [access, refresh, rawUser, rawPerms] = await Promise.all([
    secureGet(ACCESS_TOKEN_KEY),
    secureGet(REFRESH_TOKEN_KEY),
    AsyncStorage.getItem(SESSION_USER_KEY),
    AsyncStorage.getItem(SESSION_PERMS_KEY),
  ]);

  if (!access || !refresh || !rawUser) return null;

  try {
    const user = JSON.parse(rawUser) as MobileUser;
    const permisos = rawPerms ? (JSON.parse(rawPerms) as PermisoModuloItem[]) : [];
    // Descartar tokens antiguos sobredimensionados (>4KB) para evitar error HTTP 431
    if (access.length > 4096) {
      await clearMobileSession();
      return null;
    }
    memoryAccessToken = access;
    memoryRefreshToken = refresh;
    return { accessToken: access, refreshToken: refresh, user, permisos };
  } catch {
    return null;
  }
}

export async function clearMobileSession(): Promise<void> {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  await Promise.all([
    secureDelete(ACCESS_TOKEN_KEY),
    secureDelete(REFRESH_TOKEN_KEY),
    AsyncStorage.removeItem(SESSION_USER_KEY),
    AsyncStorage.removeItem(SESSION_PERMS_KEY),
  ]);
}

export function getStoredRefreshToken(): string | null {
  return memoryRefreshToken;
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function tryRefreshAccessToken(): Promise<boolean> {
  if (activeRefreshPromise) return activeRefreshPromise;

  activeRefreshPromise = (async () => {
    try {
      const refresh = memoryRefreshToken ?? (await secureGet(REFRESH_TOKEN_KEY));
      if (!refresh) return false;

      const res = await fetch(`${getServerUrl()}/api/v1/auth/mobile/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refreshToken: refresh,
          app_version: APP_VERSION_NAME,
        }),
      });

      if (!res.ok) return false;

      const json = (await res.json()) as ApiResponse<{
        accessToken: string;
        refreshToken: string;
        user: MobileUser;
        permisos: PermisoModuloItem[];
      }>;

      if (!json.success) return false;

      await persistMobileSession({
        accessToken: json.data.accessToken,
        refreshToken: json.data.refreshToken,
        user: json.data.user,
        permisos: json.data.permisos,
      });
      return true;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export async function apiRequest<TResponse>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    skipAuth?: boolean;
  } = {}
): Promise<TResponse> {
  const method = options.method ?? 'GET';
  const url = `${getServerUrl()}${path}`;
  const cacheKey = `${READ_CACHE_PREFIX}${path}`;

  const executeFetch = async (tokenToUse: string | null) => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (!options.skipAuth && tokenToUse) {
      headers.Authorization = `Bearer ${tokenToUse}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    try {
      return await fetch(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    let res = await executeFetch(memoryAccessToken);

    if (res.status === 401 && !options.skipAuth) {
      const refreshed = await tryRefreshAccessToken();
      if (refreshed && memoryAccessToken) {
        res = await executeFetch(memoryAccessToken);
      } else {
        await clearMobileSession();
        onUnauthorizedLogout?.();
      }
    }

    const json = (await res.json()) as TResponse;

    // Guardar instantánea de lectura en caché local para modo sin señal
    if (method === 'GET' && res.ok) {
      void AsyncStorage.setItem(cacheKey, JSON.stringify(json));
    }

    return json;
  } catch (err) {
    // Si es lectura GET y no hay red, servir copia en caché local
    if (method === 'GET') {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        return JSON.parse(cached) as TResponse;
      }
    }

    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo de espera agotado al conectar con el servidor Arkora'
        : 'Sin conexión con el servidor. Verifique Wi-Fi o la IP configurada.';

    return {
      success: false,
      error: { code: 'NETWORK_ERROR', message },
    } as unknown as TResponse;
  }
}
