// src/frontend/components/modules/dashboard/charts/GaugeChart.tsx
// Indicador tipo Tacómetro / Gauge (Velocímetro) de Disponibilidad Global SLA
// Skill: react-modernization

'use client';

import React from 'react';
import { Gauge, Target } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface GaugeChartProps {
  data: DashboardMetrics['disponibilidadSlaGauge'];
}

export function GaugeChart({ data }: GaugeChartProps) {
  const { actualPercent, metaPercent, zonaCritica, zonaAlerta, zonaOptima } = data;

  // El tacómetro semicircular va de -180deg (0%) a 0deg (100%)
  // O un arco de 180 grados: de PI (izq) a 0 (der)
  const angle = -180 + (actualPercent / 100) * 180;
  const clampedAngle = Math.max(-180, Math.min(0, angle));

  // Color de aguja según zona
  let statusColor = '#10b981'; // Óptimo
  let statusLabel = 'Óptimo';
  if (actualPercent < zonaCritica) {
    statusColor = '#f43f5e'; // Crítico
    statusLabel = 'Crítico';
  } else if (actualPercent < zonaAlerta) {
    statusColor = '#f59e0b'; // Alerta
    statusLabel = 'En Alerta';
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Gauge className="w-4 h-4 text-emerald-500" />
          <span>Tacómetro SLA (Disponibilidad)</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          <Target className="w-3 h-3 text-blue-500" />
          <span>Meta: {metaPercent}%</span>
        </div>
      </div>

      {/* Tacómetro Semicircular SVG */}
      <div className="flex flex-col items-center justify-center py-1">
        <div className="relative w-44 h-24 flex items-end justify-center overflow-hidden">
          <svg viewBox="0 0 100 55" className="w-44 h-24">
            {/* Zona Crítica (0% a 75% -> arco rojo) */}
            <path
              d="M 12 50 A 38 38 0 0 1 35 15"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="7"
              strokeLinecap="round"
              className="opacity-75"
            />
            {/* Zona Alerta (75% a 90% -> arco amarillo) */}
            <path
              d="M 37 14 A 38 38 0 0 1 65 14"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="7"
              className="opacity-75"
            />
            {/* Zona Óptima (90% a 100% -> arco verde) */}
            <path
              d="M 67 15 A 38 38 0 0 1 88 50"
              fill="none"
              stroke="#10b981"
              strokeWidth="7"
              strokeLinecap="round"
            />

            {/* Aguja dinámica */}
            <g
              transform={`rotate(${clampedAngle}, 50, 50)`}
              className="transition-transform duration-1000 ease-out"
            >
              <line x1="50" y1="50" x2="20" y2="50" stroke={statusColor} strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="50" cy="50" r="4.5" fill="#0f172a" stroke={statusColor} strokeWidth="2" />
            </g>
          </svg>

          {/* Lectura numérica en el centro de la aguja */}
          <div className="absolute bottom-0 flex flex-col items-center">
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">
              {actualPercent}%
            </span>
            <span className="text-[10px] font-bold mt-0.5" style={{ color: statusColor }}>
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Marcadores de rango inferior */}
        <div className="flex items-center justify-between w-full text-[9px] text-slate-400 px-3 mt-1">
          <span>0% Crítico</span>
          <span>75% Alerta</span>
          <span>90%+ Óptimo</span>
        </div>
      </div>
    </div>
  );
}
