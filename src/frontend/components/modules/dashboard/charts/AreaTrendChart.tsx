// src/frontend/components/modules/dashboard/charts/AreaTrendChart.tsx
// Gráfico de Área con Gradiente Suave (Tendencia Temporal: Incidencias vs Resoluciones)
// Skill: react-modernization

'use client';

import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface AreaTrendChartProps {
  data: DashboardMetrics['tendenciaTemporal'];
}

export function AreaTrendChart({ data }: AreaTrendChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length === 0) return null;

  const w = 480;
  const h = 140;
  const padX = 35;
  const padY = 20;

  const maxVal = Math.max(...data.map((d) => Math.max(d.incidencias, d.resueltas)), 5);

  const getX = (idx: number) => padX + (idx / (data.length - 1)) * (w - padX * 2);
  const getY = (val: number) => h - padY - (val / maxVal) * (h - padY * 2);

  // Puntos para líneas y áreas
  const ptsInc = data.map((d, i) => ({ x: getX(i), y: getY(d.incidencias) }));
  const ptsRes = data.map((d, i) => ({ x: getX(i), y: getY(d.resueltas) }));

  const lineInc = ptsInc.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const lineRes = ptsRes.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const areaInc = `${lineInc} L ${ptsInc[ptsInc.length - 1].x} ${h - padY} L ${ptsInc[0].x} ${h - padY} Z`;
  const areaRes = `${lineRes} L ${ptsRes[ptsRes.length - 1].x} ${h - padY} L ${ptsRes[0].x} ${h - padY} Z`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <TrendingUp className="w-4 h-4 text-blue-500" />
          <span>Curva Temporal: Incidencias vs. Resoluciones (Gráfico de Área)</span>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1 text-blue-500 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Incidencias
          </span>
          <span className="flex items-center gap-1 text-emerald-500 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Resueltas
          </span>
        </div>
      </div>

      {/* SVG Canvas de Área */}
      <div className="relative w-full h-36 flex items-center justify-center">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="gradInc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="gradRes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Líneas horizontales de cuadrícula */}
          {[0, 0.5, 1].map((pct, i) => {
            const yLine = h - padY - pct * (h - padY * 2);
            return (
              <g key={i}>
                <line
                  x1={padX}
                  y1={yLine}
                  x2={w - padX}
                  y2={yLine}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                <text
                  x={padX - 8}
                  y={yLine + 3}
                  textAnchor="end"
                  fontSize="8"
                  className="fill-slate-400"
                >
                  {Math.round(pct * maxVal)}
                </text>
              </g>
            );
          })}

          {/* Áreas rellenas con gradiente */}
          <path d={areaInc} fill="url(#gradInc)" />
          <path d={areaRes} fill="url(#gradRes)" />

          {/* Líneas de trazado principal */}
          <path d={lineInc} fill="none" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" />
          <path d={lineRes} fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />

          {/* Nodos y etiquetas de periodo */}
          {data.map((item, i) => {
            const pI = ptsInc[i];
            const pR = ptsRes[i];

            return (
              <g key={i}>
                {/* Punto Incidencia */}
                <circle
                  cx={pI.x}
                  cy={pI.y}
                  r="3.5"
                  className="fill-blue-600 stroke-white dark:stroke-slate-900 cursor-pointer transition-transform hover:scale-150"
                  strokeWidth="1.5"
                  onMouseEnter={() => setHoverIndex(i)}
                  onMouseLeave={() => setHoverIndex(null)}
                />
                {/* Punto Resolución */}
                <circle
                  cx={pR.x}
                  cy={pR.y}
                  r="3.5"
                  className="fill-emerald-500 stroke-white dark:stroke-slate-900 cursor-pointer transition-transform hover:scale-150"
                  strokeWidth="1.5"
                  onMouseEnter={() => setHoverIndex(i)}
                  onMouseLeave={() => setHoverIndex(null)}
                />
                {/* Etiqueta X */}
                <text
                  x={pI.x}
                  y={h - 4}
                  textAnchor="middle"
                  fontSize="8.5"
                  className="fill-slate-500 dark:fill-slate-400 font-semibold"
                >
                  {item.periodo}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Tooltip de datos al pasar el cursor */}
        {hoverIndex !== null && (
          <div
            className="absolute top-2 bg-slate-900/90 text-white text-[10px] px-2.5 py-1.5 rounded-lg border border-white/10 shadow-lg pointer-events-none"
            style={{ left: `${(hoverIndex / (data.length - 1)) * 75 + 10}%` }}
          >
            <div className="font-bold border-b border-white/10 pb-0.5 mb-1">
              {data[hoverIndex].periodo}
            </div>
            <div className="text-blue-400 font-semibold">
              Incidencias: {data[hoverIndex].incidencias}
            </div>
            <div className="text-emerald-400 font-semibold">
              Resueltas: {data[hoverIndex].resueltas}
            </div>
            <div className="text-slate-300">
              MTTR: {data[hoverIndex].mttrHoras} hrs
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
