// src/frontend/components/modules/dashboard/charts/TreemapChart.tsx
// Gráfico Treemap (Mapa de Árbol) de Jerarquía del Inventario TI (Categoría > Marca)
// Skill: react-modernization

'use client';

import React from 'react';
import { Network, Laptop } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface TreemapChartProps {
  data: DashboardMetrics['treemapInventario'];
}

export function TreemapChart({ data }: TreemapChartProps) {
  const bgColors = [
    { container: 'bg-blue-600/90 text-white', brand: 'bg-blue-700/80 text-blue-100' },
    { container: 'bg-indigo-600/90 text-white', brand: 'bg-indigo-700/80 text-indigo-100' },
    { container: 'bg-purple-600/90 text-white', brand: 'bg-purple-700/80 text-purple-100' },
    { container: 'bg-teal-600/90 text-white', brand: 'bg-teal-700/80 text-teal-100' },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Network className="w-4 h-4 text-teal-500" />
          <span>Estructura de Inventario (Treemap de Hardware)</span>
        </div>
        <span className="text-[10px] text-slate-400 font-medium">Familia &gt; Marcas</span>
      </div>

      {/* Grid de Rectángulos Anidados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 py-1">
        {data.map((cat, idx) => {
          const color = bgColors[idx % bgColors.length];

          return (
            <div
              key={idx}
              className={`p-2.5 rounded-xl flex flex-col justify-between transition-transform hover:scale-[1.02] shadow-sm ${color.container}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-xs truncate">{cat.nombre}</span>
                <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded font-mono font-bold">
                  {cat.cantidad} ({cat.porcentaje}%)
                </span>
              </div>

              {/* Sub-bloques de marcas anidadas */}
              <div className="flex flex-wrap gap-1 mt-1">
                {cat.marcas.map((m, mIdx) => (
                  <span
                    key={mIdx}
                    className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${color.brand}`}
                  >
                    {m.nombre}: {m.cantidad}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
