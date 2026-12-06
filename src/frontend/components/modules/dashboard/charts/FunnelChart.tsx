// src/frontend/components/modules/dashboard/charts/FunnelChart.tsx
// Gráfico de Embudo (Funnel Chart) del Ciclo de Vida de Órdenes de Servicio
// Skill: react-modernization

'use client';

import React from 'react';
import { Filter, ArrowDown } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface FunnelChartProps {
  data: DashboardMetrics['funnelOrdenes'];
}

export function FunnelChart({ data }: FunnelChartProps) {
  const colors = [
    { bg: 'bg-blue-600', text: 'text-blue-500', bar: '#2563eb' },
    { bg: 'bg-indigo-600', text: 'text-indigo-500', bar: '#4f46e5' },
    { bg: 'bg-purple-600', text: 'text-purple-500', bar: '#7c3aed' },
    { bg: 'bg-emerald-600', text: 'text-emerald-500', bar: '#059669' },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Filter className="w-4 h-4 text-purple-500" />
          <span>Embudo de Atención (Funnel de Órdenes)</span>
        </div>
        <span className="text-[10px] text-slate-400 font-medium">Ciclo de Resolución</span>
      </div>

      {/* Etapas del Embudo */}
      <div className="space-y-2 py-1">
        {data.map((step, idx) => {
          const color = colors[idx % colors.length];
          const widthPercent = Math.max(28, step.porcentaje);

          return (
            <div key={idx} className="flex flex-col items-center">
              <div
                style={{ width: `${widthPercent}%` }}
                className={`relative flex items-center justify-between px-3 py-1.5 rounded-lg text-white font-semibold text-xs transition-all duration-500 shadow-sm ${color.bg}`}
              >
                <span className="text-[11px] truncate">{step.etapa}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-white/80 font-mono text-[10px]">
                    {step.cantidad}
                  </span>
                  <span className="text-[9px] bg-black/20 px-1 py-0.5 rounded font-bold">
                    {step.porcentaje}%
                  </span>
                </div>
              </div>

              {/* Conector de flujo entre etapas */}
              {idx < data.length - 1 && (
                <div className="text-slate-300 dark:text-slate-700 py-0.5">
                  <ArrowDown className="w-3 h-3" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
