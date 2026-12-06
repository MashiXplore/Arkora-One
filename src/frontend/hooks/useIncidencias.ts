// src/frontend/hooks/useIncidencias.ts
// Hooks TanStack Query para el módulo de Incidencias e Histórico 360° de Equipos TI
// Skill: react-modernization

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { incidenciaService } from '@/frontend/services/incidencia.service';
import type {
  IncidenciaFilters,
  CreateIncidenciaPayload,
  UpdateIncidenciaPayload,
} from '@/types/incidencia.types';
import type { EscalarIncidenciaInput } from '@/backend/validators/incidencia.validator';
import { ORDENES_QUERY_KEY } from './useOrdenes';
import { EQUIPOS_QUERY_KEY } from './useEquipos';

export const INCIDENCIAS_QUERY_KEY = 'incidencias';

export function useIncidencias(filters: IncidenciaFilters = {}) {
  return useQuery({
    queryKey: [INCIDENCIAS_QUERY_KEY, 'list', filters],
    queryFn: () => incidenciaService.getAll(filters),
  });
}

export function useIncidenciaMetrics() {
  return useQuery({
    queryKey: [INCIDENCIAS_QUERY_KEY, 'metrics'],
    queryFn: () => incidenciaService.getMetrics(),
  });
}

export function useEquipoHistorial(equipoId: number | null) {
  return useQuery({
    queryKey: [INCIDENCIAS_QUERY_KEY, 'historial-equipo', equipoId],
    queryFn: () => incidenciaService.getEquipoHistorial(equipoId as number),
    enabled: Boolean(equipoId && equipoId > 0),
  });
}

export function useCreateIncidencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateIncidenciaPayload & { solucion?: string | null; cerrar?: boolean }) =>
      incidenciaService.create(data),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY] });
      }
    },
  });
}

export function useUpdateIncidencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateIncidenciaPayload }) =>
      incidenciaService.update(id, data),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY] });
      }
    },
  });
}

export function useDeleteIncidencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => incidenciaService.remove(id),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY] });
      }
    },
  });
}

export function useEscalarIncidencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload?: EscalarIncidenciaInput }) =>
      incidenciaService.escalarAOrden(id, payload),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: [ORDENES_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: [EQUIPOS_QUERY_KEY] });
      }
    },
  });
}
