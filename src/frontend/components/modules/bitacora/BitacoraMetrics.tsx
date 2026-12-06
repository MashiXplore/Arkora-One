// src/frontend/components/modules/bitacora/BitacoraMetrics.tsx
// Métricas visuales variadas para el módulo de Bitácora Técnica (Regla 11)
// Datos reales desde /api/v1/bitacora/metrics

'use client';

import { useBitacoraMetrics } from '@/frontend/hooks/useBitacora';
import { StatsCard } from '@/frontend/components/ui';
import {
  BookOpen,
  ArrowLeftRight,
  FlaskConical,
  HandHelping,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import type { TipoEventoBitacora } from '@/types/bitacora.types';

const tipoMeta: Record<
  TipoEventoBitacora,
  { label: string; bar: string; badge: string }
> = {
  recepcion_tecnico: {
    label: 'Recepción a Técnico',
    bar: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
  },
  laboratorio: {
    label: 'En Laboratorio',
    bar: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
  },
  prestamo: {
    label: 'Préstamo Temporal',
    bar: 'bg-violet-500',
    badge: 'text-violet-600 dark:text-violet-400',
  },
  trasvase_pieza: {
    label: 'Trasvase de Pieza',
    bar: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400',
  },
  cambio_repuesto: {
    label: 'Cambio de Repuesto',
    bar: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
  },
  observacion: {
    label: 'Observación Técnica',
    bar: 'bg-cyan-500',
    badge: 'text-cyan-600 dark:text-cyan-400',
  },
};

export function BitacoraMetrics() {
  const { data, isLoading } = useBitacoraMetrics();
  const metrics = data && 'data' in data ? data.data : null;

  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800"
          />
        ))}
      </div>
    );
  }

  const totalTipos = metrics.porTipoEvento.reduce((acc, t) => acc + t.cantidad, 0) || 1;
  const totalPrestamos = metrics.prestamosActivos + metrics.prestamosDevueltos;
  const pctDevueltos =
    totalPrestamos > 0 ? Math.round((metrics.prestamosDevueltos / totalPrestamos) * 100) : 0;

  const maxDia = Math.max(1, ...metrics.actividadReciente7Dias.map((d) => d.cantidad));

  return (
    <div className="space-y-3">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard
          title="Registros en Bitácora"
          value={metrics.total}
          icon={<BookOpen className="w-5 h-5 text-blue-600" />}
        />
        <StatsCard
          title="Préstamos Vigentes"
          value={metrics.prestamosActivos}
          icon={<HandHelping className="w-5 h-5 text-indigo-600" />}
        />
        <StatsCard
          title="En Laboratorio TI"
          value={metrics.enLaboratorio}
          icon={<FlaskConical className="w-5 h-5 text-amber-600" />}
        />
        <StatsCard
          title="Trasvases de Piezas"
          value={metrics.trasvasesPieza}
          icon={<ArrowLeftRight className="w-5 h-5 text-purple-600" />}
        />
      </div>

      {/* Gráficos Variados */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Bloque 1: Barra Apilada de Flujos + Leyenda */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Composición de Movimientos
            </span>
            <span className="text-[10px] font-semibold text-slate-400">
              Recepciones: <strong className="text-blue-600 dark:text-blue-400">{metrics.recepcionesTecnico}</strong>
            </span>
          </div>

          {/* Barra segmentada proporcional */}
          <div className="h-4 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5 mb-2.5">
            {(Object.keys(tipoMeta) as TipoEventoBitacora[]).map((tipo) => {
              const count =
                metrics.porTipoEvento.find((t) => t.tipo_evento === tipo)?.cantidad ?? 0;
              if (count === 0) return null;
              const pct = (count / totalTipos) * 100;
              return (
                <div
                  key={tipo}
                  className={`${tipoMeta[tipo].bar} h-full transition-all duration-500`}
                  style={{ width: `${pct}%` }}
                  title={`${tipoMeta[tipo].label}: ${count}`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(tipoMeta) as TipoEventoBitacora[]).map((tipo) => {
              const count =
                metrics.porTipoEvento.find((t) => t.tipo_evento === tipo)?.cantidad ?? 0;
              return (
                <div
                  key={tipo}
                  className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-[10.5px]"
                >
                  <span className={`font-semibold truncate ${tipoMeta[tipo].badge}`}>
                    {tipoMeta[tipo].label}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums ml-1">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bloque 2: Cumplimiento de Retorno de Préstamos y Estados */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Retorno de Préstamos
            </span>
            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
              {pctDevueltos}%
            </span>
          </div>

          <div className="space-y-2">
            <div className="h-3 w-full rounded-full bg-violet-100 dark:bg-violet-950/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${pctDevueltos}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2 rounded-lg bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/50">
                <div className="text-sm font-black text-violet-700 dark:text-violet-300">
                  {metrics.prestamosActivos}
                </div>
                <div className="text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                  En Préstamo
                </div>
              </div>
              <div className="p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/50">
                <div className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                  {metrics.prestamosDevueltos}
                </div>
                <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Devueltos
                </div>
              </div>
              <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/50">
                <div className="text-sm font-black text-amber-700 dark:text-amber-300">
                  {metrics.enLaboratorio}
                </div>
                <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  En Lab.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bloque 3: Pulso de Actividad 7 Días */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-500" />
              Movimientos Últimos 7 Días
            </span>
          </div>

          <div className="flex-1 flex items-end justify-between gap-1.5 pt-2 min-h-[96px]">
            {metrics.actividadReciente7Dias.map((day) => {
              const hPct = Math.round((day.cantidad / maxDia) * 100);
              return (
                <div
                  key={day.fecha}
                  className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                >
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                    {day.cantidad}
                  </span>
                  <div className="w-full max-w-[22px] h-16 flex items-end">
                    <div
                      className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 via-blue-500 to-cyan-400 transition-all duration-500"
                      style={{ height: `${Math.max(day.cantidad > 0 ? 15 : 6, hPct)}%` }}
                    />
                  </div>
                  <span className="text-[9.5px] font-semibold text-slate-400 truncate max-w-full">
                    {day.fecha}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
