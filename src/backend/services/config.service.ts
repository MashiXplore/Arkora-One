// src/backend/services/config.service.ts
// Servicio de negocio para Configuración Institucional en MySQL

import { configRepository } from '@/backend/repositories/config.repository';
import { DEFAULT_CONFIG, type SystemConfig } from '@/types/config.types';

export const backendConfigService = {
  async obtenerConfiguracion() {
    return configRepository.getSystemConfig();
  },

  async guardarConfiguracion(config: SystemConfig, updatedBy?: number) {
    return configRepository.saveSystemConfig(config, updatedBy);
  },

  async restablecerConfiguracion(updatedBy?: number) {
    return configRepository.saveSystemConfig(DEFAULT_CONFIG, updatedBy);
  },
};
