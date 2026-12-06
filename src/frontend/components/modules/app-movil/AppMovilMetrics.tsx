// src/frontend/components/modules/app-movil/AppMovilMetrics.tsx
// Métricas visuales reales para el módulo App Móvil (Reglas 11 y 16 AGENTS.md)

'use client';

import { useAppMovilMetrics } from '@/frontend/hooks/useAppMovil';
import { Smartphone, Download, ShieldCheck, KeyRound } from 'lucide-react';

const DONUT_COLORS = ['#0078d4', '#107c10', '#8764b8', '#d83b01', '#0099bc'];
const BAR_COLORS = ['#0078d4', '#8764b8', '#107c10', '#d83b01'];

export function AppMovilMetrics() {
  const { data: res, isLoading } = useAppMovilMetrics();
  const metrics = res?.success ? res.data : null;

  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="md:col-span-4 h-36 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] animate-pulse"
          />
        ))}
      </div>
    );
  }

  const totalInst = metrics.porVersionInstalada.reduce((acc, v) => acc + v.cantidad, 0);
  const maxDescargas = Math.max(
    1,
    ...metrics.descargasPorVersion.map((item) => item.descargas)
  );
  const maxRol = Math.max(1, ...metrics.sesionesPorRol.map((r) => r.cantidad));

  // Construcción de segmentos SVG Donut
  const radius = 34;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Bloque 1: KPI Scorecards en matriz 2x2 */}
      <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
              Versión Activa
            </span>
            <span className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              {metrics.versionActual ? `v${metrics.versionActual.version_nombre}` : 'Sin publicar'}
            </div>
            <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {metrics.totalVersiones} versiones registradas
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
              Equipos Android
            </span>
            <span className="w-7 h-7 rounded-[4px] bg-[#dff6dd] dark:bg-[#107c10]/20 text-[#107c10] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-[#107c10]">
              {metrics.dispositivosActivos}
            </div>
            <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {metrics.dispositivosRevocados} revocados
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
              Descargas APK
            </span>
            <span className="w-7 h-7 rounded-[4px] bg-[#f3effa] dark:bg-[#8764b8]/20 text-[#8764b8] flex items-center justify-center">
              <Download className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-[#8764b8]">{metrics.totalDescargas}</div>
            <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              Instaladores servidos
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
              Sesiones Activas
            </span>
            <span className="w-7 h-7 rounded-[4px] bg-[#fff4ce] dark:bg-[#d83b01]/20 text-[#d83b01] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-[#d83b01]">{metrics.sesionesVigentes}</div>
            <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              Tokens móviles vigentes
            </div>
          </div>
        </div>
      </div>

      {/* Bloque 2: Donut de Versiones Instaladas en Dispositivos */}
      <div className="lg:col-span-4 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
        <div className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
          Versiones Instaladas en Campo
        </div>

        <div className="flex items-center gap-4 my-auto py-1">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 88 88" className="w-24 h-24 -rotate-90">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-[#f3f2f1] dark:text-[#292827]"
              />
              {totalInst > 0 &&
                metrics.porVersionInstalada.reduce<{
                  offset: number;
                  nodes: React.ReactNode[];
                }>(
                  (acc, item, idx) => {
                    const segLen = (item.cantidad / totalInst) * circumference;
                    const node = (
                      <circle
                        key={item.version}
                        cx="44"
                        cy="44"
                        r={radius}
                        fill="none"
                        stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        strokeWidth="12"
                        strokeDasharray={`${segLen} ${circumference - segLen}`}
                        strokeDashoffset={-acc.offset}
                      />
                    );
                    acc.offset += segLen;
                    acc.nodes.push(node);
                    return acc;
                  },
                  { offset: 0, nodes: [] }
                ).nodes}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {totalInst}
              </span>
              <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Equipos</span>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 min-w-0">
            {metrics.porVersionInstalada.length === 0 ? (
              <span className="text-xs text-[#605e5c] dark:text-[#a19f9d]">
                Sin dispositivos conectados
              </span>
            ) : (
              metrics.porVersionInstalada.slice(0, 4).map((item, idx) => (
                <div key={item.version} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                      {item.version}
                    </span>
                  </div>
                  <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {item.cantidad}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bloque 3: Barras comparativas de Descargas por Versión y Uso por Rol */}
      <div className="lg:col-span-4 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase text-[#605e5c] dark:text-[#a19f9d]">
            Descargas por Versión & Roles
          </span>
        </div>

        <div className="space-y-2">
          {metrics.descargasPorVersion.length === 0 ? (
            <div className="text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin versiones publicadas aún
            </div>
          ) : (
            metrics.descargasPorVersion.slice(0, 3).map((v, idx) => (
              <div key={v.version} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {v.version}{' '}
                    <span className="text-[11px] font-normal text-[#605e5c] dark:text-[#a19f9d]">
                      ({v.tamanoMb} MB)
                    </span>
                  </span>
                  <span className="font-bold text-[#0078d4]">{v.descargas} desc.</span>
                </div>
                <div className="h-2 rounded-full bg-[#f3f2f1] dark:bg-[#292827] overflow-hidden">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.max(6, Math.round((v.descargas / maxDescargas) * 100))}%`,
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {metrics.sesionesPorRol.length > 0 && (
          <div className="pt-1 border-t border-[#edebe9] dark:border-[#2f3130] space-y-1.5">
            {metrics.sesionesPorRol.slice(0, 2).map((r, idx) => (
              <div key={r.rol} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#605e5c] dark:text-[#a19f9d]">{r.rol}</span>
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {r.cantidad} disp.
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#f3f2f1] dark:bg-[#292827] overflow-hidden">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${Math.max(8, Math.round((r.cantidad / maxRol) * 100))}%`,
                      backgroundColor: idx === 0 ? '#107c10' : '#8764b8',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
