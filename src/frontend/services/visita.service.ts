// src/frontend/services/visita.service.ts
// Capa de servicio HTTP para el módulo de Visitas a Agencias (Regla 1 AGENTS.md)

import type { ApiListResponse, ApiResponse } from '@/types/api.types';
import type {
  AgenciaTelemetriaResumen,
  CatalogoTrabajoVisitaItem,
  CategoriaTrabajoVisita,
  CreateVisitaPayload,
  UpdateVisitaPayload,
  VisitaAgenciaWithRelations,
  VisitaAnexoItem,
  VisitaFilters,
  VisitaHistorialAgenciaItem,
  VisitaMetrics,
  VisitaPrecargaResult,
} from '@/types/visita.types';

const BASE_URL = '/api/v1/visitas';

export const visitaService = {
  async getAll(filters: VisitaFilters = {}): Promise<ApiListResponse<VisitaAgenciaWithRelations>> {
    const query = new URLSearchParams({
      page: String(filters.page ?? 1),
      pageSize: String(filters.pageSize ?? 10),
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.agencia_id ? { agencia_id: String(filters.agencia_id) } : {}),
      ...(filters.estado ? { estado: filters.estado } : {}),
      ...(filters.tipo ? { tipo: filters.tipo } : {}),
      ...(filters.fecha_desde ? { fecha_desde: filters.fecha_desde } : {}),
      ...(filters.fecha_hasta ? { fecha_hasta: filters.fecha_hasta } : {}),
    });
    const res = await fetch(`${BASE_URL}?${query}`);
    return res.json();
  },

  async getById(id: number): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}`);
    return res.json();
  },

  async create(payload: CreateVisitaPayload): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async update(
    id: number,
    payload: UpdateVisitaPayload
  ): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async remove(id: number): Promise<ApiResponse<null>> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async getPrecarga(params: {
    agenciaId: number;
    fecha?: string;
    hw: boolean;
    sw: boolean;
    rev: boolean;
    inc: boolean;
  }): Promise<ApiResponse<VisitaPrecargaResult>> {
    const query = new URLSearchParams({
      agenciaId: String(params.agenciaId),
      hw: params.hw ? '1' : '0',
      sw: params.sw ? '1' : '0',
      rev: params.rev ? '1' : '0',
      inc: params.inc ? '1' : '0',
      ...(params.fecha ? { fecha: params.fecha } : {}),
    });
    const res = await fetch(`${BASE_URL}/precarga?${query}`);
    return res.json();
  },

  async getHistorialAgencia(
    agenciaId: number
  ): Promise<ApiResponse<VisitaHistorialAgenciaItem[]>> {
    const res = await fetch(`${BASE_URL}/agencia/${agenciaId}/historial`);
    return res.json();
  },

  async getTelemetriaAgencia(
    agenciaId: number
  ): Promise<ApiResponse<AgenciaTelemetriaResumen>> {
    const res = await fetch(`${BASE_URL}/agencia/${agenciaId}/telemetria`);
    return res.json();
  },

  async getMetrics(): Promise<ApiResponse<VisitaMetrics>> {
    const res = await fetch(`${BASE_URL}/metrics`);
    return res.json();
  },

  async getCatalogoTrabajos(): Promise<ApiResponse<CatalogoTrabajoVisitaItem[]>> {
    const res = await fetch(`${BASE_URL}/catalogo-trabajos`);
    return res.json();
  },

  async createCatalogoTrabajo(data: {
    nombre: string;
    categoria: CategoriaTrabajoVisita;
  }): Promise<ApiResponse<CatalogoTrabajoVisitaItem>> {
    const res = await fetch(`${BASE_URL}/catalogo-trabajos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async emitir(id: number): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}/emitir`, {
      method: 'POST',
    });
    return res.json();
  },

  async devolverABorrador(id: number): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const res = await fetch(`${BASE_URL}/${id}/devolver`, {
      method: 'POST',
    });
    return res.json();
  },

  async addAnexo(
    visitaId: number,
    titulo: string,
    descripcion: string,
    fotos: File[]
  ): Promise<ApiResponse<VisitaAnexoItem>> {
    const formData = new FormData();
    formData.append('titulo', titulo);
    if (descripcion.trim()) {
      formData.append('descripcion', descripcion.trim());
    }
    for (const f of fotos) {
      formData.append('fotos', f);
    }

    const res = await fetch(`${BASE_URL}/${visitaId}/anexos`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  async removeAnexo(visitaId: number, anexoId: number): Promise<ApiResponse<null>> {
    const res = await fetch(`${BASE_URL}/${visitaId}/anexos/${anexoId}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async cerrarConPdf(
    visitaId: number,
    pdfFile: File
  ): Promise<ApiResponse<VisitaAgenciaWithRelations>> {
    const formData = new FormData();
    formData.append('pdf', pdfFile);

    const res = await fetch(`${BASE_URL}/${visitaId}/cerrar`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  async sincronizarEquipoInventario(
    visitaId: number,
    equipoId: number,
    funcionarioId: number | null
  ): Promise<ApiResponse<{ id: number; numero_etiqueta: string; funcionario_id: number | null }>> {
    const res = await fetch(`${BASE_URL}/${visitaId}/sincronizar-equipo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipoId, funcionarioId }),
    });
    return res.json();
  },

  getArchivoUrl(relativeRuta: string): string {
    const clean = relativeRuta.replace(/^\/+/, '');
    return `${BASE_URL}/archivos/${clean}`;
  },
};
