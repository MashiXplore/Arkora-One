// src/frontend/components/modules/dashboard/views/FuncionariosDashboardView.tsx
// Vista Especializada de Métricas de Funcionarios, Cargos y Departamentos
// Skill: react-modernization

'use client';

import React from 'react';
import { Users, UserCheck, Building2, Briefcase, PieChart as PieIcon, BarChart2, ShieldCheck, UserX } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

import { WaffleChart } from '../charts/WaffleChart';

interface FuncionariosDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function FuncionariosDashboardView({ metrics }: FuncionariosDashboardViewProps) {
  const { kpis, asignacionStock, moduloFuncionarios } = metrics;
  const { porDepartamento, porSucursal, equipadosPercent, promedioEquiposPorPersona } = moduloFuncionarios;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE FUNCIONARIOS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Plantilla Total</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {kpis.totalFuncionarios.value}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Colaboradores activos</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Tasa de Dotación</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {equipadosPercent}%
          </div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">Con equipo bajo custodia</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Ratio por Persona</span>
            <Briefcase className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
            {promedioEquiposPorPersona} eq/pers
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Laptop + periféricos</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Departamentos</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {porDepartamento.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Áreas operativas</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Sucursales</span>
            <Building2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {porSucursal.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Cobertura departamental</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Sin Equipo Asignado</span>
            <UserX className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {Math.max(0, Number(kpis.totalFuncionarios.value) - asignacionStock.funcionariosEquipados)}
          </div>
          <div className="text-[10px] text-amber-600/80 font-medium mt-1">Personal de apoyo / campo</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: WAFFLE DE DOTACIÓN Y BARRAS POR DEPARTAMENTO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <WaffleChart data={asignacionStock} />

        {/* Barras Horizontales por Departamento */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BarChart2 className="w-4 h-4 text-blue-500" />
              <span>Personal por Departamento / Área (Barras H)</span>
            </div>
            <span className="text-[10px] text-slate-400">Distribución interna</span>
          </div>

          <div className="space-y-2 py-1">
            {porDepartamento.map((dep, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{dep.departamento}</span>
                  <span className="font-mono text-slate-500 text-[11px]">
                    {dep.cantidad} pers. ({dep.porcentaje}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${dep.porcentaje * 2.5}%` }}
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: DISTRIBUCIÓN POR SUCURSAL / CIUDAD
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Building2 className="w-4 h-4 text-teal-500" />
              <span>Distribución Geográfica de Personal</span>
            </div>
            <span className="text-[10px] text-slate-400">Sedes operativas</span>
          </div>

          <div className="space-y-2 py-1">
            {porSucursal.map((suc, i) => (
              <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{suc.sucursal}</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {suc.cantidad} colaboradores
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Briefcase className="w-4 h-4 text-purple-500" />
              <span>Balance de Custodia de Personal</span>
            </div>
            <span className="text-[10px] text-slate-400">Tiempo real</span>
          </div>

          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 py-1">
            <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">Con Activo Asignado</span>
              <span className="font-mono font-bold text-emerald-800 dark:text-emerald-200">
                {asignacionStock.funcionariosEquipados} personas ({equipadosPercent}%)
              </span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50">
              <span className="font-semibold text-amber-700 dark:text-amber-300">Sin Activo Asignado</span>
              <span className="font-mono font-bold text-amber-800 dark:text-amber-200">
                {Math.max(0, asignacionStock.funcionariosTotal - asignacionStock.funcionariosEquipados)} personas
              </span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/50">
              <span className="font-semibold text-blue-700 dark:text-blue-300">Total Activos en Custodia</span>
              <span className="font-mono font-bold text-blue-800 dark:text-blue-200">
                {asignacionStock.asignados} equipos
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
