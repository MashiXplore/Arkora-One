// src/frontend/components/modules/dashboard/views/IncidenciasDashboardView.tsx
// Vista Especializada de Métricas de Incidencias Críticas y Fallas de Hardware
// Skill: react-modernization

'use client';

import React from 'react';
import { AlertTriangle, Flame, Clock, RefreshCcw, ShieldAlert, PieChart as PieIcon, BarChart2 } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { HeatmapIncidenciasChart } from '../charts/HeatmapIncidenciasChart';
import { ScatterAntiguedadChart } from '../charts/ScatterAntiguedadChart';

interface IncidenciasDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function IncidenciasDashboardView({ metrics }: IncidenciasDashboardViewProps) {
  const { heatmapIncidencias, scatterAntiguedadFallas, moduloIncidencias } = metrics;
  const {
    totalIncidencias,
    abiertas,
    enAnalisis,
    escaladasOrden,
    resueltas,
    criticasUrgentes,
    reincidentesCount,
    tiempoPrimeraAtencionMinutos,
    porSeveridad,
    porCategoria,
    topEquiposFallas,
  } = moduloIncidencias;

  const maxCat = Math.max(1, ...porCategoria.map((c) => c.cantidad));

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE INCIDENCIAS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Total Incidencias</span>
            <AlertTriangle className="w-4 h-4 text-[#d83b01]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {totalIncidencias}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {abiertas} abiertas · {enAnalisis} análisis
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Críticas / Altas</span>
            <Flame className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#ba1a1a] dark:text-rose-400">{criticasUrgentes}</div>
          <div className="text-[10px] text-[#ba1a1a]/80 font-medium mt-1">Afectación operativa</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">1ra Atención</span>
            <Clock className="w-4 h-4 text-[#0078d4]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#0078d4] dark:text-[#a3c9ff]">
            {tiempoPrimeraAtencionMinutos} min
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Tiempo de triaje inicial</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Escaladas a Orden</span>
            <BarChart2 className="w-4 h-4 text-[#8764b8]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#8764b8] dark:text-purple-400">{escaladasOrden}</div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Derivadas a taller TI</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Resueltas</span>
            <ShieldAlert className="w-4 h-4 text-[#107c10]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#107c10] dark:text-emerald-400">{resueltas}</div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Cerradas en periodo</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Reincidentes</span>
            <RefreshCcw className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">{reincidentesCount}</div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Equipos con &ge; 2 fallas</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: HEATMAP DE HORAS PICO Y DISPERSIÓN DE FALLAS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <HeatmapIncidenciasChart data={heatmapIncidencias} />
        <ScatterAntiguedadChart data={scatterAntiguedadFallas} />
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: SEVERIDAD, CATEGORÍAS Y TOP EQUIPOS REINCIDENTES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Distribución por Severidad Real */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <PieIcon className="w-4 h-4 text-[#ba1a1a]" />
              <span>Clasificación por Severidad</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Incidencias reales</span>
          </div>

          <div className="space-y-2 py-1">
            {porSeveridad.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-xs border-b border-[#edebe9] dark:border-[#2f3130] pb-1.5 last:border-b-0">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{p.severidad}</span>
                </span>
                <span className="font-mono font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                  {p.cantidad}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Distribución por Categoría de Falla */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <BarChart2 className="w-4 h-4 text-[#0078d4]" />
              <span>Incidencias por Categoría</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Origen de falla</span>
          </div>

          <div className="space-y-2 py-1">
            {porCategoria.map((cat) => {
              const pct = cat.cantidad > 0 ? Math.max(8, Math.round((cat.cantidad / maxCat) * 100)) : 0;
              return (
                <div key={cat.categoria} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{cat.categoria}</span>
                    <span className="font-mono text-[11px] font-bold text-[#605e5c] dark:text-[#a19f9d]">
                      {cat.cantidad}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Equipos con Más Fallas */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <RefreshCcw className="w-4 h-4 text-[#8764b8]" />
              <span>Mayor Reincidencia (Top 5)</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Candidatos recambio</span>
          </div>

          <div className="space-y-1.5 py-1">
            {topEquiposFallas.map((eq, i) => (
              <div key={i} className="flex items-center justify-between text-xs p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726]">
                <div className="flex flex-col min-w-0">
                  <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff] truncate">{eq.etiqueta}</span>
                  <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] truncate">{eq.tipo} ({eq.estado})</span>
                </div>
                <span className="text-[#ba1a1a] dark:text-rose-400 font-extrabold text-xs shrink-0 ml-2">
                  {eq.fallas} reg.
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
