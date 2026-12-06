// src/frontend/components/modules/dashboard/views/AgenciasDashboardView.tsx
// Vista Especializada de Métricas de Sucursales, Agencias y Distribución Territorial
// Skill: react-modernization

'use client';

import React from 'react';
import { Building2, MapPin, Laptop, AlertTriangle, ShieldCheck, BarChart2 } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { TopAgenciasBarChart } from '../charts/TopAgenciasBarChart';

interface AgenciasDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function AgenciasDashboardView({ metrics }: AgenciasDashboardViewProps) {
  const { topAgenciasCriticas, moduloAgencias, resumenModulos } = metrics;
  const { totalSucursales, totalAgencias, sedesRanking } = moduloAgencias;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE AGENCIAS Y SUCURSALES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Sucursales</span>
            <Building2 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalSucursales}</div>
          <div className="text-[10px] text-slate-400 mt-1">Sedes departamentales</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Agencias</span>
            <MapPin className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">{totalAgencias}</div>
          <div className="text-[10px] text-slate-400 mt-1">Puntos de atención</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Equipos Desplegados</span>
            <Laptop className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {metrics.saludParque.total}
          </div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">En sedes del país</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Agencias Críticas</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">
            {topAgenciasCriticas.filter((a) => a.tasaFallaPercent > 40).length}
          </div>
          <div className="text-[10px] text-rose-500/80 font-medium mt-1">&gt; 40% tasa de falla</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Mayor Demanda</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-xs font-bold text-amber-600 dark:text-amber-400 truncate">
            {topAgenciasCriticas[0]?.nombre || 'Sin registros'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">{topAgenciasCriticas[0]?.totalIncidencias ?? 0} fallas</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">SLA Promedio</span>
            <ShieldCheck className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {metrics.saludParque.operativoPercent}%
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Disponibilidad en red</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: BARRAS HORIZONTALES TOP AGENCIAS Y RANKING TERRITORIAL
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TopAgenciasBarChart data={topAgenciasCriticas} />

        {/* Ranking de Sedes */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Building2 className="w-4 h-4 text-indigo-500" />
              <span>Infraestructura por Sucursal Departamental</span>
            </div>
            <span className="text-[10px] text-slate-400">Cobertura</span>
          </div>

          <div className="space-y-2 py-1">
            {resumenModulos.equiposPorSucursal.map((suc, i) => (
              <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{suc.sucursal}</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {suc.cantidad} agencias / personal
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
