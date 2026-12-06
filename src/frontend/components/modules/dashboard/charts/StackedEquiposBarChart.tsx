// src/frontend/components/modules/dashboard/charts/StackedEquiposBarChart.tsx
// Gráfico de Barras Apiladas por Tipo de Equipo y Estado Operativo
// Skill: react-modernization

'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface StackedEquiposBarChartProps {
  data: DashboardMetrics['equiposPorTipoEstado'];
}

export function StackedEquiposBarChart({ data }: StackedEquiposBarChartProps) {
  const maxTotal = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Layers className="w-4 h-4 text-blue-500" />
          <span>Equipos por Tipo y Estado (Barras Apiladas)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-emerald-500 font-semibold">
            <span className="w-2 h-2 rounded-[2px] bg-emerald-500" /> Operativo
          </span>
          <span className="flex items-center gap-1 text-amber-500 font-semibold">
            <span className="w-2 h-2 rounded-[2px] bg-amber-500" /> Taller
          </span>
          <span className="flex items-center gap-1 text-rose-500 font-semibold">
            <span className="w-2 h-2 rounded-[2px] bg-rose-500" /> Baja
          </span>
        </div>
      </div>

      {/* Lista de Barras Apiladas */}
      <div className="space-y-2 py-1">
        {data.slice(0, 5).map((item, idx) => {
          const widthTotal = Math.round((item.total / maxTotal) * 100);
          const pctOp = item.total > 0 ? (item.operativo / item.total) * 100 : 0;
          const pctMant = item.total > 0 ? (item.mantenimiento / item.total) * 100 : 0;
          const pctBaja = item.total > 0 ? (item.baja / item.total) * 100 : 0;

          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                  {item.tipo}
                </span>
                <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                  {item.total} total ({item.operativo} op. / {item.mantenimiento} mant.)
                </span>
              </div>

              {/* Barra apilada con ancho relativo al máximo */}
              <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden flex">
                <div
                  style={{ width: `${widthTotal}%` }}
                  className="h-full flex rounded-md overflow-hidden"
                >
                  <div
                    style={{ width: `${pctOp}%` }}
                    className="h-full bg-emerald-500 hover:opacity-90 transition-all"
                    title={`Operativos: ${item.operativo}`}
                  />
                  <div
                    style={{ width: `${pctMant}%` }}
                    className="h-full bg-amber-500 hover:opacity-90 transition-all"
                    title={`En Mantenimiento: ${item.mantenimiento}`}
                  />
                  <div
                    style={{ width: `${pctBaja}%` }}
                    className="h-full bg-rose-500 hover:opacity-90 transition-all"
                    title={`De Baja: ${item.baja}`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
