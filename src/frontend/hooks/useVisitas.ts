// src/frontend/hooks/useVisitas.ts
// Hooks TanStack Query para el módulo de Visitas a Agencias (Regla 1 AGENTS.md)

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { visitaService } from '@/frontend/services/visita.service';
import { EQUIPOS_QUERY_KEY } from '@/frontend/hooks/useEquipos';
import type {
  CategoriaTrabajoVisita,
  CreateVisitaPayload,
  UpdateVisitaPayload,
  VisitaFilters,
} from '@/types/visita.types';

export const VISITAS_QUERY_KEY = 'visitas';
export const VISITAS_CATALOGO_KEY = 'visitas_catalogo_trabajos';

export function useVisitas(filters: VisitaFilters = {}) {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'list', filters],
    queryFn: () => visitaService.getAll(filters),
  });
}

export function useVisitaById(id: number | null) {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'detail', id],
    queryFn: () => visitaService.getById(id as number),
    enabled: Boolean(id && id > 0),
  });
}

export function useVisitaMetrics() {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'metrics'],
    queryFn: () => visitaService.getMetrics(),
  });
}

export function useVisitaPrecarga(params: {
  agenciaId: number | null;
  fecha?: string;
  hw: boolean;
  sw: boolean;
  rev: boolean;
  inc: boolean;
}) {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'precarga', params],
    queryFn: () =>
      visitaService.getPrecarga({
        agenciaId: params.agenciaId as number,
        fecha: params.fecha,
        hw: params.hw,
        sw: params.sw,
        rev: params.rev,
        inc: params.inc,
      }),
    enabled: Boolean(
      params.agenciaId &&
        params.agenciaId > 0 &&
        (params.hw || params.sw || params.rev || params.inc)
    ),
  });
}

export function useVisitaHistorialAgencia(agenciaId: number | null) {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'historial-agencia', agenciaId],
    queryFn: () => visitaService.getHistorialAgencia(agenciaId as number),
    enabled: Boolean(agenciaId && agenciaId > 0),
  });
}

export function useVisitaTelemetriaAgencia(agenciaId: number | null, enabled = true) {
  return useQuery({
    queryKey: [VISITAS_QUERY_KEY, 'telemetria-agencia', agenciaId],
    queryFn: () => visitaService.getTelemetriaAgencia(agenciaId as number),
    enabled: Boolean(enabled && agenciaId && agenciaId > 0),
  });
}

export function useCatalogoTrabajosVisita() {
  return useQuery({
    queryKey: [VISITAS_CATALOGO_KEY],
    queryFn: () => visitaService.getCatalogoTrabajos(),
  });
}

export function useCreateCatalogoTrabajo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { nombre: string; categoria: CategoriaTrabajoVisita }) =>
      visitaService.createCatalogoTrabajo(data),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_CATALOGO_KEY] });
      }
    },
  });
}

export function useCreateVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateVisitaPayload) => visitaService.create(payload),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useUpdateVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateVisitaPayload }) =>
      visitaService.update(id, payload),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useDeleteVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => visitaService.remove(id),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useEmitirVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => visitaService.emitir(id),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useDevolverVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => visitaService.devolverABorrador(id),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useAddAnexoVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      visitaId: number;
      titulo: string;
      descripcion: string;
      fotos: File[];
    }) => visitaService.addAnexo(params.visitaId, params.titulo, params.descripcion, params.fotos),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useRemoveAnexoVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { visitaId: number; anexoId: number }) =>
      visitaService.removeAnexo(params.visitaId, params.anexoId),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useCerrarVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { visitaId: number; pdfFile: File }) =>
      visitaService.cerrarConPdf(params.visitaId, params.pdfFile),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}

export function useSincronizarEquipoVisita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { visitaId: number; equipoId: number; funcionarioId: number | null }) =>
      visitaService.sincronizarEquipoInventario(
        params.visitaId,
        params.equipoId,
        params.funcionarioId
      ),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [EQUIPOS_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: [VISITAS_QUERY_KEY] });
      }
    },
  });
}
