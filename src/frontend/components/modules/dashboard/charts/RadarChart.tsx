// src/frontend/components/modules/dashboard/charts/RadarChart.tsx
// Gráfico de Radar o Araña (Spider Chart) con 6 Ejes de Desempeño Operativo TI
// Skill: react-modernization

'use client';

import React from 'react';
import { Compass, ShieldCheck } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface RadarChartProps {
  data: DashboardMetrics['radarMadurez'];
}

export function RadarChart({ data }: RadarChartProps) {
  // Centro y radio del radar
  const cx = 110;
  const cy = 90;
  const maxR = 64;
  const numAxes = data.length;

  // Función para obtener coordenadas x,y de un punto en ángulo
  const getCoordinates = (value: number, index: number, radiusScale: number = maxR) => {
    const angle = (Math.PI * 2 / numAxes) * index - Math.PI / 2;
    const r = (value / 100) * radiusScale;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return { x, y };
  };

  // Puntos del polígono de valores actuales
  const currentPolygonPoints = data
    .map((item, i) => {
      const { x, y } = getCoordinates(item.valor, i);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // Puntos del polígono de metas
  const targetPolygonPoints = data
    .map((item, i) => {
      const { x, y } = getCoordinates(item.meta, i);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // Líneas concéntricas de la telaraña (25%, 50%, 75%, 100%)
  const webLevels = [0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Compass className="w-4 h-4 text-purple-500" />
          <span>Madurez Operativa (Radar de 6 Ejes)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-blue-500 font-semibold">
            <span className="w-2 h-2 rounded-full bg-blue-500" /> Actual
          </span>
          <span className="flex items-center gap-1 text-slate-400 font-medium">
            <span className="w-2 h-0.5 bg-slate-400" /> Meta
          </span>
        </div>
      </div>

      {/* SVG Radar */}
      <div className="flex items-center justify-center py-1">
        <svg viewBox="0 0 220 180" className="w-56 h-44 overflow-visible">
          {/* Telaraña concéntrica de fondo */}
          {webLevels.map((lvl, lIdx) => {
            const levelPoints = data
              .map((_, i) => {
                const { x, y } = getCoordinates(100, i, maxR * lvl);
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');

            return (
              <polygon
                key={lIdx}
                points={levelPoints}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="0.8"
                strokeDasharray={lvl === 1 ? 'none' : '2,2'}
              />
            );
          })}

          {/* Ejes radiales */}
          {data.map((_, i) => {
            const { x, y } = getCoordinates(100, i);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="0.8"
              />
            );
          })}

          {/* Polígono de Metas (Línea punteada) */}
          <polygon
            points={targetPolygonPoints}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.2"
            strokeDasharray="3,3"
          />

          {/* Polígono de Rendimiento Actual */}
          <polygon
            points={currentPolygonPoints}
            fill="rgba(59, 130, 246, 0.25)"
            stroke="#3b82f6"
            strokeWidth="2"
          />

          {/* Nodos interactivos y etiquetas de ejes */}
          {data.map((item, i) => {
            const { x, y } = getCoordinates(item.valor, i);
            const labelPos = getCoordinates(118, i); // Más alejado para el texto

            return (
              <g key={i}>
                <circle cx={x} cy={y} r="3" fill="#3b82f6" stroke="#ffffff" strokeWidth="1" />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7.5"
                  className="fill-slate-600 dark:fill-slate-400 font-semibold select-none"
                >
                  {item.eje}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
