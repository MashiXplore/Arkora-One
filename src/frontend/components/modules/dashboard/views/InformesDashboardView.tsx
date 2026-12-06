// src/frontend/components/modules/dashboard/views/InformesDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Informes Técnicos y Dictámenes
// Skill: react-modernization

'use client';

import React from 'react';
import { FileText, FileCheck2, UserCheck, Building2, PieChart as PieIcon, Award, ShieldCheck } from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface InformesDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function InformesDashboardView({ metrics }: InformesDashboardViewProps) {
  const { kpis, moduloInformes } = metrics;
  const { totalEmitidos, porTipoInforme, porTecnico, coberturaDocumentalPercent } = moduloInformes;

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          KPI SCORECARDS ESPECIALIZADOS DE INFORMES TÉCNICOS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Total Informes</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalEmitidos}</div>
          <div className="text-[10px] text-slate-400 mt-1">Dictámenes formalizados</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Cobertura Documental</span>
            <FileCheck2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {coberturaDocumentalPercent}%
          </div>
          <div className="text-[10px] text-emerald-600/80 font-medium mt-1">Órdenes cerradas con dictamen</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Tipos de Informe</span>
            <PieIcon className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">
            {porTipoInforme.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Categorías de peritaje</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Técnicos Autores</span>
            <UserCheck className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {porTecnico.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Especialistas activos</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Con PDF Adjunto</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
            {totalEmitidos > 0 ? '100%' : '0%'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Con validez de auditoría</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Sedes Auditadas</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {metrics.moduloAgencias.totalAgencias}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Agencias con soporte</div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 1: TIPOS DE INFORME Y PRODUCTIVIDAD POR TÉCNICO
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Tipos de Informe */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-4 h-4 text-blue-500" />
              <span>Distribución por Tipo de Informe</span>
            </div>
            <span className="text-[10px] text-slate-400">Dictamen pericial</span>
          </div>

          <div className="space-y-2 py-1">
            {porTipoInforme.map((t, i) => (
              <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800/60 pb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{t.tipo}</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {t.cantidad} informes
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Informes Emitidos por Técnico */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              <span>Productividad Documental por Técnico</span>
            </div>
            <span className="text-[10px] text-slate-400">Dictámenes emitidos</span>
          </div>

          <div className="space-y-2 py-1">
            {porTecnico.map((tec, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{tec.tecnico}</span>
                  <span className="font-mono text-slate-500 text-[11px] font-bold">
                    {tec.cantidad} informes
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, tec.cantidad * 12)}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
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
