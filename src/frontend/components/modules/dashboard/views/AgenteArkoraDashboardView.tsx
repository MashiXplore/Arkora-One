// src/frontend/components/modules/dashboard/views/AgenteArkoraDashboardView.tsx
// Vista Especializada de Métricas del Módulo Agente Arkora (Telemetría, Nodos y Despliegue)
// Skill: react-modernization, enterprise-ui-design

'use client';

import React from 'react';
import {
  Cpu,
  ShieldCheck,
  AlertTriangle,
  Server,
  Package,
  Activity,
  Monitor,
  HardDrive,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface AgenteArkoraDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

function MiniRingGauge({
  percent,
  color,
  label,
  sublabel,
}: {
  percent: number;
  color: string;
  label: string;
  sublabel: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center justify-center gap-1.5">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 84 84">
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="currentColor"
            className="text-[#f3f2f1] dark:text-[#292827]"
            strokeWidth="8"
          />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute text-lg font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
          {clamped}%
        </span>
      </div>
      <div className="text-center">
        <div className="text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">{label}</div>
        <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">{sublabel}</div>
      </div>
    </div>
  );
}

export function AgenteArkoraDashboardView({ metrics }: AgenteArkoraDashboardViewProps) {
  const ag = metrics.moduloAgenteArkora;
  const maxRamCount = Math.max(1, ...ag.porRangoRam.map((r) => r.cantidad));
  const maxPkgCount = Math.max(1, ...ag.topPaquetes.map((p) => p.instalaciones));

  return (
    <div className="space-y-3">
      {/* KPI SCORECARDS ESPECIALIZADOS DE AGENTE ARKORA */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Monitoreados</span>
            <Cpu className="w-4 h-4 text-[#0078d4]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {ag.equiposMonitoreados}
          </div>
          <div className="text-[10px] text-[#0078d4] font-medium mt-1">
            {ag.coberturaAgentePercent}% del parque TI
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Cumplimiento</span>
            <ShieldCheck className="w-4 h-4 text-[#107c10]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#107c10] dark:text-emerald-400">
            {ag.cumplimientoPercent}%
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Políticas de software OK</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Con Alertas</span>
            <AlertTriangle className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#ba1a1a] dark:text-rose-400">
            {ag.equiposConAlertas}
          </div>
          <div className="text-[10px] text-[#ba1a1a]/80 font-medium mt-1">Requieren revisión</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Nodos Online</span>
            <Server className="w-4 h-4 text-[#8764b8]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {ag.nodosOnline}/{ag.nodosTotal}
          </div>
          <div className="text-[10px] text-[#8764b8] font-medium mt-1">
            {ag.perfilesActivos} perfiles activos
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Instalaciones</span>
            <Package className="w-4 h-4 text-[#d83b01]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#d83b01] dark:text-amber-400">
            {ag.totalInstalacionesPaquetes}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {ag.paquetesActivos} paquetes catálogo
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Huella Agente</span>
            <Activity className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {ag.ramPromedioAgenteMb} MB
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">RAM media por equipo</div>
        </div>
      </div>

      {/* FILA 1: ANILLOS DE COBERTURA/CUMPLIMIENTO + DISTRIBUCIÓN SO + COLUMNAS RAM */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Doble Anillo KPI */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <ShieldCheck className="w-4 h-4 text-[#0078d4]" />
              <span>Cobertura y Cumplimiento</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Telemetría viva</span>
          </div>
          <div className="grid grid-cols-2 gap-3 py-2">
            <MiniRingGauge
              percent={ag.coberturaAgentePercent}
              color="#0078d4"
              label="Cobertura Agente"
              sublabel={`${ag.equiposMonitoreados} activos`}
            />
            <MiniRingGauge
              percent={ag.cumplimientoPercent}
              color="#107c10"
              label="Cumplimiento"
              sublabel={`${ag.equiposConAlertas} con alertas`}
            />
          </div>
        </div>

        {/* Sistemas Operativos (Composición Segmentada + Barras) */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Monitor className="w-4 h-4 text-[#8764b8]" />
              <span>Sistemas Operativos Detectados</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Inventario real</span>
          </div>

          {ag.porSistemaOperativo.length > 0 ? (
            <div className="space-y-2.5">
              {/* Barra apilada proporcional */}
              <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#f3f2f1] dark:bg-[#292827]">
                {ag.porSistemaOperativo.map((so) => (
                  <div
                    key={so.sistema}
                    style={{ width: `${Math.max(4, so.porcentaje)}%`, backgroundColor: so.color }}
                    className="h-full"
                    title={`${so.sistema}: ${so.cantidad} (${so.porcentaje}%)`}
                  />
                ))}
              </div>

              <div className="space-y-1.5">
                {ag.porSistemaOperativo.map((so) => (
                  <div key={so.sistema} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: so.color }} />
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">
                        {so.sistema}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-[#605e5c] dark:text-[#a19f9d] shrink-0">
                      {so.cantidad} ({so.porcentaje}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin telemetría de sistemas operativos registrada
            </div>
          )}
        </div>

        {/* Distribución de Memoria RAM (Columnas Verticales) */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <HardDrive className="w-4 h-4 text-[#d83b01]" />
              <span>Capacidad RAM del Parque</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Por rango GB</span>
          </div>

          <div className="grid grid-cols-4 gap-3 items-end h-36 pt-3">
            {ag.porRangoRam.map((item) => {
              const heightPct = item.cantidad > 0 ? Math.max(14, Math.round((item.cantidad / maxRamCount) * 100)) : 6;
              return (
                <div key={item.rango} className="flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-xs font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {item.cantidad}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%`, backgroundColor: item.color }}
                      className="w-9 rounded-t-[4px] transition-all duration-300"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                    {item.rango}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* FILA 2: ESTADO DE NODOS DE DISTRIBUCIÓN Y TOP PAQUETES DESPLEGADOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Nodos de Distribución */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Server className="w-4 h-4 text-[#0078d4]" />
              <span>Puntos de Distribución</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Estado y carga</span>
          </div>

          {ag.nodosEstado.length > 0 ? (
            <div className="space-y-1.5">
              {ag.nodosEstado.map((nodo) => (
                <div
                  key={nodo.codigo}
                  className="flex items-center justify-between p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        nodo.online ? 'bg-[#107c10]' : 'bg-[#ba1a1a]'
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] block truncate">
                        {nodo.nombre}
                      </span>
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] font-mono">
                        {nodo.codigo} · {nodo.tipo}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff] block">
                      {nodo.equipos} eq.
                    </span>
                    <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                      {nodo.ramMb} MB RAM
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin nodos de distribución configurados
            </div>
          )}
        </div>

        {/* Top Paquetes Desplegados */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Package className="w-4 h-4 text-[#8764b8]" />
              <span>Paquetes Más Desplegados</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Catálogo corporativo</span>
          </div>

          {ag.topPaquetes.length > 0 ? (
            <div className="space-y-2.5">
              {ag.topPaquetes.map((pkg, idx) => {
                const pct = Math.max(6, Math.round((pkg.instalaciones / maxPkgCount) * 100));
                const colors = ['#0078d4', '#8764b8', '#107c10', '#d83b01', '#06b6d4', '#ec4899'];
                return (
                  <div key={`${pkg.nombre}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate pr-2">
                        {pkg.nombre}{' '}
                        <span className="text-[10px] font-mono text-[#605e5c] dark:text-[#a19f9d]">
                          v{pkg.version}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] shrink-0">
                        {pkg.instalaciones} inst.
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: colors[idx % colors.length] }}
                        className="h-full rounded-full transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin paquetes registrados en catálogo
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
