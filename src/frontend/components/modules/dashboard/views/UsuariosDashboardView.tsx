// src/frontend/components/modules/dashboard/views/UsuariosDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Usuarios, Roles y Seguridad RBAC
// Skill: react-modernization

'use client';

import React from 'react';
import { ShieldCheck, Users, UserCheck, Wrench, Lock, PieChart as PieIcon } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface UsuariosDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function UsuariosDashboardView({ metrics }: UsuariosDashboardViewProps) {
  const { kpis, moduloUsuarios } = metrics;
  const { totalUsuarios, activos, porRol, cargaTrabajoTecnicos } = moduloUsuarios;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE USUARIOS Y ROLES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Usuarios</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalUsuarios}</div>
          <div className="text-[10px] text-slate-400 mt-1">Cuentas creadas</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Cuentas Activas</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{activos}</div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">Acceso habilitado</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Administradores</span>
            <Lock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
            {porRol.find((r) => r.rol.toLowerCase().includes('admin'))?.cantidad ?? 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Privilegio total</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Técnicos TI</span>
            <Wrench className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {porRol.find((r) => r.rol.toLowerCase().includes('téc') || r.rol.toLowerCase().includes('tec'))?.cantidad ?? 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Resolutores de fallas</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Roles Definidos</span>
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{porRol.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Niveles de seguridad</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Módulos RBAC</span>
            <ShieldCheck className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">8</div>
          <div className="text-[10px] text-slate-400 mt-1">Permisos granulares</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: DISTRIBUCIÓN POR ROL Y CARGA DE TRABAJO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Distribución por Rol */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-4 h-4 text-blue-500" />
              <span>Distribución de Usuarios por Rol</span>
            </div>
            <span className="text-[10px] text-slate-400">Permisos</span>
          </div>

          <div className="space-y-2 py-1">
            {porRol.map((rol, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{rol.rol}</span>
                  <span className="font-mono text-slate-500 text-[11px]">
                    {rol.cantidad} usuarios ({rol.porcentaje}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${rol.porcentaje}%` }}
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Carga de Trabajo de Técnicos */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Wrench className="w-4 h-4 text-amber-500" />
              <span>Carga de Trabajo Asignada por Técnico</span>
            </div>
            <span className="text-[10px] text-slate-400">Atención de soporte</span>
          </div>

          <div className="space-y-2 py-1">
            {cargaTrabajoTecnicos.map((tec, i) => (
              <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{tec.nombre}</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {tec.ordenes} órdenes asignadas
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
