// src/frontend/services/config.service.ts
// Servicio de configuración del sistema sincronizado con MySQL (/api/v1/config) y caché localStorage
// Skill: api-design-principles, react-modernization

import { DEFAULT_CONFIG, type SystemConfig } from '@/types/config.types';
import type { ApiResponse } from '@/types/api.types';

const STORAGE_KEY = 'arkora_system_config';
const LOGO_SISTEMA_KEY = 'arkora_logo_sistema';
const LOGO_INFORMES_KEY = 'arkora_logo_informes';

function writeToLocalCache(newConfig: SystemConfig): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (newConfig.institucion?.logoSistema) {
      try {
        localStorage.setItem(LOGO_SISTEMA_KEY, newConfig.institucion.logoSistema);
      } catch (e) {
        console.warn('[configService] No se pudo guardar logoSistema en llave dedicada:', e);
      }
    } else {
      localStorage.removeItem(LOGO_SISTEMA_KEY);
    }

    if (newConfig.institucion?.logoInformes) {
      try {
        localStorage.setItem(LOGO_INFORMES_KEY, newConfig.institucion.logoInformes);
      } catch (e) {
        console.warn('[configService] No se pudo guardar logoInformes en llave dedicada:', e);
      }
    } else {
      localStorage.removeItem(LOGO_INFORMES_KEY);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
    return true;
  } catch (error) {
    console.error('[configService] Error al actualizar caché local de configuración:', error);
    return false;
  }
}

export const configService = {
  hasLocalCustomConfig(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LOGO_SISTEMA_KEY) ||
        localStorage.getItem(LOGO_INFORMES_KEY)
    );
  },

  getConfig(): SystemConfig {
    if (typeof window === 'undefined') {
      return DEFAULT_CONFIG;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      let parsed: Partial<SystemConfig> = {};
      if (stored) {
        parsed = JSON.parse(stored) as SystemConfig;
      }

      const storedLogoSistema =
        localStorage.getItem(LOGO_SISTEMA_KEY) ?? parsed.institucion?.logoSistema ?? null;
      const storedLogoInformes =
        localStorage.getItem(LOGO_INFORMES_KEY) ?? parsed.institucion?.logoInformes ?? null;

      const institucion = {
        ...DEFAULT_CONFIG.institucion,
        ...(parsed.institucion || {}),
        logoSistema: storedLogoSistema,
        logoInformes: storedLogoInformes,
      };

      return {
        firmasOrdenes: Array.isArray(parsed.firmasOrdenes)
          ? parsed.firmasOrdenes
          : DEFAULT_CONFIG.firmasOrdenes,
        firmasInformes: Array.isArray(parsed.firmasInformes)
          ? parsed.firmasInformes
          : DEFAULT_CONFIG.firmasInformes,
        firmasAsignaciones: Array.isArray(parsed.firmasAsignaciones)
          ? parsed.firmasAsignaciones
          : DEFAULT_CONFIG.firmasAsignaciones,
        institucion,
      };
    } catch (e) {
      console.error('[configService] Error al cargar la configuración:', e);
    }

    return DEFAULT_CONFIG;
  },

  async syncFromServer(): Promise<SystemConfig> {
    if (typeof window === 'undefined') return DEFAULT_CONFIG;
    try {
      const res = await fetch('/api/v1/config', { credentials: 'include' });
      if (!res.ok) return this.getConfig();

      const json = (await res.json()) as ApiResponse<{
        config: SystemConfig;
        hasStoredConfig: boolean;
      }>;

      if (!json.success || !json.data) {
        return this.getConfig();
      }

      // Migración automática: si en MySQL aún no hay configuración guardada pero el navegador
      // ya tiene logos/firmas configurados localmente, se suben automáticamente al servidor.
      if (!json.data.hasStoredConfig && this.hasLocalCustomConfig()) {
        const localCfg = this.getConfig();
        await this.persistToServer(localCfg);
        return localCfg;
      }

      if (json.data.hasStoredConfig) {
        writeToLocalCache(json.data.config);
        window.dispatchEvent(new Event('arkora_config_updated'));
        return json.data.config;
      }
    } catch {
      // Si el usuario está en /login o sin red temporal, conservar caché local
    }
    return this.getConfig();
  },

  async persistToServer(newConfig: SystemConfig): Promise<boolean> {
    try {
      const res = await fetch('/api/v1/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newConfig),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  saveConfig(newConfig: SystemConfig): boolean {
    if (typeof window === 'undefined') return false;
    const ok = writeToLocalCache(newConfig);
    window.dispatchEvent(new Event('arkora_config_updated'));
    void this.persistToServer(newConfig);
    return ok;
  },

  resetConfig(): SystemConfig {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LOGO_SISTEMA_KEY);
      localStorage.removeItem(LOGO_INFORMES_KEY);
      window.dispatchEvent(new Event('arkora_config_updated'));
      void this.persistToServer(DEFAULT_CONFIG);
    }
    return DEFAULT_CONFIG;
  },
};
