// src/agente-arkora/frontend/services/agente-arkora.service.ts
// Servicio HTTP del frontend para el módulo aislado Agente Arkora

import type {
  AgentePerfilEntity,
  PuntoDistribucionEntity,
  PaqueteDistribucionEntity,
  EquipoTelemetriaEntity,
  AgenteArkoraMetricsData,
  TerminalExecRequest,
  TerminalExecResult,
} from '../../types/agente-arkora.types';
import type {
  CreateAgentePerfilInput,
  UpdateAgentePerfilInput,
  CreatePuntoDistribucionInput,
  UpdatePuntoDistribucionInput,
  CreatePaqueteDistribucionInput,
} from '../../validators/agente-arkora.validator';

export interface AgenteArkoraStateResponse {
  success: boolean;
  data: {
    perfiles: AgentePerfilEntity[];
    nodos: PuntoDistribucionEntity[];
    paquetes: PaqueteDistribucionEntity[];
    telemetrias: EquipoTelemetriaEntity[];
    metrics: AgenteArkoraMetricsData;
  };
  message: string;
}

const BASE_URL = '/api/v1/agente-arkora';

/**
 * Rasteriza el logo del sistema en un lienzo 64x64 y devuelve los 16,384 bytes
 * en formato DIB BGRA bottom-up codificados en Base64 para inyectarlos como
 * icono nativo (.rsrc RT_ICON) dentro del ejecutable .exe de Windows.
 */
async function rasterizeLogoToBgra64Base64(logoSrc: string): Promise<string> {
  if (typeof window === 'undefined' || !logoSrc) return '';
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve('');
            return;
          }

          // Fondo redondeado limpio para que el logo luzca nítido en el Explorador de Windows y Barra de Tareas
          ctx.clearRect(0, 0, 64, 64);
          const r = 14;
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.lineTo(64 - r, 0);
          ctx.quadraticCurveTo(64, 0, 64, r);
          ctx.lineTo(64, 64 - r);
          ctx.quadraticCurveTo(64, 64, 64 - r, 64);
          ctx.lineTo(r, 64);
          ctx.quadraticCurveTo(0, 64, 0, 64 - r);
          ctx.lineTo(0, r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#2563eb';
          ctx.stroke();

          // Escalar proporcionalmente el logo dentro del cuadro 52x52 centrado
          const pad = 6;
          const maxW = 64 - pad * 2;
          const maxH = 64 - pad * 2;
          const scale = Math.min(maxW / (img.width || 64), maxH / (img.height || 64));
          const drawW = Math.max(1, (img.width || 64) * scale);
          const drawH = Math.max(1, (img.height || 64) * scale);
          const dx = (64 - drawW) / 2;
          const dy = (64 - drawH) / 2;
          ctx.drawImage(img, dx, dy, drawW, drawH);

          const imgData = ctx.getImageData(0, 0, 64, 64).data;
          const bgra = new Uint8Array(64 * 64 * 4);
          for (let y = 0; y < 64; y++) {
            const srcRow = 63 - y; // Bottom-up DIB
            for (let x = 0; x < 64; x++) {
              const srcIdx = (srcRow * 64 + x) * 4;
              const dstIdx = (y * 64 + x) * 4;
              bgra[dstIdx + 0] = imgData[srcIdx + 2]; // B
              bgra[dstIdx + 1] = imgData[srcIdx + 1]; // G
              bgra[dstIdx + 2] = imgData[srcIdx + 0]; // R
              bgra[dstIdx + 3] = imgData[srcIdx + 3]; // A
            }
          }

          let binary = '';
          for (let i = 0; i < bgra.length; i++) {
            binary += String.fromCharCode(bgra[i]);
          }
          const b64 = window.btoa(binary);
          sessionStorage.setItem('arkora_cached_icon_bgra64', b64);
          resolve(b64);
        } catch {
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = logoSrc;
    } catch {
      resolve('');
    }
  });
}

