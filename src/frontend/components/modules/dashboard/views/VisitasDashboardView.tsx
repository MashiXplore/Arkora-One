// src/frontend/components/modules/dashboard/views/VisitasDashboardView.tsx
// Vista Especializada de Métricas del Módulo de Visitas Técnicas a Agencias
// Skill: react-modernization, enterprise-ui-design

'use client';

import React from 'react';
import {
  MapPin,
  CheckCircle2,
  FileCheck2,
  Laptop,
  Building2,
  AlertTriangle,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface VisitasDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function VisitasDashboardView({ metrics }: VisitasDashboardViewProps) {
  const vis = metrics.moduloVisitas;
  const maxAlcance = Math.max(1, ...vis.porAlcance.map((a) => a.cantidad));
  const maxTrabajo = Math.max(1, ...vis.porCategoriaTrabajo.map((c) => c.cantidad));
  const maxAgenciaVis = Math.max(1, ...vis.topAgenciasVisitadas.map((a) => a.visitas));

  const pipelineEtapas = [
    { label: 'Total Registradas', count: vis.totalVisitas, color: '#0078d4' },
    { label: 'Borrador', count: vis.borradores, color: '#d83b01' },
    { label: 'Emitidas', count: vis.emitidas, color: '#8764b8' },
    { label: 'Cerradas Oficiales', count: vis.cerradas, color: '#107c10' },
  ];

  const r = 38;
  const circ = 2 * Math.PI * r;
  const covOffset = circ - (Math.min(100, vis.coberturaAgenciasPercent) / 100) * circ;

  return (
    <div className="space-y-3">
      {/* KPI SCORECARDS ESPECIALIZADOS DE VISITAS A AGENCIAS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Total Visitas</span>
            <MapPin className="w-4 h-4 text-[#0078d4]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {vis.totalVisitas}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {vis.borradores} en borrador
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Cerradas</span>
            <CheckCircle2 className="w-4 h-4 text-[#107c10]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#107c10] dark:text-emerald-400">
            {vis.cerradas}
          </div>
          <div className="text-[10px] text-[#107c10]/80 font-medium mt-1">
            {vis.emitidas} emitidas
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Con PDF Firmado</span>
            <FileCheck2 className="w-4 h-4 text-[#8764b8]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#8764b8] dark:text-purple-400">
            {vis.conPdfFirmado}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Respaldo documental</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Cobertura Red</span>
            <Building2 className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {vis.coberturaAgenciasPercent}%
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {vis.agenciasVisitadas} agencias cubiertas
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Equipos Revisados</span>
            <Laptop className="w-4 h-4 text-[#d83b01]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#d83b01] dark:text-amber-400">
            {vis.equiposIntervenidos}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Atendidos en campo</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Hallazgos Campo</span>
            <AlertTriangle className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#ba1a1a] dark:text-rose-400">
            {vis.incidenciasEnCampo}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Incidencias en visita</div>
        </div>
      </div>

      {/* FILA 1: COBERTURA DE AGENCIAS (RING) + EMBUDO DE ESTADOS + ALCANCE DE INTERVENCIÓN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Ring Cobertura de Agencias */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Building2 className="w-4 h-4 text-[#0078d4]" />
              <span>Cobertura de Agencias</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
              {vis.agenciasVisitadas} / {metrics.moduloAgencias.totalAgencias}
            </span>
          </div>

          <div className="flex items-center justify-around py-2">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  className="text-[#f3f2f1] dark:text-[#292827]"
                  strokeWidth="9"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={r}
                  fill="none"
                  stroke="#0078d4"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={covOffset}
                />
              </svg>
              <span className="absolute text-xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                {vis.coberturaAgenciasPercent}%
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              {vis.porCategoriaTrabajo.map((cat) => (
                <div key={cat.categoria} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-[#605e5c] dark:text-[#a19f9d] font-medium">{cat.categoria}</span>
                  </span>
                  <span className="font-mono font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {cat.cantidad}
                  </span>
                </div>
              ))}
              <div className="pt-1 border-t border-[#edebe9] dark:border-[#2f3130] text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                Trabajos ejecutados ({vis.porCategoriaTrabajo.reduce((a, b) => a + b.cantidad, 0)})
              </div>
            </div>
          </div>
        </div>

        {/* Flujo / Embudo de Ciclo de Visitas */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <CheckCircle2 className="w-4 h-4 text-[#107c10]" />
              <span>Ciclo Documental de Visitas</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
              {vis.anuladas} anuladas
            </span>
          </div>

          <div className="space-y-2.5 py-1">
            {pipelineEtapas.map((etapa) => {
              const pct = vis.totalVisitas > 0 ? Math.round((etapa.count / vis.totalVisitas) * 100) : 0;
              return (
                <div key={etapa.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{etapa.label}</span>
                    <span className="font-mono font-bold text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                      {etapa.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(etapa.count > 0 ? 6 : 0, pct)}%`, backgroundColor: etapa.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alcance de Intervenciones */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Wrench className="w-4 h-4 text-[#8764b8]" />
              <span>Alcance de Intervenciones</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Módulos incluidos</span>
          </div>

          <div className="grid grid-cols-4 gap-2 items-end h-36 pt-2">
            {vis.porAlcance.map((item) => {
              const hPct = item.cantidad > 0 ? Math.max(14, Math.round((item.cantidad / maxAlcance) * 100)) : 6;
              return (
                <div key={item.tipo} className="flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-xs font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {item.cantidad}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${hPct}%`, backgroundColor: item.color }}
                      className="w-8 rounded-t-[4px]"
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-[#605e5c] dark:text-[#a19f9d] text-center leading-tight">
                    {item.tipo}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* FILA 2: PRODUCTIVIDAD EN CAMPO POR TÉCNICO Y TOP AGENCIAS VISITADAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Productividad Técnicos en Campo */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <UserCheck className="w-4 h-4 text-[#0078d4]" />
              <span>Despliegue por Técnico en Campo</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Cerradas vs Pendientes</span>
          </div>

          {vis.porTecnico.length > 0 ? (
            <div className="space-y-2.5">
              {vis.porTecnico.map((tec) => {
                const pctCerradas = tec.total > 0 ? Math.round((tec.cerradas / tec.total) * 100) : 0;
                return (
                  <div key={tec.tecnico} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{tec.tecnico}</span>
                      <span className="font-mono text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                        {tec.cerradas}/{tec.total} cerradas
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden flex">
                      <div style={{ width: `${pctCerradas}%` }} className="bg-[#107c10] h-full" />
                      <div style={{ width: `${100 - pctCerradas}%` }} className="bg-[#0078d4]/60 h-full" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin visitas registradas en el periodo
            </div>
          )}
        </div>

        {/* Top Agencias Visitadas */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <MapPin className="w-4 h-4 text-[#107c10]" />
              <span>Agencias con Mayor Cobertura</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Visitas y equipos</span>
          </div>

          {vis.topAgenciasVisitadas.length > 0 ? (
            <div className="space-y-2.5">
              {vis.topAgenciasVisitadas.map((ag) => {
                const pct = Math.max(8, Math.round((ag.visitas / maxAgenciaVis) * 100));
                return (
                  <div key={ag.agencia} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate pr-2">
                        {ag.agencia}
                      </span>
                      <span className="font-mono text-[11px] text-[#605e5c] dark:text-[#a19f9d] shrink-0">
                        {ag.visitas} visitas · {ag.equipos} eq.
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-[#0078d4] rounded-full" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin agencias visitadas en el periodo
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
