// src/frontend/components/modules/dashboard/views/EquiposDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Equipos e Inventario Tecnológico
// Skill: react-modernization

'use client';

import React from 'react';
import { Laptop, AlertTriangle, ShieldCheck, Clock, Award, Layers, BarChart3, PieChart as PieIcon } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { DonutKPIChart } from '../charts/DonutKPIChart';
import { TreemapChart } from '../charts/TreemapChart';
import { StackedEquiposBarChart } from '../charts/StackedEquiposBarChart';
import { ScatterAntiguedadChart } from '../charts/ScatterAntiguedadChart';

interface EquiposDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function EquiposDashboardView({ metrics }: EquiposDashboardViewProps) {
  const { total, operativo, enMantenimiento, deBaja, operativoPercent } = metrics.saludParque;
  const { antiguedadPromedioAnios, obsoletosMayor4Anios, marcasParticipacion, ingresosPorAnio } = metrics.moduloEquipos;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE EQUIPOS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Parque TI</span>
            <Laptop className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{total}</div>
          <div className="text-[10px] text-slate-400 mt-1">Activos inventariados</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Operatividad</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{operativoPercent}%</div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">{operativo} equipos funcionales</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">En Mantenimiento</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">{enMantenimiento}</div>
          <div className="text-[10px] text-slate-400 mt-1">En taller técnico</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">De Baja / Obsoletos</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">{deBaja + obsoletosMayor4Anios}</div>
          <div className="text-[10px] text-rose-500/80 font-medium mt-1">&gt; 4 años de servicio</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Antigüedad Media</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{antiguedadPromedioAnios} años</div>
          <div className="text-[10px] text-slate-400 mt-1">Ciclo de vida promedio</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Marcas Registradas</span>
            <Layers className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{marcasParticipacion.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Fabricantes líderes</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: DONUT DE ESTADOS Y BARRAS APILADAS POR TIPO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <DonutKPIChart data={metrics.saludParque} />
        <StackedEquiposBarChart data={metrics.equiposPorTipoEstado} />
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: TREEMAP DE HARDWARE Y DISPERSIÓN DE OBSOLESCENCIA
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TreemapChart data={metrics.treemapInventario} />
        <ScatterAntiguedadChart data={metrics.scatterAntiguedadFallas} />
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 3: EVOLUCIÓN HISTÓRICA DE INGRESOS Y CUOTA DE MARCAS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Columnas Verticales: Ingreso de Equipos por Año */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              <span>Adquisición de Equipos por Año (Columnas)</span>
            </div>
            <span className="text-[10px] text-slate-400">Renovación tecnológica</span>
          </div>

          <div className="flex items-end justify-around h-36 pt-4 pb-1">
            {ingresosPorAnio.map((ing, i) => {
              const maxIng = Math.max(...ingresosPorAnio.map((x) => x.cantidad), 1);
              const heightPct = Math.round((ing.cantidad / maxIng) * 100);

              return (
                <div key={i} className="flex flex-col items-center gap-1.5 w-12">
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                    {ing.cantidad}
                  </span>
                  <div className="w-8 bg-slate-100 dark:bg-slate-800 rounded-t-lg h-24 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-gradient-to-t from-blue-600 to-indigo-500 rounded-t-lg transition-all hover:opacity-85"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500">{ing.anio}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Participación de Marcas (Barras Horizontales con % de cuota) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-4 h-4 text-indigo-500" />
              <span>Cuota de Fabricantes en la Red Institucional</span>
            </div>
            <span className="text-[10px] text-slate-400">Estandarización</span>
          </div>

          <div className="space-y-2 py-1">
            {marcasParticipacion.slice(0, 5).map((marca, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{marca.nombre}</span>
                  <span className="font-mono text-slate-500 text-[11px]">
                    {marca.cantidad} u. ({marca.porcentaje}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${marca.porcentaje}%` }}
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
