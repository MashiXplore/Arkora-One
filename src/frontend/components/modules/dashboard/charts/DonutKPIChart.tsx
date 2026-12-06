// src/frontend/components/modules/dashboard/charts/DonutKPIChart.tsx
// Gráfico Donut de Composición y Proporción con KPI Central (Salud del Parque TI)
// Skill: react-modernization

'use client';

import React from 'react';
import { PieChart as PieIcon } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface DonutKPIChartProps {
  data: DashboardMetrics['saludParque'];
}

export function DonutKPIChart({ data }: DonutKPIChartProps) {
  const { total, operativo, enMantenimiento, deBaja, enDesuso, operativoPercent } = data;

  // Radio y circunferencia (r=38 -> C = 2 * PI * 38 = 238.76)
  const r = 38;
  const c = 2 * Math.PI * r;

  const pctOp = total > 0 ? operativo / total : 0.8;
  const pctMant = total > 0 ? enMantenimiento / total : 0.1;
  const pctBaja = total > 0 ? deBaja / total : 0.05;
  const pctDes = total > 0 ? enDesuso / total : 0.05;

  const strokeOp = pctOp * c;
  const strokeMant = pctMant * c;
  const strokeBaja = pctBaja * c;
  const strokeDes = pctDes * c;

  const offsetOp = 0;
  const offsetMant = -strokeOp;
  const offsetBaja = -(strokeOp + strokeMant);
  const offsetDes = -(strokeOp + strokeMant + strokeBaja);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <PieIcon className="w-4 h-4 text-emerald-500" />
          <span>Salud del Parque Informático</span>
        </div>
        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
          {operativoPercent}% Operativo
        </span>
      </div>

      {/* SVG Donut con Centro Numérico */}
      <div className="flex items-center justify-center gap-4 py-2">
        <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
            {/* Pista de fondo */}
            <circle
              cx="50"
              cy="50"
              r={r}
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth="9"
              fill="none"
            />
            {/* Operativo (Verde Esmeralda) */}
            <circle
              cx="50"
              cy="50"
              r={r}
              className="stroke-emerald-500 transition-all duration-700"
              strokeWidth="9"
              strokeDasharray={`${strokeOp} ${c}`}
              strokeDashoffset={offsetOp}
              fill="none"
              strokeLinecap="round"
            />
            {/* En Mantenimiento (Ámbar) */}
            <circle
              cx="50"
              cy="50"
              r={r}
              className="stroke-amber-500 transition-all duration-700"
              strokeWidth="9"
              strokeDasharray={`${strokeMant} ${c}`}
              strokeDashoffset={offsetMant}
              fill="none"
            />
            {/* De Baja (Rojo) */}
            <circle
              cx="50"
              cy="50"
              r={r}
              className="stroke-rose-500 transition-all duration-700"
              strokeWidth="9"
              strokeDasharray={`${strokeBaja} ${c}`}
              strokeDashoffset={offsetBaja}
              fill="none"
            />
            {/* En Desuso (Índigo) */}
            <circle
              cx="50"
              cy="50"
              r={r}
              className="stroke-indigo-400 transition-all duration-700"
              strokeWidth="9"
              strokeDasharray={`${strokeDes} ${c}`}
              strokeDashoffset={offsetDes}
              fill="none"
            />
          </svg>

          {/* KPI Central */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl font-black text-slate-900 dark:text-white leading-none">
              {total}
            </span>
            <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
              Equipos
            </span>
          </div>
        </div>

        {/* Leyenda interactiva */}
        <div className="grid grid-cols-1 gap-1.5 text-[11px] w-full">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Operativos
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{operativo}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              En Mantenimiento
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{enMantenimiento}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              De Baja
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{deBaja}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
              En Desuso
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{enDesuso}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
