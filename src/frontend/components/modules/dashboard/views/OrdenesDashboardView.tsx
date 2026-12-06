// src/frontend/components/modules/dashboard/views/OrdenesDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Órdenes de Servicio y Taller TI
// Skill: react-modernization

'use client';

import React from 'react';
import { Wrench, Clock, ShieldCheck, CheckCircle2, UserCheck, Flame, BarChart2, PieChart as PieIcon } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { FunnelChart } from '../charts/FunnelChart';
import { BulletChart } from '../charts/BulletChart';
import { AreaTrendChart } from '../charts/AreaTrendChart';

interface OrdenesDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function OrdenesDashboardView({ metrics }: OrdenesDashboardViewProps) {
  const { kpis, funnelOrdenes, metaPreventivoBullet, ordenesPorServicio, moduloOrdenes, tendenciaTemporal } = metrics;
  const { porPrioridad, tecnicosProductividad, cumplimientoSlaPercent, tiempoPromedioDias } = moduloOrdenes;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE ÓRDENES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Órdenes</span>
            <Wrench className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {funnelOrdenes[0]?.cantidad ?? 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Servicios emitidos</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">En Taller Activo</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {kpis.ordenesActivas.value}
          </div>
          <div className="text-[10px] text-amber-600/80 font-medium mt-1">En diagnóstico / reparación</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Cumplimiento SLA</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {cumplimientoSlaPercent}%
          </div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">Dentro del plazo pactado</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">MTTR Promedio</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
            {tiempoPromedioDias} días
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Tiempo medio de cierre</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Urgentes / Críticas</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">
            {porPrioridad.find((p) => p.prioridad === 'Urgente')?.cantidad ?? 0}
          </div>
          <div className="text-[10px] text-rose-500/80 font-medium mt-1">Prioridad máxima</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Técnicos en Servicio</span>
            <UserCheck className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {tecnicosProductividad.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Personal operativo</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: EMBUDO DE ATENCIÓN Y META PREVENTIVA (BULLET CHART)
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FunnelChart data={funnelOrdenes} />
        <BulletChart data={metaPreventivoBullet} />
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: CURVA TEMPORAL ACUMULADA Y DISTRIBUCIÓN POR SERVICIO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <AreaTrendChart data={tendenciaTemporal} />
        </div>

        {/* Donut de Prioridades */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-4 h-4 text-amber-500" />
              <span>Distribución por Prioridad</span>
            </div>
            <span className="text-[10px] text-slate-400">Severidad</span>
          </div>

          <div className="space-y-2 py-2">
            {porPrioridad.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{p.prioridad}</span>
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {p.cantidad} órdenes
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 3: PRODUCTIVIDAD POR TÉCNICO Y TIPOS DE SERVICIO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Rendimiento por Técnico Asignado */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <UserCheck className="w-4 h-4 text-blue-500" />
              <span>Productividad por Técnico Asignado</span>
            </div>
            <span className="text-[10px] text-slate-400">Resueltas vs Activas</span>
          </div>

          <div className="space-y-2 py-1">
            {tecnicosProductividad.map((tec, i) => {
              const totalTec = tec.resueltas + tec.activas;
              const pctRes = totalTec > 0 ? (tec.resueltas / totalTec) * 100 : 50;

              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{tec.tecnico}</span>
                    <span className="text-slate-500 text-[11px] font-mono">
                      {tec.resueltas} resueltas / {tec.activas} activas
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                    <div style={{ width: `${pctRes}%` }} className="bg-emerald-500 h-full" title="Resueltas" />
                    <div style={{ width: `${100 - pctRes}%` }} className="bg-amber-500 h-full" title="Activas" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tipos de Servicio Brindados */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BarChart2 className="w-4 h-4 text-indigo-500" />
              <span>Modalidad de Servicios Atendidos</span>
            </div>
            <span className="text-[10px] text-slate-400">Preventivo vs Correctivo</span>
          </div>

          <div className="space-y-2 py-1">
            {ordenesPorServicio.map((serv, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{serv.nombre}</span>
                  <span className="font-mono text-slate-500 text-[11px] font-bold">
                    {serv.cantidad} servicios
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, serv.cantidad * 6)}%`, backgroundColor: serv.color }}
                    className="h-full rounded-full"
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
