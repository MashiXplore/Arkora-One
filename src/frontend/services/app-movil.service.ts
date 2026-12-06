// src/frontend/services/app-movil.service.ts
// Servicio HTTP cliente para descarga directa del APK integrado, QR, configuración móvil y dispositivos

import type { ApiListResponse, ApiResponse } from '@/types/api.types';
import type {
  AppMovilDownloadTokenResponse,
  AppMovilMetrics,
  BuiltInApkStatus,
  DispositivoMovilEntity,
  DispositivoMovilFilters,
  MobileAppAdminConfig,
} from '@/types/app-movil.types';

export const appMovilFrontendService = {
  async getEstadoIntegrado(): Promise<
    ApiResponse<{ apk: BuiltInApkStatus; config: MobileAppAdminConfig }>
  > {
    const res = await fetch('/api/v1/app-movil/estado', {
      credentials: 'include',
    });
    return res.json();
  },

  async saveConfigMovil(
    payload: MobileAppAdminConfig
  ): Promise<ApiResponse<MobileAppAdminConfig>> {
    const res = await fetch('/api/v1/app-movil/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async generarEnlaceQr(): Promise<ApiResponse<AppMovilDownloadTokenResponse>> {
    const res = await fetch('/api/v1/app-movil/enlace-qr', {
      credentials: 'include',
    });
    return res.json();
  },

  async getDispositivos(
    filters: DispositivoMovilFilters = {}
  ): Promise<ApiListResponse<DispositivoMovilEntity>> {
    const params = new URLSearchParams();
    if (filters.page) params.set('page', String(filters.page));
    if (filters.pageSize) params.set('pageSize', String(filters.pageSize));
    if (filters.search) params.set('search', filters.search);
    if (typeof filters.revocado === 'boolean') params.set('revocado', String(filters.revocado));

    const res = await fetch(`/api/v1/app-movil/dispositivos?${params.toString()}`, {
      credentials: 'include',
    });
    return res.json();
  },

  async revocarDispositivo(
    id: number,
    revocado: boolean
  ): Promise<ApiResponse<DispositivoMovilEntity>> {
    const res = await fetch(`/api/v1/app-movil/dispositivos/${id}/revocar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ revocado }),
    });
    return res.json();
  },

  async getMetrics(): Promise<ApiResponse<AppMovilMetrics>> {
    const res = await fetch('/api/v1/app-movil/metrics', {
      credentials: 'include',
    });
    return res.json();
  },

  getDirectApkDownloadUrl(): string {
    return '/api/v1/app-movil/descargar';
  },
};
