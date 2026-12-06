// src/agente-arkora/frontend/components/AgenteArkoraMetrics.tsx
// Métricas visuales limpias (Sin textos extensos ni subtítulos redundantes)
// Skill: enterprise-ui-design

'use client';

import {
  Cpu,
  Server,
  ShieldCheck,
  HardDrive,
  Network,
  Package,
  Zap,
} from 'lucide-react';
import type { AgenteArkoraMetricsData } from '../../types/agente-arkora.types';

interface AgenteArkoraMetricsProps {
  metrics: AgenteArkoraMetricsData;
  isLoading?: boolean;
}

export function AgenteArkoraMetrics({ metrics, isLoading }: AgenteArkoraMetricsProps) {
  const totalEq = metrics.totalEquiposAuditados || 1;
  const okPct = metrics.totalEquiposAuditados > 0
    ? Math.round((metrics.cumplimientoOptimo / totalEq) * 100)
    : 100;
  const alertPct = Math.max(0, 100 - okPct);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOk = (okPct / 100) * circumference;
  const strokeAlert = (alertPct / 100) * circumference;

  const maxNodoEquipos =
    metrics.porNodo.length > 0
      ? Math.max(...metrics.porNodo.map((n) => n.equipos), 1)
      : 1;

  const totalDiscos =
    metrics.estadoDiscos.optimo +
    metrics.estadoDiscos.advertencia +
    metrics.estadoDiscos.critico || 1;

  return (
    <div className="space-y-3">
      {/* 1. Tarjetas KPI Nivel 1 (6px radius, 1px #edebe9 border) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between hover:border-[#c0c7d4] transition-colors">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
              Equipos Recolectados
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {isLoading ? '...' : metrics.totalEquiposAuditados}
              </span>
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/50 text-[#107c10] dark:text-emerald-400">
                {okPct}% OK
              </span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between hover:border-[#c0c7d4] transition-colors">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
              Distribuidores
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {isLoading ? '...' : metrics.totalNodos}
              </span>
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/50 text-[#8764b8] dark:text-purple-300">
                {metrics.nodosOnline} Online
              </span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/60 text-[#8764b8] dark:text-purple-300 border border-[#d8baff] dark:border-purple-800 flex items-center justify-center shrink-0">
            <Network className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between hover:border-[#c0c7d4] transition-colors">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
              Agentes
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {isLoading ? '...' : metrics.totalPerfiles}
              </span>
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff]">
                {metrics.perfilesActivos} activos
              </span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between hover:border-[#c0c7d4] transition-colors">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
              RAM Agente Go
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {metrics.ramPromedioAgenteMB} MB
              </span>
              <span className="text-xs font-semibold text-[#107c10] dark:text-emerald-400">
                / 12 MB
              </span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/60 text-[#d83b01] dark:text-amber-400 border border-[#f2d57e] dark:border-amber-800 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 2. Gráficos Nivel 1 con barras de 8px (pill caps) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Gráfico 1: Equipos por Punto de Distribución */}
        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <Server className="w-3.5 h-3.5 text-[#8764b8]" />
            <span className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] uppercase tracking-wider">
              Equipos por Distribuidor
            </span>
          </div>

          <div className="space-y-2.5 my-auto">
            {metrics.porNodo.map((n) => {
              const widthPct = Math.max(10, Math.round((n.equipos / maxNodoEquipos) * 100));
              const barColor =
                n.tipo === 'principal'
                  ? 'bg-[#0078d4]'
                  : n.tipo === 'pruebas'
                    ? 'bg-[#d83b01]'
                    : 'bg-[#8764b8]';

              return (
                <div key={n.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          n.online ? 'bg-[#107c10]' : 'bg-[#8a8886]'
                        }`}
                      />
                      <span className="font-semibold text-[#404752] dark:text-[#c0c7d4] truncate">
                        {n.nombre}
                      </span>
                    </div>
                    <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] shrink-0">
                      {n.equipos}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráfico 2: Donut Cumplimiento */}
        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-1">
            <Package className="w-3.5 h-3.5 text-[#107c10]" />
            <span className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] uppercase tracking-wider">
              Cumplimiento Software
            </span>
          </div>

          <div className="flex items-center justify-around gap-3 my-auto">
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-[#f3f2f1] dark:text-[#292827]"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#107c10"
                  strokeWidth="12"
                  strokeDasharray={`${strokeOk} ${circumference}`}
                  strokeLinecap="round"
                />
                {strokeAlert > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke="#d83b01"
                    strokeWidth="12"
                    strokeDasharray={`${strokeAlert} ${circumference}`}
                    strokeDashoffset={-strokeOk}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <span className="absolute text-lg font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {okPct}%
              </span>
            </div>

            <div className="space-y-1.5 flex-1 text-xs">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/30 border border-[#a8e0a4] dark:border-emerald-800">
                <span className="font-semibold text-[#107c10] dark:text-emerald-300">OK</span>
                <span className="font-bold text-[#107c10] dark:text-emerald-300">
                  {metrics.cumplimientoOptimo}
                </span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/30 border border-[#f2d57e] dark:border-amber-800">
                <span className="font-semibold text-[#d83b01] dark:text-amber-300">Alertas</span>
                <span className="font-bold text-[#d83b01] dark:text-amber-300">
                  {metrics.conAlertas}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Gráfico 3: Discos y Memoria */}
        <div className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <HardDrive className="w-3.5 h-3.5 text-[#0078d4]" />
            <span className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] uppercase tracking-wider">
              Discos y Memoria Go
            </span>
          </div>

          <div className="space-y-3 my-auto">
            <div>
              <div className="flex justify-between text-[11px] font-semibold mb-1.5">
                <span className="text-[#107c10] dark:text-emerald-400">
                  Óptimos: {metrics.estadoDiscos.optimo}
                </span>
                <span className="text-[#d83b01] dark:text-amber-400">
                  Alerta: {metrics.estadoDiscos.advertencia}
                </span>
                <span className="text-[#ba1a1a] dark:text-rose-400">
                  Críticos: {metrics.estadoDiscos.critico}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#f3f2f1] dark:bg-[#292827] overflow-hidden flex">
                <div
                  className="bg-[#107c10] h-full"
                  style={{
                    width: `${Math.round((metrics.estadoDiscos.optimo / totalDiscos) * 100)}%`,
                  }}
                />
                <div
                  className="bg-[#d83b01] h-full"
                  style={{
                    width: `${Math.round((metrics.estadoDiscos.advertencia / totalDiscos) * 100)}%`,
                  }}
                />
                <div
                  className="bg-[#ba1a1a] h-full"
                  style={{
                    width: `${Math.round((metrics.estadoDiscos.critico / totalDiscos) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-[#404752] dark:text-[#c0c7d4]">RAM Go</span>
                <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff]">
                  {metrics.ramPromedioAgenteMB} / 12 MB
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#f3f2f1] dark:bg-[#292827] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0078d4]"
                  style={{
                    width: `${Math.max(4, Math.min(100, (metrics.ramPromedioAgenteMB / 12) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
