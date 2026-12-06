// src/backend/services/orden-unified.service.ts
// Lógica de negocio para el listado y métricas unificadas de Órdenes de Servicio
// Skill: api-design-principles, typescript-pro

import { ordenUnifiedRepository } from '@/backend/repositories/orden-unified.repository';
import type { CategoriaOperacionOrden, Prioridad } from '@/types/orden.types';

export const ordenUnifiedService = {
  async getUnifiedOperaciones(params: {
    page: number;
    pageSize: number;
    search?: string;
    categoria?: CategoriaOperacionOrden;
    subtipo?: string;
    estado?: string;
    prioridad?: Prioridad;
  }) {
    return ordenUnifiedRepository.findUnified(params);
  },

  async getUnifiedMetrics() {
    return ordenUnifiedRepository.getUnifiedMetrics();
  },
};
