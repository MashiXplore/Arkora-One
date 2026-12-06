// src/frontend/services/incidencia.service.ts
// Capa de servicio frontend para Incidencias e Histórico Integral 360° de Equipos TI
// Skill: react-modernization — NUNCA hacer fetch directo dentro de componentes visuales

import type { ApiListResponse, ApiResponse } from '@/types/api.types';
import type {
  IncidenciaWithRelations,
  IncidenciaFilters,
  IncidenciaMetrics,
  CreateIncidenciaPayload,
  UpdateIncidenciaPayload,
  EquipoHistorialResumen,
} from '@/types/incidencia.types';
import type { EscalarIncidenciaInput } from '@/backend/validators/incidencia.validator';
import type { Orden } from '@/types/orden.types';

const BASE_URL = '/api/v1/incidencias';

export const incidenciaService = {
  async getAll(params: IncidenciaFilters = {}): Promise<ApiListResponse<IncidenciaWithRelations>> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 10),
      ...(params.search ? { search: params.search } : {}),
      ...(params.estado ? { estado: params.estado } : {}),
      ...(params.severidad ? { severidad: params.severidad } : {}),
      ...(params.categoria ? { categoria: params.categoria } : {}),
      ...(params.equipo_id ? { equipo_id: String(params.equipo_id) } : {}),
      ...(params.tecnico_id ? { tecnico_id: String(params.tecnico_id) } : {}),
    });
    const res = await fetch(`${BASE_URL}?${query}`);
    return res.json();
  },

  async getById(id: number): Promise<ApiResponse<IncidenciaWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}`);
    return res.json();
  },

  async create(
    data: CreateIncidenciaPayload & { solucion?: string | null; cerrar?: boolean }
  ): Promise<ApiResponse<IncidenciaWithRelations>> {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async update(
    id: number,
    data: UpdateIncidenciaPayload
  ): Promise<ApiResponse<IncidenciaWithRelations>> {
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

  async escalarAOrden(
    id: number,
    payload: EscalarIncidenciaInput = { tipo_servicio: 'reparacion' }
  ): Promise<ApiResponse<{ incidencia: IncidenciaWithRelations; orden: Orden }>> {
    const res = await fetch(`${BASE_URL}/${id}/escalar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async getMetrics(): Promise<ApiResponse<IncidenciaMetrics>> {
    const res = await fetch(`${BASE_URL}/metrics`);
    return res.json();
  },

  async getEquipoHistorial(equipoId: number): Promise<ApiResponse<EquipoHistorialResumen>> {
    const res = await fetch(`${BASE_URL}/historial-equipo/${equipoId}`);
    return res.json();
  },
};
