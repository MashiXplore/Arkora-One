// src/frontend/components/modules/dashboard/charts/ScatterAntiguedadChart.tsx
// Gráfico de Dispersión (Scatter Plot) de Antigüedad vs Frecuencia de Fallas
// Skill: react-modernization

'use client';

import React, { useState } from 'react';
import { ScatterChart as ScatterIcon, AlertOctagon } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface ScatterAntiguedadChartProps {
  data: DashboardMetrics['scatterAntiguedadFallas'];
}

export function ScatterAntiguedadChart({ data }: ScatterAntiguedadChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<DashboardMetrics['scatterAntiguedadFallas'][0] | null>(null);

  const w = 400;
  const h = 130;
  const padX = 35;
  const padY = 20;

  const maxAnios = 6;
  const maxFallas = 7;

  const getX = (anios: number) => padX + (anios / maxAnios) * (w - padX * 2);
  const getY = (fallas: number) => h - padY - (fallas / maxFallas) * (h - padY * 2);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <ScatterIcon className="w-4 h-4 text-rose-500" />
          <span>Antigüedad vs. Fallas (Scatter Plot)</span>
        </div>
        <span className="text-[10px] text-slate-400 font-medium">Detección de obsolescencia</span>
      </div>

      {/* SVG Scatter Plot */}
      <div className="relative w-full h-32 flex items-center justify-center">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
          {/* Ejes y líneas de referencia */}
          <line
            x1={padX}
            y1={h - padY}
            x2={w - padX}
            y2={h - padY}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
          />
          <line
            x1={padX}
            y1={padY}
            x2={padX}
            y2={h - padY}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
          />

          {/* Línea horizontal de corte crítico (4 o más fallas) */}
          <line
            x1={padX}
            y1={getY(4)}
            x2={w - padX}
            y2={getY(4)}
            stroke="#f43f5e"
            strokeWidth="0.8"
            strokeDasharray="3,3"
            strokeOpacity="0.5"
          />
          <text x={w - padX - 4} y={getY(4) - 3} textAnchor="end" fontSize="7" fill="#f43f5e">
            Zona Crítica (4+ fallas)
          </text>

          {/* Puntos de dispersión */}
          {data.map((item, idx) => {
            const cx = getX(item.antiguedadAnios);
            const cy = getY(item.cantidadFallas);
            const isCritical = item.cantidadFallas >= 4;

            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={isCritical ? '4.5' : '3.5'}
                className={`cursor-pointer transition-transform hover:scale-150 ${
                  isCritical
                    ? 'fill-rose-500 stroke-rose-200 dark:stroke-rose-900'
                    : 'fill-blue-500 stroke-blue-200 dark:stroke-blue-900'
                }`}
                strokeWidth="1.5"
                onMouseEnter={() => setHoveredPoint(item)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            );
          })}

          {/* Etiquetas en Ejes */}
          <text x={w / 2} y={h - 3} textAnchor="middle" fontSize="7.5" className="fill-slate-400 font-semibold">
            Antigüedad del Equipo (Años) →
          </text>
          <text
            x={10}
            y={h / 2}
            textAnchor="middle"
            transform={`rotate(-90, 10, ${h / 2})`}
            fontSize="7.5"
            className="fill-slate-400 font-semibold"
          >
            Fallas ↑
          </text>
        </svg>

        {/* Tooltip interactivo flotante */}
        {hoveredPoint && (
          <div className="absolute top-1 right-2 bg-slate-900 text-white text-[10px] p-2 rounded-lg border border-white/10 shadow-lg pointer-events-none">
            <div className="font-bold text-blue-400">{hoveredPoint.etiqueta}</div>
            <div>Tipo: {hoveredPoint.tipo}</div>
            <div>Uso: {hoveredPoint.antiguedadAnios} años</div>
            <div className="text-amber-300 font-bold">Fallas: {hoveredPoint.cantidadFallas} órdenes</div>
          </div>
        )}
      </div>
    </div>
  );
}
