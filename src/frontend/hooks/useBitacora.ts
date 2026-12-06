// src/frontend/hooks/useBitacora.ts
// Hooks TanStack Query para el módulo de Bitácora Técnica y Movimientos Internos
// Skill: react-modernization

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bitacoraService } from '@/frontend/services/bitacora.service';
import type {
  BitacoraFilters,
  CreateBitacoraPayload,
  UpdateBitacoraPayload,
} from '@/types/bitacora.types';
import { INCIDENCIAS_QUERY_KEY } from './useIncidencias';

export const BITACORA_QUERY_KEY = 'bitacora';

export function useBitacora(filters: BitacoraFilters = {}) {
  return useQuery({
    queryKey: [BITACORA_QUERY_KEY, 'list', filters],
    queryFn: () => bitacoraService.getAll(filters),
  });
}

export function useBitacoraMetrics() {
  return useQuery({
    queryKey: [BITACORA_QUERY_KEY, 'metrics'],
    queryFn: () => bitacoraService.getMetrics(),
  });
}

export function useCreateBitacora() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateBitacoraPayload) => bitacoraService.create(data),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [BITACORA_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: ['ordenes'] });
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY, 'historial-equipo'] });
      }
    },
  });
}

export function useUpdateBitacora() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateBitacoraPayload }) =>
      bitacoraService.update(id, data),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [BITACORA_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: ['ordenes'] });
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY, 'historial-equipo'] });
      }
    },
  });
}

export function useDeleteBitacora() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => bitacoraService.remove(id),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: [BITACORA_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: ['ordenes'] });
        queryClient.invalidateQueries({ queryKey: [INCIDENCIAS_QUERY_KEY, 'historial-equipo'] });
      }
    },
  });
}
