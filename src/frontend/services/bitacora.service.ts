// src/frontend/services/bitacora.service.ts
// Capa de servicio frontend para Bitácora Técnica y Movimientos Internos
// Skill: react-modernization — NUNCA hacer fetch directo dentro de componentes visuales

import type { ApiListResponse, ApiResponse } from '@/types/api.types';
import type {
  BitacoraEventoWithRelations,
  BitacoraFilters,
  BitacoraMetrics,
  CreateBitacoraPayload,
  UpdateBitacoraPayload,
} from '@/types/bitacora.types';

const BASE_URL = '/api/v1/bitacora';

export const bitacoraService = {
  async getAll(params: BitacoraFilters = {}): Promise<ApiListResponse<BitacoraEventoWithRelations>> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 10),
      ...(params.search ? { search: params.search } : {}),
      ...(params.tipo_evento ? { tipo_evento: params.tipo_evento } : {}),
      ...(params.estado ? { estado: params.estado } : {}),
      ...(params.equipo_id ? { equipo_id: String(params.equipo_id) } : {}),
      ...(params.tecnico_id ? { tecnico_id: String(params.tecnico_id) } : {}),
    });
    const res = await fetch(`${BASE_URL}?${query}`);
    return res.json();
  },

  async getById(id: number): Promise<ApiResponse<BitacoraEventoWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}`);
    return res.json();
  },

  async create(data: CreateBitacoraPayload): Promise<ApiResponse<BitacoraEventoWithRelations>> {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async update(
    id: number,
    data: UpdateBitacoraPayload
  ): Promise<ApiResponse<BitacoraEventoWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async remove(id: number): Promise<ApiResponse<null>> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async getMetrics(): Promise<ApiResponse<BitacoraMetrics>> {
    const res = await fetch(`${BASE_URL}/metrics`);
    return res.json();
  },
};
