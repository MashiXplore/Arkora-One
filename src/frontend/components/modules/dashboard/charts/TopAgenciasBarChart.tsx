// src/frontend/components/modules/dashboard/charts/TopAgenciasBarChart.tsx
// Gráfico de Barras Horizontales para Nombres Largos (Top Agencias Críticas)
// Skill: react-modernization

'use client';

import React from 'react';
import { Building2, AlertTriangle } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface TopAgenciasBarChartProps {
  data: DashboardMetrics['topAgenciasCriticas'];
}

export function TopAgenciasBarChart({ data }: TopAgenciasBarChartProps) {
  const maxIncidencias = Math.max(...data.map((d) => d.totalIncidencias), 1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Building2 className="w-4 h-4 text-amber-500" />
          <span>Top Agencias Críticas (Barras Horizontales)</span>
        </div>
        <span className="text-[10px] text-slate-400 font-medium">Mayor demanda de soporte</span>
      </div>

      {/* Lista de Barras Horizontales */}
      <div className="space-y-2 py-1">
        {data.slice(0, 5).map((agencia) => {
          const widthPct = Math.round((agencia.totalIncidencias / maxIncidencias) * 100);
          const isHighRate = agencia.tasaFallaPercent > 40;

          return (
            <div key={agencia.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 truncate max-w-[200px]">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate text-[11px]">
                    {agencia.nombre}
                  </span>
                  <span className="text-[9px] text-slate-400 shrink-0">
                    ({agencia.sucursal})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] shrink-0 font-medium">
                  <span className="text-slate-700 dark:text-slate-300 font-bold">
                    {agencia.totalIncidencias} fallas
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                      isHighRate
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {agencia.tasaFallaPercent}% tasa
                  </span>
                </div>
              </div>

              {/* Barra de progreso horizontal */}
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${widthPct}%` }}
                  className={`h-full rounded-full transition-all duration-700 ${
                    isHighRate
                      ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                      : 'bg-gradient-to-r from-amber-500 to-yellow-400'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
