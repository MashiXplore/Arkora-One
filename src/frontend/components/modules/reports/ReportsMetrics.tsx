// src/frontend/components/modules/reports/ReportsMetrics.tsx
// Métricas visuales analíticas para el módulo de Reportes de Arkora TI
// Cumple con la Regla 11 de AGENTS.md: Datos reales de API, variedad gráfica, multicolores vivos, compacto
// Skill: react-modernization

'use client';

import React from 'react';
import {
  Laptop,
  CheckCircle2,
  Users,
  Wrench,
  ShieldCheck,
  FileCheck2,
  PieChart as PieIcon,
  BarChart3,
  Layers,
} from 'lucide-react';
import { useReportMetrics } from '@/frontend/hooks/useReports';

export function ReportsMetrics() {
  const { data, isLoading } = useReportMetrics();
  const metrics = data && 'data' in data && data.success ? data.data : null;

  const totalEquipos = metrics?.totalEquipos ?? 0;
  const operatividad = metrics?.tasaOperatividad ?? 0;
  const asignacion = metrics?.tasaAsignacion ?? 0;
  const totalOrdenes = metrics?.totalOrdenes ?? 0;
  const cumplimientoSLA = metrics?.cumplimientoSLA ?? 0;
  const totalInformes = metrics?.totalInformes ?? 0;
  const enStock = metrics?.totalEnStock ?? 0;
  const enMantenimiento = metrics?.equiposEnMantenimiento ?? 0;
  const deBaja = metrics?.equiposDeBaja ?? 0;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          FILA 1: 6 SCORECARDS KPIS COMPACTOS Y MULTICOLORES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {/* KPI 1: Parque TI Total */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Parque TI Total
            </span>
            <Laptop className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {isLoading ? '...' : totalEquipos}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Activos auditables</div>
        </div>

        {/* KPI 2: Operatividad */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Operatividad
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {isLoading ? '...' : `${operatividad}%`}
          </div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-0.5">Disponibilidad alta</div>
        </div>

        {/* KPI 3: Tasa de Custodia */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              En Custodia
            </span>
            <Users className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {isLoading ? '...' : `${asignacion}%`}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">{metrics?.totalAsignados ?? 0} asignados</div>
        </div>

        {/* KPI 4: Órdenes Atendidas */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Servicios TI
            </span>
            <Wrench className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {isLoading ? '...' : totalOrdenes}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Mantenimientos</div>
        </div>

        {/* KPI 5: Cumplimiento SLA */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              SLA Resolución
            </span>
            <ShieldCheck className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
            {isLoading ? '...' : `${cumplimientoSLA}%`}
          </div>
          <div className="text-[10px] text-purple-600/80 font-medium mt-0.5">Dentro de plazo</div>
        </div>

        {/* KPI 6: Informes Formales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Informes Legales
            </span>
            <FileCheck2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {isLoading ? '...' : totalInformes}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Dictámenes técnicos</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: GRÁFICOS VISUALES COMPACTOS (BULLET CHART + DISTRIBUCIÓN)
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Gráfico 1: Bullet Chart de Cobertura y Metas Institucionales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              <span>Indicadores Bullet de Rendimiento y Cobertura Operativa</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Meta Institucional &gt;= 85%</span>
          </div>

          <div className="space-y-3 py-1">
            {/* Barra Bullet 1: Operatividad del Parque */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-300">Operatividad del Parque TI</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{operatividad}%</span>
              </div>
              <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${operatividad}%` }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white z-10"
                  style={{ left: '85%' }}
                  title="Meta: 85%"
                />
              </div>
            </div>

            {/* Barra Bullet 2: Tasa de Asignación / Custodia */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-300">Equipos Asignados en Uso Activo</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">{asignacion}%</span>
              </div>
              <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${asignacion}%` }}
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white z-10"
                  style={{ left: '75%' }}
                  title="Meta: 75%"
                />
              </div>
            </div>

            {/* Barra Bullet 3: Cumplimiento SLA de Mantenimiento */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-300">Efectividad de Resolución (SLA)</span>
                <span className="font-mono text-purple-600 dark:text-purple-400 font-bold">{cumplimientoSLA}%</span>
              </div>
              <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${cumplimientoSLA}%` }}
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white z-10"
                  style={{ left: '90%' }}
                  title="Meta: 90%"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Gráfico 2: Composición del Parque TI (Operativos vs Stock vs Taller vs Bajas) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-4 h-4 text-indigo-500" />
              <span>Distribución de Estados del Parque Tecnológico</span>
            </div>
            <span className="text-[10px] text-slate-400">Auditoría en tiempo real</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 py-1">
            <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                Operativos
              </span>
              <div className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300 mt-0.5">
                {metrics?.equiposOperativos ?? 0}
              </div>
              <span className="text-[10px] text-emerald-600/80">En producción activa</span>
            </div>

            <div className="p-2.5 rounded-lg bg-cyan-50/60 dark:bg-cyan-950/20 border border-cyan-200/60 dark:border-cyan-800/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 block">
                Disponibles Bodega
              </span>
              <div className="text-xl font-extrabold text-cyan-800 dark:text-cyan-300 mt-0.5">
                {enStock}
              </div>
              <span className="text-[10px] text-cyan-600/80">Sin funcionario asignado</span>
            </div>

            <div className="p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                En Taller / Mant.
              </span>
              <div className="text-xl font-extrabold text-amber-800 dark:text-amber-300 mt-0.5">
                {enMantenimiento}
              </div>
              <span className="text-[10px] text-amber-600/80">Atención técnica</span>
            </div>

            <div className="p-2.5 rounded-lg bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-800/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 block">
                De Baja / Desuso
              </span>
              <div className="text-xl font-extrabold text-rose-800 dark:text-rose-300 mt-0.5">
                {deBaja}
              </div>
              <span className="text-[10px] text-rose-600/80">Tratamiento RAEE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
