// src/frontend/components/modules/app-movil/AppMovilPage.tsx
// Vista contenedora del módulo App Móvil: Descarga directa del APK integrado, QR, Configuración y Dispositivos

'use client';

import { useState, useSyncExternalStore } from 'react';
import { Badge, Breadcrumbs, Button } from '@/frontend/components/ui';
import { useAppMovilEstado } from '@/frontend/hooks/useAppMovil';
import { appMovilFrontendService } from '@/frontend/services/app-movil.service';
import { AppMovilMetrics } from './AppMovilMetrics';
import { AppMovilFilters } from './AppMovilFilters';
import { AppMovilTable } from './AppMovilTable';
import { AppMovilEditModal } from './AppMovilEditModal';
import { AppMovilDescargaModal } from './AppMovilDescargaModal';
import {
  BarChart3,
  CheckCircle2,
  Download,
  EyeOff,
  QrCode,
  Settings,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const METRICS_STORAGE_KEY = 'arkora_metrics_visible_app-movil';
const METRICS_EVENT = 'arkora_app_movil_metrics_toggle';

function subscribeMetricsPref(callback: () => void) {
  window.addEventListener(METRICS_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(METRICS_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getMetricsSnapshot(): boolean {
  return localStorage.getItem(METRICS_STORAGE_KEY) === 'true';
}

function getMetricsServerSnapshot(): boolean {
  return false;
}

export function AppMovilPage() {
  const showMetrics = useSyncExternalStore(
    subscribeMetricsPref,
    getMetricsSnapshot,
    getMetricsServerSnapshot
  );

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);

  const { data: estadoRes } = useAppMovilEstado();
  const apkStatus = estadoRes?.success ? estadoRes.data.apk : null;
  const mobileConfig = estadoRes?.success ? estadoRes.data.config : null;

  const handleToggleMetrics = () => {
    const next = !showMetrics;
    localStorage.setItem(METRICS_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(METRICS_EVENT));
  };

  const handleDirectDownload = () => {
    window.location.href = appMovilFrontendService.getDirectApkDownloadUrl();
  };

  const activeModuleNames = mobileConfig
    ? [
        mobileConfig.modulos.equipos ? 'Equipos' : null,
        mobileConfig.modulos.funcionarios ? 'Funcionarios' : null,
        mobileConfig.modulos.ordenes ? 'Órdenes de Servicio' : null,
        mobileConfig.modulos.informes ? 'Informes Técnicos' : null,
        mobileConfig.modulos.escanerQr ? 'Escáner QR' : null,
        mobileConfig.modulos.administracion ? 'Administración' : null,
      ].filter((x): x is string => Boolean(x))
    : ['Equipos', 'Funcionarios', 'Órdenes de Servicio', 'Informes Técnicos', 'Administración'];

  return (
    <div className="space-y-3">
      {/* Cabecera unificada: Breadcrumbs + Métricas + Configurar + QR + Descargar APK */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Administración TI' },
            { label: 'App Móvil Android' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleMetrics}
            leftIcon={
              showMetrics ? (
                <EyeOff className="w-4 h-4 text-[#605e5c]" />
              ) : (
                <BarChart3 className="w-4 h-4 text-[#107c10]" />
              )
            }
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsConfigOpen(true)}
            leftIcon={<Settings className="w-4 h-4 text-[#8764b8]" />}
          >
            Configurar App
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!apkStatus?.disponible}
            onClick={() => setIsQrOpen(true)}
            leftIcon={<QrCode className="w-4 h-4 text-[#0078d4]" />}
          >
            Instalar por QR
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!apkStatus?.disponible}
            onClick={handleDirectDownload}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Descargar APK
          </Button>
        </div>
      </div>

      {showMetrics && <AppMovilMetrics />}

      {/* Tarjeta del Instalador Android Integrado (lista para descargar en 1 clic) */}
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-5 flex items-start gap-3">
          <div className="w-11 h-11 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/50 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                Arkora Móvil Android (React Native + Expo)
              </span>
              {apkStatus?.disponible ? (
                <Badge variant="success">v{apkStatus.version_nombre} Lista</Badge>
              ) : (
                <Badge variant="warning">Compilando APK...</Badge>
              )}
            </div>
            <div className="text-xs text-[#605e5c] dark:text-[#a19f9d] flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span>
                Paquete: <strong>bo.diaconia.arkora</strong>
              </span>
              {apkStatus && apkStatus.tamano_bytes > 0 && (
                <span>
                  Tamaño: <strong>{(apkStatus.tamano_bytes / (1024 * 1024)).toFixed(2)} MB</strong>
                </span>
              )}
              {apkStatus?.serverLanUrl && (
                <span>
                  Servidor LAN: <strong className="text-[#0078d4]">{apkStatus.serverLanUrl}</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-wrap items-center gap-1.5">
          {activeModuleNames.map((modName) => (
            <span
              key={modName}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#141515] border border-[#edebe9] dark:border-[#2f3130] text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
            >
              <CheckCircle2 className="w-3 h-3 text-[#107c10]" />
              {modName}
            </span>
          ))}
        </div>

        <div className="lg:col-span-2 flex items-center justify-end gap-2 text-xs">
          <div className="flex items-center gap-1 text-[#107c10] font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{apkStatus?.descargas ?? 0} descargas</span>
          </div>
        </div>
      </div>

      <AppMovilFilters
        search={search}
        onSearchChange={setSearch}
        estadoFilter={estadoFilter}
        onEstadoChange={setEstadoFilter}
        onReset={() => {
          setSearch('');
          setEstadoFilter('');
        }}
      />

      <AppMovilTable search={search} estadoFilter={estadoFilter} />

      <AppMovilEditModal
        isOpen={isConfigOpen}
        initialConfig={mobileConfig}
        defaultServerLanUrl={apkStatus?.serverLanUrl ?? 'http://localhost:3000'}
        onClose={() => setIsConfigOpen(false)}
      />

      <AppMovilDescargaModal
        isOpen={isQrOpen}
        apkStatus={apkStatus}
        onClose={() => setIsQrOpen(false)}
      />
    </div>
  );
}
