// src/frontend/components/modules/dashboard/charts/BulletChart.tsx
// Gráfico de Bala (Bullet Chart) para el Cumplimiento de Metas Preventivas Mensuales
// Skill: react-modernization

'use client';

import React from 'react';
import { Crosshair, Award } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface BulletChartProps {
  data: DashboardMetrics['metaPreventivoBullet'];
}

export function BulletChart({ data }: BulletChartProps) {
  const { actual, meta, rangoDeficiente, rangoAceptable, rangoExcelente } = data;

  const maxScale = rangoExcelente; // e.g. 50
  const pctActual = Math.min(100, Math.round((actual / maxScale) * 100));
  const pctMeta = Math.min(100, Math.round((meta / maxScale) * 100));
  const pctDef = Math.round((rangoDeficiente / maxScale) * 100);
  const pctAcep = Math.round((rangoAceptable / maxScale) * 100);

  const isMetaAchieved = actual >= meta;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Crosshair className="w-4 h-4 text-indigo-500" />
          <span>Meta Preventivos (Bullet Chart)</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full">
          <Award className="w-3.5 h-3.5" />
          <span>{actual} de {meta} equipos</span>
        </div>
      </div>

      {/* Barra de Bala Horizontal */}
      <div className="py-2 space-y-2">
        <div className="relative w-full h-7 rounded-lg overflow-hidden flex items-center bg-slate-100 dark:bg-slate-800">
          {/* Banda 1: Deficiente */}
          <div
            style={{ width: `${pctDef}%` }}
            className="h-full bg-slate-200 dark:bg-slate-700/60"
            title={`Rango Deficiente (< ${rangoDeficiente})`}
          />
          {/* Banda 2: Aceptable */}
          <div
            style={{ width: `${pctAcep - pctDef}%` }}
            className="h-full bg-slate-300/80 dark:bg-slate-700"
            title={`Rango Aceptable (${rangoDeficiente} - ${rangoAceptable})`}
          />
          {/* Banda 3: Excelente */}
          <div
            style={{ width: `${100 - pctAcep}%` }}
            className="h-full bg-slate-400/60 dark:bg-slate-650"
            title={`Rango Excelente (> ${rangoAceptable})`}
          />

          {/* Barra de Valor Actual (Negra / Azul) */}
          <div
            style={{ width: `${pctActual}%` }}
            className="absolute left-0 h-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-r shadow-sm transition-all duration-700"
          />

          {/* Marcador de Meta (Línea roja / esmeralda vertical) */}
          <div
            style={{ left: `${pctMeta}%` }}
            className={`absolute top-0 bottom-0 w-1 ${
              isMetaAchieved ? 'bg-emerald-500' : 'bg-rose-500'
            } shadow-sm z-10`}
            title={`Meta: ${meta} equipos`}
          />
        </div>

        {/* Leyenda y Etiquetas de Rendimiento */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-[2px] bg-slate-300 dark:bg-slate-700" />
            Deficiente (0-{rangoDeficiente})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-[2px] bg-slate-400 dark:bg-slate-600" />
            Aceptable ({rangoDeficiente}-{rangoAceptable})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-[2px] bg-emerald-500" />
            Meta ({meta})
          </span>
        </div>
      </div>
    </div>
  );
}
