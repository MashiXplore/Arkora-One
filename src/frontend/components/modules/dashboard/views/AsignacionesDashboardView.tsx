// src/frontend/components/modules/dashboard/views/AsignacionesDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Asignaciones y Custodia de Activos TI
// Skill: react-modernization

'use client';

import React from 'react';
import { ClipboardCheck, PackageOpen, UserCheck, ShieldCheck, PieChart as PieIcon, Layers, BarChart2, Grid } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { WaffleChart } from '../charts/WaffleChart';

interface AsignacionesDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function AsignacionesDashboardView({ metrics }: AsignacionesDashboardViewProps) {
  const { kpis, asignacionStock, moduloAsignaciones, saludParque } = metrics;
  const { enCustodia, disponiblesAlmacen, actasGeneradas, porTipoHardware } = moduloAsignaciones;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE ASIGNACIONES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">En Custodia Activa</span>
            <ClipboardCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{enCustodia}</div>
          <div className="text-[10px] text-slate-400 mt-1">Equipos en uso por personal</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Stock en Bodega TI</span>
            <PackageOpen className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{disponiblesAlmacen}</div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">Disponibles de inmediato</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Tasa de Custodia</span>
            <ShieldCheck className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {asignacionStock.asignadosPercent}%
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Del inventario total</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Actas Generadas</span>
            <ClipboardCheck className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{actasGeneradas}</div>
          <div className="text-[10px] text-slate-400 mt-1">Entregas y devoluciones</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Custodios Únicos</span>
            <UserCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {asignacionStock.funcionariosEquipados}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Personas con asignación</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">En Taller Técnico</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {saludParque.enMantenimiento}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Temporalmente fuera de uso</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: WAFFLE CHART Y BARRAS APILADAS ASIGNADOS VS STOCK
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <WaffleChart data={asignacionStock} />

        {/* Barras Apiladas por Tipo de Hardware */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Layers className="w-4 h-4 text-blue-500" />
              <span>Custodia por Tipo de Hardware (Asignados vs Stock)</span>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-blue-500 font-semibold">
                <span className="w-2 h-2 rounded-[2px] bg-blue-500" /> Asignados
              </span>
              <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                <span className="w-2 h-2 rounded-[2px] bg-emerald-400" /> Stock
              </span>
            </div>
          </div>

          <div className="space-y-2 py-1">
            {porTipoHardware.map((hw, i) => {
              const totalHw = hw.asignados + hw.disponibles;
              const pctAsig = totalHw > 0 ? (hw.asignados / totalHw) * 100 : 70;

              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{hw.tipo}</span>
                    <span className="font-mono text-slate-500 text-[11px]">
                      {hw.asignados} asignados / {hw.disponibles} libres
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                    <div style={{ width: `${pctAsig}%` }} className="bg-blue-500 h-full" title="Asignados" />
                    <div style={{ width: `${100 - pctAsig}%` }} className="bg-emerald-400 h-full" title="Stock" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
