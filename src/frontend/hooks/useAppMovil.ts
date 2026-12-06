// src/frontend/hooks/useAppMovil.ts
// Hooks TanStack Query para el módulo App Móvil (Descarga APK integrado, QR, Configuración y Dispositivos)

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appMovilFrontendService } from '@/frontend/services/app-movil.service';
import type {
  DispositivoMovilFilters,
  MobileAppAdminConfig,
} from '@/types/app-movil.types';

export const APP_MOVIL_QUERY_KEY = ['app-movil'] as const;

export function useAppMovilEstado() {
  return useQuery({
    queryKey: [...APP_MOVIL_QUERY_KEY, 'estado'],
    queryFn: () => appMovilFrontendService.getEstadoIntegrado(),
    refetchInterval: (query) => {
      const res = query.state.data;
      if (res && res.success && res.data.apk.disponible) {
        return false;
      }
      return 5000;
    },
  });
}

export function useAppMovilDispositivos(filters: DispositivoMovilFilters = {}) {
  return useQuery({
    queryKey: [...APP_MOVIL_QUERY_KEY, 'dispositivos', filters],
    queryFn: () => appMovilFrontendService.getDispositivos(filters),
  });
}

export function useAppMovilMetrics() {
  return useQuery({
    queryKey: [...APP_MOVIL_QUERY_KEY, 'metrics'],
    queryFn: () => appMovilFrontendService.getMetrics(),
  });
}

export function useAppMovilEnlaceQr(enabled: boolean) {
  return useQuery({
    queryKey: [...APP_MOVIL_QUERY_KEY, 'qr-integrado'],
    queryFn: () => appMovilFrontendService.generarEnlaceQr(),
    enabled,
  });
}

export function useSaveConfigMovil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: MobileAppAdminConfig) =>
      appMovilFrontendService.saveConfigMovil(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: APP_MOVIL_QUERY_KEY });
    },
  });
}

export function useRevocarDispositivoMovil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, revocado }: { id: number; revocado: boolean }) =>
      appMovilFrontendService.revocarDispositivo(id, revocado),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: APP_MOVIL_QUERY_KEY });
    },
  });
}
