// src/frontend/components/modules/dashboard/charts/WaffleChart.tsx
// Gráfico Waffle (Matriz de Cuadrícula 10x10) de Asignación vs Stock en Bodega
// Skill: react-modernization

'use client';

import React from 'react';
import { Grid, Check, Box } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface WaffleChartProps {
  data: DashboardMetrics['asignacionStock'];
}

export function WaffleChart({ data }: WaffleChartProps) {
  const { totalEquipos, asignados, disponibles, asignadosPercent, disponiblesPercent, funcionariosTotal } = data;

  // Generar 100 bloques (1 bloque = 1%)
  const blocks = Array.from({ length: 100 }, (_, i) => {
    return i < asignadosPercent ? 'assigned' : 'available';
  });

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Grid className="w-4 h-4 text-blue-500" />
          <span>Tasa de Asignación (Waffle 10x10)</span>
        </div>
        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full">
          {asignadosPercent}% Asignados
        </span>
      </div>

      <div className="flex items-center gap-4 py-1">
        {/* Cuadrícula 10x10 */}
        <div className="grid grid-cols-10 gap-1 p-1 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-100 dark:border-slate-800/80 shrink-0">
          {blocks.map((type, idx) => (
            <div
              key={idx}
              title={`Punto ${idx + 1}%: ${type === 'assigned' ? 'Equipo Asignado' : 'Disponible en Almacén'}`}
              className={`w-2 h-2 rounded-[2px] transition-all hover:scale-125 ${
                type === 'assigned'
                  ? 'bg-blue-500 shadow-sm shadow-blue-500/20'
                  : 'bg-emerald-400 dark:bg-emerald-500/60'
              }`}
            />
          ))}
        </div>

        {/* Resumen lateral */}
        <div className="flex flex-col justify-center space-y-2 text-xs w-full">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-500" />
              <span>En Custodia Activa</span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white">
              {asignados} ({asignadosPercent}%)
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-400" />
              <span>Stock en Bodega TI</span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white">
              {disponibles} ({disponiblesPercent}%)
            </span>
          </div>

          <div className="text-[10px] text-slate-400 flex items-center justify-between pt-0.5">
            <span>Plantilla de Funcionarios:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {funcionariosTotal} personas
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
