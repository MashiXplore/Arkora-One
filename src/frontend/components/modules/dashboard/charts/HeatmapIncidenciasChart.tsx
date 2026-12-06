// src/frontend/components/modules/dashboard/charts/HeatmapIncidenciasChart.tsx
// Mapa de Calor (Heatmap) de Días de la Semana vs Horas Pico de Incidencias
// Skill: react-modernization

'use client';

import React from 'react';
import { Flame, Clock } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface HeatmapIncidenciasChartProps {
  data: DashboardMetrics['heatmapIncidencias'];
}

export function HeatmapIncidenciasChart({ data }: HeatmapIncidenciasChartProps) {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
  const horas = ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00'];

  // Función para obtener color según intensidad de calor (0 a 1)
  const getHeatColor = (intensidad: number) => {
    if (intensidad === 0) return 'bg-slate-100 dark:bg-slate-800/60 text-transparent';
    if (intensidad < 0.25) return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300';
    if (intensidad < 0.5) return 'bg-blue-300 dark:bg-blue-800/80 text-blue-900 dark:text-white font-bold';
    if (intensidad < 0.75) return 'bg-amber-400 dark:bg-amber-600 text-slate-900 font-extrabold shadow-sm';
    return 'bg-rose-500 text-white font-black shadow-sm animate-pulse';
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Flame className="w-4 h-4 text-rose-500" />
          <span>Matriz de Carga (Heatmap de Incidencias)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[9px] text-slate-400">
          <span>Bajo</span>
          <span className="w-2 h-2 rounded-[2px] bg-blue-100 dark:bg-blue-950" />
          <span className="w-2 h-2 rounded-[2px] bg-blue-300 dark:bg-blue-800" />
          <span className="w-2 h-2 rounded-[2px] bg-amber-400 dark:bg-amber-600" />
          <span className="w-2 h-2 rounded-[2px] bg-rose-500" />
          <span>Pico Crítico</span>
        </div>
      </div>

      {/* Cuadrícula del Mapa de Calor */}
      <div className="overflow-x-auto py-1">
        <div className="min-w-[280px]">
          {/* Fila de horas (Cabecera) */}
          <div className="grid grid-cols-7 gap-1 text-[10px] text-center font-semibold text-slate-400 mb-1">
            <span className="text-left pl-1">Día</span>
            {horas.map((h, i) => (
              <span key={i}>{h}</span>
            ))}
          </div>

          {/* Filas por día */}
          <div className="space-y-1">
            {dias.map((dia, dIdx) => (
              <div key={dIdx} className="grid grid-cols-7 gap-1 items-center">
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 pl-1">
                  {dia}
                </span>

                {horas.map((hora, hIdx) => {
                  const cell = data.find((c) => c.dia === dia && c.hora === hora);
                  const count = cell ? cell.cantidad : 0;
                  const int = cell ? cell.intensidad : 0;

                  return (
                    <div
                      key={hIdx}
                      title={`${dia} ${hora} — ${count} incidencias registradas`}
                      className={`h-6 rounded-[4px] flex items-center justify-center text-[10px] cursor-pointer transition-transform hover:scale-110 ${getHeatColor(
                        int
                      )}`}
                    >
                      {count > 0 ? count : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
