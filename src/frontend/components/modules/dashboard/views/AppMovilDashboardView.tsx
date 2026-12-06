// src/frontend/components/modules/dashboard/views/AppMovilDashboardView.tsx
// Vista Especializada de Métricas del Módulo App Móvil (Dispositivos, Versiones y Sesiones)
// Skill: react-modernization, enterprise-ui-design

'use client';

import React from 'react';
import {
  Smartphone,
  ShieldCheck,
  ShieldOff,
  Download,
  Users,
  Radio,
  Cpu,
  Layers,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface AppMovilDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function AppMovilDashboardView({ metrics }: AppMovilDashboardViewProps) {
  const app = metrics.moduloAppMovil;
  const maxAndroid = Math.max(1, ...app.porAndroidVersion.map((a) => a.cantidad));
  const maxModelo = Math.max(1, ...app.topModelos.map((m) => m.cantidad));
  const maxDescargas = Math.max(1, ...app.versionesHistorial.map((v) => v.descargas));

  const r = 38;
  const circ = 2 * Math.PI * r;
  const adopOffset = circ - (Math.min(100, app.adopcionVersionActualPercent) / 100) * circ;

  return (
    <div className="space-y-3">
      {/* KPI SCORECARDS ESPECIALIZADOS DE APP MÓVIL */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Dispositivos</span>
            <Smartphone className="w-4 h-4 text-[#0078d4]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {app.dispositivosActivos}
          </div>
          <div className="text-[10px] text-[#0078d4] font-medium mt-1">
            de {app.dispositivosTotal} vinculados
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Sesiones Activas</span>
            <Radio className="w-4 h-4 text-[#107c10]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#107c10] dark:text-emerald-400">
            {app.sesionesActivas}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Tokens vigentes</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Versión Vigente</span>
            <ShieldCheck className="w-4 h-4 text-[#8764b8]" />
          </div>
          <div className="mt-1 text-xl font-black text-[#8764b8] dark:text-purple-400 truncate">
            {app.versionActual}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {app.adopcionVersionActualPercent}% adopción
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Descargas APK</span>
            <Download className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {app.totalDescargas}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Acumulado histórico</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Usuarios Móvil</span>
            <Users className="w-4 h-4 text-[#d83b01]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#d83b01] dark:text-amber-400">
            {app.usuariosMovilesUnicos}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Técnicos operando</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Revocados</span>
            <ShieldOff className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#ba1a1a] dark:text-rose-400">
            {app.dispositivosRevocados}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Accesos bloqueados</div>
        </div>
      </div>

      {/* FILA 1: ADOPCIÓN DE VERSIÓN + VERSIONES ANDROID + DESCARGAS POR VERSIÓN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Anillo de Adopción de Versión */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <ShieldCheck className="w-4 h-4 text-[#8764b8]" />
              <span>Adopción de Versión Actual</span>
            </div>
            <span className="text-[10px] font-mono text-[#8764b8] font-bold">{app.versionActual}</span>
          </div>

          <div className="flex items-center justify-center py-2">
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
                  stroke="#8764b8"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={adopOffset}
                />
              </svg>
              <span className="absolute text-xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                {app.adopcionVersionActualPercent}%
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#edebe9] dark:border-[#2f3130] text-[#605e5c] dark:text-[#a19f9d]">
            <span>Activos: {app.dispositivosActivos}</span>
            <span>Revocados: {app.dispositivosRevocados}</span>
          </div>
        </div>

        {/* Distribución por Versión Android */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Layers className="w-4 h-4 text-[#107c10]" />
              <span>Versiones de Android</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Dispositivos activos</span>
          </div>

          {app.porAndroidVersion.length > 0 ? (
            <div className="space-y-2.5 py-1">
              {app.porAndroidVersion.map((av) => {
                const pct = Math.max(8, Math.round((av.cantidad / maxAndroid) * 100));
                return (
                  <div key={av.version} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{av.version}</span>
                      <span className="font-mono font-bold text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                        {av.cantidad} eq.
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: av.color }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin dispositivos Android vinculados
            </div>
          )}
        </div>

        {/* Descargas por Release APK */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Download className="w-4 h-4 text-[#0078d4]" />
              <span>Descargas por Versión APK</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Últimos releases</span>
          </div>

          {app.versionesHistorial.length > 0 ? (
            <div className="grid grid-cols-6 gap-1.5 items-end h-36 pt-2">
              {app.versionesHistorial.map((ver) => {
                const hPct = ver.descargas > 0 ? Math.max(14, Math.round((ver.descargas / maxDescargas) * 100)) : 8;
                return (
                  <div key={ver.version} className="flex flex-col items-center justify-end h-full gap-1">
                    <span className="text-[11px] font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                      {ver.descargas}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        style={{ height: `${hPct}%` }}
                        className={`w-6 rounded-t-[4px] ${ver.activa ? 'bg-[#0078d4]' : 'bg-[#8764b8]/60'}`}
                        title={`v${ver.version}: ${ver.descargas} descargas`}
                      />
                    </div>
                    <span className="text-[9px] font-mono text-[#605e5c] dark:text-[#a19f9d] truncate max-w-full">
                      {ver.version}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Sin versiones APK publicadas
            </div>
          )}
        </div>
      </div>

      {/* FILA 2: TOP MODELOS DE DISPOSITIVOS MÓVILES */}
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            <Cpu className="w-4 h-4 text-[#0078d4]" />
            <span>Modelos de Dispositivos Enlazados</span>
          </div>
          <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Hardware móvil activo</span>
        </div>

        {app.topModelos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {app.topModelos.map((mod) => {
              const pct = Math.max(10, Math.round((mod.cantidad / maxModelo) * 100));
              return (
                <div key={mod.modelo} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate pr-2">
                      {mod.modelo}
                    </span>
                    <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff] shrink-0">
                      {mod.cantidad}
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
            Sin modelos móviles registrados
          </div>
        )}
      </div>
    </div>
  );
}
