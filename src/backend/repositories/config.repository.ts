// src/backend/repositories/config.repository.ts
// Persistencia de configuración institucional (logos, firmas y datos Diaconía) en MySQL

import { prisma } from '@/backend/db/prisma';
import { DEFAULT_CONFIG, type SystemConfig } from '@/types/config.types';
import {
  DEFAULT_MOBILE_APP_CONFIG,
  type MobileAppAdminConfig,
} from '@/types/app-movil.types';

const SYSTEM_CONFIG_KEY = 'system_config';
const MOBILE_APP_CONFIG_KEY = 'mobile_app_config';

export const configRepository = {
  async getSystemConfig(): Promise<{ config: SystemConfig; hasStoredConfig: boolean }> {
    const row = await prisma.configuracionSistema.findUnique({
      where: { clave: SYSTEM_CONFIG_KEY },
    });

    if (!row) {
      return { config: DEFAULT_CONFIG, hasStoredConfig: false };
    }

    try {
      const parsed = JSON.parse(row.valor_json) as Partial<SystemConfig>;
      const config: SystemConfig = {
        firmasOrdenes: Array.isArray(parsed.firmasOrdenes)
          ? parsed.firmasOrdenes
          : DEFAULT_CONFIG.firmasOrdenes,
        firmasInformes: Array.isArray(parsed.firmasInformes)
          ? parsed.firmasInformes
          : DEFAULT_CONFIG.firmasInformes,
        firmasAsignaciones: Array.isArray(parsed.firmasAsignaciones)
          ? parsed.firmasAsignaciones
          : DEFAULT_CONFIG.firmasAsignaciones,
        institucion: {
          ...DEFAULT_CONFIG.institucion,
          ...(parsed.institucion ?? {}),
        },
      };
      return { config, hasStoredConfig: true };
    } catch {
      return { config: DEFAULT_CONFIG, hasStoredConfig: false };
    }
  },

  async saveSystemConfig(config: SystemConfig, updatedBy?: number): Promise<SystemConfig> {
    const json = JSON.stringify(config);
    await prisma.configuracionSistema.upsert({
      where: { clave: SYSTEM_CONFIG_KEY },
      update: {
        valor_json: json,
        updated_by: updatedBy ?? null,
      },
      create: {
        clave: SYSTEM_CONFIG_KEY,
        valor_json: json,
        updated_by: updatedBy ?? null,
      },
    });
    return config;
  },

  async getMobileAppConfig(): Promise<MobileAppAdminConfig> {
    const row = await prisma.configuracionSistema.findUnique({
      where: { clave: MOBILE_APP_CONFIG_KEY },
    });

    if (!row) return DEFAULT_MOBILE_APP_CONFIG;

    try {
      const parsed = JSON.parse(row.valor_json) as Partial<MobileAppAdminConfig>;
      return {
        modulos: {
          ...DEFAULT_MOBILE_APP_CONFIG.modulos,
          ...(parsed.modulos ?? {}),
        },
        permitirFotosCamara:
          typeof parsed.permitirFotosCamara === 'boolean'
            ? parsed.permitirFotosCamara
            : DEFAULT_MOBILE_APP_CONFIG.permitirFotosCamara,
        permitirCompartirPdf:
          typeof parsed.permitirCompartirPdf === 'boolean'
            ? parsed.permitirCompartirPdf
            : DEFAULT_MOBILE_APP_CONFIG.permitirCompartirPdf,
        avisoOperativo:
          typeof parsed.avisoOperativo === 'string' ? parsed.avisoOperativo : '',
        urlServidorSugerida: parsed.urlServidorSugerida ?? null,
      };
    } catch {
      return DEFAULT_MOBILE_APP_CONFIG;
    }
  },

  async saveMobileAppConfig(
    config: MobileAppAdminConfig,
    updatedBy?: number
  ): Promise<MobileAppAdminConfig> {
    const json = JSON.stringify(config);
    await prisma.configuracionSistema.upsert({
      where: { clave: MOBILE_APP_CONFIG_KEY },
      update: {
        valor_json: json,
        updated_by: updatedBy ?? null,
      },
      create: {
        clave: MOBILE_APP_CONFIG_KEY,
        valor_json: json,
        updated_by: updatedBy ?? null,
      },
    });
    return config;
  },
};
