// src/frontend/components/modules/ordenes/OrdenesMetrics.tsx
// Métricas consolidadas del módulo unificado: Servicio Técnico + Custodia + Bitácora Interna
// Skill: react-modernization, enterprise-ui-design

'use client';

import {
  Wrench,
  Clock,
  ClipboardCheck,
  BookOpen,
} from 'lucide-react';
import { useOrdenUnifiedMetrics } from '@/frontend/hooks/useOrdenes';
import type { OrdenUnifiedMetrics } from '@/types/orden.types';

export function OrdenesMetrics() {
  const { data, isLoading } = useOrdenUnifiedMetrics();

  const metrics: OrdenUnifiedMetrics =
    data && 'success' in data && data.success && data.data
      ? data.data
      : {
          totalOperaciones: 0,
          totalServicios: 0,
          serviciosAbiertos: 0,
          serviciosResueltos: 0,
          conInforme: 0,
          equiposAsignados: 0,
          equiposDisponibles: 0,
          totalBitacora: 0,
          prestamosActivos: 0,
          enLaboratorio: 0,
          trasvasesPieza: 0,
          byCategoria: { servicio: 0, asignacion: 0, bitacora: 0 },
          byFlujo: [],
          byPrioridad: [],
          byTecnico: [],
        };

  const totalOps = metrics.totalOperaciones || 0;
  const pctResueltos =
    metrics.totalServicios > 0
      ? Math.round((metrics.serviciosResueltos / metrics.totalServicios) * 100)
      : 0;

  // Donut SVG (r=36, circunferencia = 226.19)
  const circumference = 2 * Math.PI * 36;
  const pServicio = totalOps > 0 ? (metrics.byCategoria.servicio / totalOps) * circumference : 0;
  const pAsignacion =
    totalOps > 0 ? (metrics.byCategoria.asignacion / totalOps) * circumference : 0;
  const pBitacora = totalOps > 0 ? (metrics.byCategoria.bitacora / totalOps) * circumference : 0;

  const maxFlujo = Math.max(...metrics.byFlujo.map((f) => f.count), 1);

  return (
    <div className="space-y-2.5">
      {/* Fila 1: 4 KPIs consolidados */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
              Operaciones Totales
            </span>
            <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/50 flex items-center justify-center text-[#0078d4] dark:text-[#a3c9ff]">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
              {isLoading ? '—' : totalOps}
            </span>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {metrics.conInforme} informes
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
              Servicios en Atención
            </span>
            <div className="w-7 h-7 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/50 flex items-center justify-center text-[#d83b01] dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#d83b01] dark:text-amber-400 tabular-nums">
              {isLoading ? '—' : metrics.serviciosAbiertos}
            </span>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {pctResueltos}% resueltas ({metrics.totalServicios})
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
              Equipos en Custodia
            </span>
            <div className="w-7 h-7 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/50 flex items-center justify-center text-[#107c10] dark:text-emerald-400">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#107c10] dark:text-emerald-400 tabular-nums">
              {isLoading ? '—' : metrics.equiposAsignados}
            </span>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {metrics.equiposDisponibles} en almacén
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
              Bitácora Interna
            </span>
            <div className="w-7 h-7 rounded-[4px] bg-[#f5f0fa] dark:bg-purple-950/50 flex items-center justify-center text-[#8764b8] dark:text-purple-400">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#8764b8] dark:text-purple-400 tabular-nums">
              {isLoading ? '—' : metrics.totalBitacora}
            </span>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
              {metrics.prestamosActivos} prést. · {metrics.enLaboratorio} lab.
            </span>
          </div>
        </div>
      </div>

      {/* Fila 2: 3 Gráficos compactos variados */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Gráfico 1: Donut de Composición de Operaciones */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Composición de Operaciones
            </span>
            <span className="text-[11px] text-[#605e5c] font-mono">{totalOps}</span>
          </div>

          <div className="flex items-center justify-center gap-4 py-1">
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  strokeWidth="8"
                  className="stroke-[#f4f3f2] dark:stroke-[#2f3130]"
                  fill="none"
                />
                {totalOps > 0 && (
                  <>
                    <circle
                      cx="44"
                      cy="44"
                      r="36"
                      strokeWidth="8"
                      strokeDasharray={`${pServicio} ${circumference}`}
                      strokeDashoffset="0"
                      stroke="#0078d4"
                      fill="none"
                    />
                    <circle
                      cx="44"
                      cy="44"
                      r="36"
                      strokeWidth="8"
                      strokeDasharray={`${pAsignacion} ${circumference}`}
                      strokeDashoffset={`${-pServicio}`}
                      stroke="#107c10"
                      fill="none"
                    />
                    <circle
                      cx="44"
                      cy="44"
                      r="36"
                      strokeWidth="8"
                      strokeDasharray={`${pBitacora} ${circumference}`}
                      strokeDashoffset={`${-(pServicio + pAsignacion)}`}
                      stroke="#8764b8"
                      fill="none"
                    />
                  </>
                )}
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                  {totalOps}
                </span>
                <span className="text-[9px] text-[#605e5c]">total</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0078d4] shrink-0" />
                  <span className="text-[#404752] dark:text-[#c0c7d4] truncate">Servicios</span>
                </div>
                <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
                  {metrics.byCategoria.servicio}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#107c10] shrink-0" />
                  <span className="text-[#404752] dark:text-[#c0c7d4] truncate">Custodia</span>
                </div>
                <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
                  {metrics.byCategoria.asignacion}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8764b8] shrink-0" />
                  <span className="text-[#404752] dark:text-[#c0c7d4] truncate">Bitácora</span>
                </div>
                <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
                  {metrics.byCategoria.bitacora}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Gráfico 2: Barras Horizontales por Flujo (8px rounded-full) */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Distribución por Flujo
            </span>
            <span className="text-[10.5px] font-semibold text-[#0078d4]">
              {metrics.trasvasesPieza} trasvases
            </span>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-around">
            {metrics.byFlujo.map((flujo) => {
              const pct = Math.round((flujo.count / maxFlujo) * 100);
              return (
                <div key={flujo.name} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#404752] dark:text-[#c0c7d4] font-medium truncate">
                      {flujo.name}
                    </span>
                    <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums ml-2">
                      {flujo.count}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#f4f3f2] dark:bg-[#2f3130] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(flujo.count > 0 ? 8 : 0, pct)}%`,
                        backgroundColor: flujo.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráfico 3: Prioridad & Carga por Técnico */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Prioridad & Carga Técnica
            </span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {(['urgente', 'alta', 'media', 'baja'] as const).map((prio) => {
                const count = metrics.byPrioridad.find((p) => p.name === prio)?.count || 0;
                const colors = {
                  urgente:
                    'text-[#ba1a1a] bg-[#fde7e9] border-[#f1aeb5] dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
                  alta: 'text-[#d83b01] bg-[#fff4ce] border-[#f5d08a] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
                  media:
                    'text-[#0078d4] bg-[#eff6fc] border-[#c7e0f4] dark:bg-[#002e5a]/40 dark:text-[#a3c9ff] dark:border-[#004883]',
                  baja: 'text-[#605e5c] bg-[#f4f3f2] border-[#edebe9] dark:bg-[#252726] dark:text-[#a19f9d] dark:border-[#2f3130]',
                }[prio];

                return (
                  <div key={prio} className={`p-1.5 rounded-[4px] border ${colors}`}>
                    <div className="text-xs font-bold tabular-nums">{count}</div>
                    <div className="text-[9px] uppercase font-semibold truncate">{prio}</div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#edebe9] dark:border-[#2f3130]">
              <span className="text-[10px] uppercase font-bold text-[#605e5c] tracking-wider block mb-1">
                Carga por Técnico
              </span>
              <div className="flex flex-wrap gap-1.5">
                {metrics.byTecnico.length > 0 ? (
                  metrics.byTecnico.slice(0, 6).map((tec) => (
                    <div
                      key={tec.id}
                      className="px-2 py-0.5 rounded-[4px] text-[11px] bg-[#f4f3f2] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] font-medium flex items-center gap-1.5 border border-[#edebe9] dark:border-[#2f3130]"
                    >
                      <span className="truncate max-w-[95px]">{tec.name}</span>
                      <span className="px-1 rounded-[3px] bg-[#0078d4] text-white font-bold text-[9.5px] tabular-nums">
                        {tec.count}
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-[11px] text-[#605e5c]">Sin técnicos asignados</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
