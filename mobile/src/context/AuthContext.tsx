// mobile/src/context/AuthContext.tsx
// Contexto global de sesión móvil, permisos RBAC, servidor LAN y configuración administrable

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SERVER_URL,
  loadSavedServerUrl,
  saveServerUrl,
} from '../config/server';
import {
  clearMobileSession,
  persistMobileSession,
  registerUnauthorizedHandler,
  restoreMobileSession,
} from '../services/apiClient';
import { arkoraApi } from '../services/arkoraApi';
import type {
  MobileAppAdminConfig,
  MobileUser,
  PermisoAccion,
  PermisoModuloItem,
  SystemConfig,
} from '../types/mobile.types';

const DEFAULT_MOBILE_CFG: MobileAppAdminConfig = {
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

interface AuthContextValue {
  ready: boolean;
  user: MobileUser | null;
  permisos: PermisoModuloItem[];
  mobileConfig: MobileAppAdminConfig;
  systemConfig: SystemConfig | null;
  serverUrl: string;
  isAdmin: boolean;
  can: (moduleSlug: string, action: PermisoAccion) => boolean;
  updateServerUrl: (url: string) => Promise<string>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: (revocarTodos?: boolean) => Promise<void>;
  refreshRemoteConfigs: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeRole(role: string | undefined): string {
  if (!role) return '';
  return role
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [permisos, setPermisos] = useState<PermisoModuloItem[]>([]);
  const [mobileConfig, setMobileConfig] = useState<MobileAppAdminConfig>(DEFAULT_MOBILE_CFG);
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [serverUrl, setServerUrlState] = useState(DEFAULT_SERVER_URL);

  const isAdmin = normalizeRole(user?.role) === 'ADMINISTRADOR';

  const refreshRemoteConfigs = useCallback(async () => {
    const [mobRes, sysRes, permRes] = await Promise.all([
      arkoraApi.getMobileAppConfig(),
      arkoraApi.getSystemConfig(),
      arkoraApi.getMePermisos(),
    ]);

    if (mobRes.success) {
      setMobileConfig(mobRes.data);
    }
    if (sysRes.success) {
      setSystemConfig(sysRes.data.config);
    }
    if (permRes.success) {
      setPermisos(permRes.data.permisos);
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
      setPermisos([]);
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    void (async () => {
      const savedUrl = await loadSavedServerUrl();
      setServerUrlState(savedUrl);

      const restored = await restoreMobileSession();
      if (restored) {
        setUser(restored.user);
        setPermisos(restored.permisos);
        void refreshRemoteConfigs();
      }
      setReady(true);
    })();
  }, [refreshRemoteConfigs]);

  const updateServerUrl = async (nextUrl: string) => {
    const clean = await saveServerUrl(nextUrl);
    setServerUrlState(clean);
    return clean;
  };

  const signIn = async (email: string, password: string) => {
    const res = await arkoraApi.login(email, password);
    if (!res.success) {
      return { ok: false, error: res.error.message };
    }

    await persistMobileSession({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      user: res.data.user,
      permisos: res.data.permisos,
    });

    setUser(res.data.user);
    setPermisos(res.data.permisos);
    void refreshRemoteConfigs();
    return { ok: true };
  };

  const signOut = async (revocarTodos = false) => {
    await arkoraApi.logout(revocarTodos).catch(() => null);
    await clearMobileSession();
    setUser(null);
    setPermisos([]);
  };

  const can = useCallback(
    (moduleSlug: string, action: PermisoAccion): boolean => {
      if (isAdmin) return true;
      const found = permisos.find((p) => p.slug === moduleSlug);
      if (!found) return action === 'read';
      if (action === 'create') return found.canCreate;
      if (action === 'read') return found.canRead;
      if (action === 'update') return found.canUpdate;
      if (action === 'delete') return found.canDelete;
      return false;
    },
    [isAdmin, permisos]
  );

  return (
    <AuthContext.Provider
      value={{
        ready,
        user,
        permisos,
        mobileConfig,
        systemConfig,
        serverUrl,
        isAdmin,
        can,
        updateServerUrl,
        signIn,
        signOut,
        refreshRemoteConfigs,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useMobileAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useMobileAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