function readLocalSystemBranding(): { logoSistema: string; nombreInstitucion: string } {
  if (typeof window === 'undefined') {
    return { logoSistema: '', nombreInstitucion: 'ARKORA TI' };
  }
  let logoSistema =
    localStorage.getItem('arkora_logo_sistema') ||
    localStorage.getItem('arkora_logo_informes') ||
    '';
  let nombreInstitucion = 'ARKORA TI';
  try {
    const rawCfg = localStorage.getItem('arkora_system_config');
    if (rawCfg) {
      const parsed = JSON.parse(rawCfg) as {
        institucion?: {
          nombre?: string;
          logoSistema?: string | null;
          logoInformes?: string | null;
        };
      };
      if (parsed?.institucion?.nombre) {
        nombreInstitucion = parsed.institucion.nombre;
      }
      if (!logoSistema && parsed?.institucion?.logoSistema) {
        logoSistema = parsed.institucion.logoSistema;
      }
      if (!logoSistema && parsed?.institucion?.logoInformes) {
        logoSistema = parsed.institucion.logoInformes;
      }
    }
  } catch {
    // ignore
  }
  return { logoSistema, nombreInstitucion };
}

export const agenteArkoraFrontendService = {
  async getAllState(search?: string): Promise<AgenteArkoraStateResponse> {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await fetch(`${BASE_URL}${query}`, { cache: 'no-store' });
    return res.json();
  },

  async syncSystemBranding(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      const { logoSistema, nombreInstitucion } = readLocalSystemBranding();
      let iconBgraBase64 = sessionStorage.getItem('arkora_cached_icon_bgra64') || '';
      if (logoSistema) {
        iconBgraBase64 = await rasterizeLogoToBgra64Base64(logoSistema);
      }
      await fetch(`${BASE_URL}/branding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoSistema, nombreInstitucion, iconBgraBase64 }),
      });
    } catch {
      // ignore
    }
  },

  async createPerfil(input: CreateAgentePerfilInput) {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, entityType: 'perfil' }),
    });
    return res.json();
  },

  async updatePerfil(id: number, input: UpdateAgentePerfilInput) {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, entityType: 'perfil' }),
    });
    return res.json();
  },

  async deletePerfil(id: number) {
    const res = await fetch(`${BASE_URL}/${id}?type=perfil`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async createNodo(input: CreatePuntoDistribucionInput) {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, entityType: 'nodo' }),
    });
    return res.json();
  },

  async updateNodo(id: number, input: UpdatePuntoDistribucionInput) {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, entityType: 'nodo' }),
    });
    return res.json();
  },

  async deleteNodo(id: number) {
    const res = await fetch(`${BASE_URL}/${id}?type=nodo`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async createPaquete(input: CreatePaqueteDistribucionInput) {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, entityType: 'paquete' }),
    });
    return res.json();
  },

  async deletePaquete(id: number) {
    const res = await fetch(`${BASE_URL}/${id}?type=paquete`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async deleteAndUninstallTelemetria(id: number) {
    const res = await fetch(`${BASE_URL}/${id}?type=telemetria`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async triggerInstallPackage(paqueteId: number) {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'install-package', paqueteId }),
    });
    return res.json();
  },

  getDownloadUrl(
    type: 'installer-agent' | 'binary-agent' | 'config-agent' | 'installer-node' | 'binary-node',
    id: number
  ): string {
    return `${BASE_URL}/download?type=${type}&id=${id}`;
  },

  async triggerInstallerDownload(
    type: 'installer-agent' | 'binary-agent' | 'config-agent' | 'installer-node' | 'binary-node',
    id: number
  ): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      const { logoSistema, nombreInstitucion } = readLocalSystemBranding();
      let iconBgraBase64 = sessionStorage.getItem('arkora_cached_icon_bgra64') || '';
      if (logoSistema && !iconBgraBase64) {
        iconBgraBase64 = await rasterizeLogoToBgra64Base64(logoSistema);
      }

      const form = document.createElement('form');
      form.method = 'POST';
      form.action = `${BASE_URL}/download`;
      form.style.display = 'none';

      const fields: Record<string, string> = {
        type,
        id: String(id),
        logoSistema,
        nombreInstitucion,
        iconBgraBase64,
      };

      for (const [k, v] of Object.entries(fields)) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = k;
        input.value = v;
        form.appendChild(input);
      }

      document.body.appendChild(form);
      form.submit();
      setTimeout(() => {
        if (form.parentNode) form.parentNode.removeChild(form);
      }, 1500);
    } catch {
      window.location.href = `${BASE_URL}/download?type=${type}&id=${id}`;
    }
  },

  async executeTerminalCommand(params: TerminalExecRequest): Promise<{
    success: boolean;
    data?: TerminalExecResult;
    error?: { code?: string; message: string };
  }> {
    try {
      const res = await fetch(`${BASE_URL}/terminal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as {
        success: boolean;
        data?: TerminalExecResult;
        error?: { code?: string; message: string };
      };
      return data;
    } catch (e: unknown) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: (e as Error)?.message || 'Error al conectar con el servidor proxy de terminal',
        },
      };
    }
  },

  getRemoteScreenUrl(targetIp: string, pin: string, width = 1280, quality = 65): string {
    const ts = Date.now();
    return `/api/v1/agente-arkora/remote?target_ip=${encodeURIComponent(targetIp)}&pin=${encodeURIComponent(pin)}&w=${width}&q=${quality}&_t=${ts}`;
  },

  async fetchRemoteScreenBlob(
    targetIp: string,
    pin: string,
    width = 1280,
    quality = 65
  ): Promise<Blob> {
    const url = this.getRemoteScreenUrl(targetIp, pin, width, quality);
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('Error al obtener fotograma remoto');
    }
    return res.blob();
  },

  async getRemoteScreenInfo(
    targetIp: string,
    pin: string
  ): Promise<{ width?: number; height?: number }> {
    try {
      const res = await fetch(
        `${BASE_URL}/remote?target_ip=${encodeURIComponent(targetIp)}&action=info&pin=${encodeURIComponent(pin)}`,
        { cache: 'no-store' }
      );
      return (await res.json()) as { width?: number; height?: number };
    } catch {
      return {};
    }
  },

  async pingRemoteAgent(targetIp: string): Promise<{
    online: boolean;
    latency_ms: number | null;
    status: 'online' | 'offline';
  }> {
    try {
      const res = await fetch(
        `${BASE_URL}/remote?target_ip=${encodeURIComponent(targetIp)}&action=ping`,
        { cache: 'no-store' }
      );
      const json = (await res.json()) as {
        success: boolean;
        data?: { online: boolean; latency_ms: number | null; status: 'online' | 'offline' };
      };
      if (json.success && json.data) {
        return json.data;
      }
      return { online: false, latency_ms: null, status: 'offline' };
    } catch {
      return { online: false, latency_ms: null, status: 'offline' };
    }
  },

  async syncRemoteAgentNow(targetIp: string): Promise<{
    success: boolean;
    message?: string;
    error?: { message: string };
  }> {
    try {
      const res = await fetch(
        `${BASE_URL}/remote?target_ip=${encodeURIComponent(targetIp)}&action=sync`,
        { cache: 'no-store' }
      );
      return (await res.json()) as {
        success: boolean;
        message?: string;
        error?: { message: string };
      };
    } catch (e: unknown) {
      return {
        success: false,
        error: { message: (e as Error)?.message || 'Error al sincronizar el equipo' },
      };
    }
  },

  async sendRemoteInput(params: {
    targetIp: string;
    pin: string;
    event: Record<string, unknown>;
  }): Promise<{ success: boolean; error?: { message: string } }> {
    try {
      const res = await fetch(`${BASE_URL}/remote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_ip: params.targetIp,
          pin: params.pin,
          event: params.event,
        }),
      });
      const data = (await res.json()) as { success: boolean; error?: { message: string } };
      return data;
    } catch (e: unknown) {
      return { success: false, error: { message: (e as Error)?.message || 'Error de red' } };
    }
  },
};
