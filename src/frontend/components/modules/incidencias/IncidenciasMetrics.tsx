// src/frontend/components/modules/incidencias/IncidenciasMetrics.tsx
// Sección de métricas visuales variadas para el módulo de Incidencias (Regla 11)
// Datos reales desde /api/v1/incidencias/metrics

'use client';

import { useIncidenciaMetrics } from '@/frontend/hooks/useIncidencias';
import { StatsCard } from '@/frontend/components/ui';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Wrench,
  Layers,
} from 'lucide-react';
import type { CategoriaIncidencia, SeveridadIncidencia } from '@/types/incidencia.types';

const categoriaMeta: Record<
  CategoriaIncidencia,
  { label: string; color: string; bg: string }
> = {
  hardware: { label: 'Hardware', color: 'bg-blue-500', bg: 'text-blue-600 dark:text-blue-400' },
  software: { label: 'Software', color: 'bg-violet-500', bg: 'text-violet-600 dark:text-violet-400' },
  red: { label: 'Red / Conectividad', color: 'bg-cyan-500', bg: 'text-cyan-600 dark:text-cyan-400' },
  periferico: { label: 'Periféricos', color: 'bg-amber-500', bg: 'text-amber-600 dark:text-amber-400' },
  usuario: { label: 'Usuario / Acceso', color: 'bg-emerald-500', bg: 'text-emerald-600 dark:text-emerald-400' },
  otro: { label: 'Otros', color: 'bg-rose-500', bg: 'text-rose-600 dark:text-rose-400' },
};

const severidadMeta: Record<
  SeveridadIncidencia,
  { label: string; hex: string; dot: string }
> = {
  baja: { label: 'Baja', hex: '#10b981', dot: 'bg-emerald-500' },
  media: { label: 'Media', hex: '#3b82f6', dot: 'bg-blue-500' },
  alta: { label: 'Alta', hex: '#f59e0b', dot: 'bg-amber-500' },
  critica: { label: 'Crítica', hex: '#f43f5e', dot: 'bg-rose-500' },
};

export function IncidenciasMetrics() {
  const { data, isLoading } = useIncidenciaMetrics();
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

  const totalCat = metrics.porCategoria.reduce((acc, c) => acc + c.cantidad, 0) || 1;
  const totalSev = metrics.porSeveridad.reduce((acc, s) => acc + s.cantidad, 0) || 1;

  // Construcción de gradiente conic para el anillo de severidad
  let currentDeg = 0;
  const sevOrder: SeveridadIncidencia[] = ['critica', 'alta', 'media', 'baja'];
  const sevStops: string[] = [];
  for (const sev of sevOrder) {
    const found = metrics.porSeveridad.find((s) => s.severidad === sev);
    const count = found?.cantidad ?? 0;
    const deg = (count / totalSev) * 360;
    if (deg > 0) {
      sevStops.push(`${severidadMeta[sev].hex} ${currentDeg}deg ${currentDeg + deg}deg`);
      currentDeg += deg;
    }
  }
  const donutGradient =
    sevStops.length > 0
      ? `conic-gradient(${sevStops.join(', ')})`
      : 'conic-gradient(#e2e8f0 0deg 360deg)';

  const maxTrend = Math.max(
    1,
    ...metrics.tendenciaMensual.map((t) => Math.max(t.cantidad, t.resueltas))
  );

  const tasaResolucion =
    metrics.total > 0
      ? Math.round(((metrics.resueltasOCerradas + metrics.escaladasOrden) / metrics.total) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* KPIs Principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard
          title="Total Incidencias"
          value={metrics.total}
          icon={<AlertTriangle className="w-5 h-5 text-blue-600" />}
        />
        <StatsCard
          title="Abiertas / Análisis"
          value={metrics.abiertas + metrics.enAnalisis}
          icon={<Clock className="w-5 h-5 text-amber-600" />}
        />
        <StatsCard
          title="Críticas y Altas Activas"
          value={metrics.criticasYAltasAbiertas}
          icon={<Flame className="w-5 h-5 text-rose-600" />}
        />
        <StatsCard
          title="Atendidas / Escaladas"
          value={`${tasaResolucion}%`}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        />
      </div>

      {/* Panel Gráfico Variado en 3 Bloques */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Bloque 1: Anillo de Composición por Severidad */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-4">
          <div className="relative w-24 h-24 rounded-full shrink-0 flex items-center justify-center" style={{ background: donutGradient }}>
            <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-900 flex flex-col items-center justify-center shadow-inner">
              <span className="text-base font-black text-slate-900 dark:text-slate-100 leading-none">
                {metrics.total}
              </span>
              <span className="text-[9px] font-semibold uppercase text-slate-400 mt-0.5">
                Registros
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Severidad de Fallas
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {sevOrder.map((sev) => {
                const count =
                  metrics.porSeveridad.find((s) => s.severidad === sev)?.cantidad ?? 0;
                const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
                return (
                  <div
                    key={sev}
                    className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${severidadMeta[sev].dot}`} />
                      {severidadMeta[sev].label}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {count} <span className="text-[9px] text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bloque 2: Barras Horizontales por Categoría */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              Distribución por Categoría
            </span>
            <span className="text-[10px] font-semibold text-slate-400">
              Escaladas a Orden: <strong className="text-violet-600 dark:text-violet-400">{metrics.escaladasOrden}</strong>
            </span>
          </div>

          <div className="space-y-1.5">
            {(Object.keys(categoriaMeta) as CategoriaIncidencia[]).map((cat) => {
              const count =
                metrics.porCategoria.find((c) => c.categoria === cat)?.cantidad ?? 0;
              const widthPct = Math.round((count / totalCat) * 100);
              return (
                <div key={cat} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-semibold ${categoriaMeta[cat].bg}`}>
                      {categoriaMeta[cat].label}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${categoriaMeta[cat].color}`}
                      style={{ width: `${Math.max(count > 0 ? 6 : 0, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bloque 3: Tendencia Mensual (Columnas Agrupadas Reportadas vs Atendidas) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-emerald-500" />
              Tendencia 6 Meses
            </span>
            <div className="flex items-center gap-2.5 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                <span className="w-2 h-2 rounded-xs bg-blue-500" /> Reportadas
              </span>
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" /> Atendidas
              </span>
            </div>
          </div>

          <div className="flex-1 flex items-end justify-between gap-2 pt-2 min-h-[96px]">
            {metrics.tendenciaMensual.map((mesItem) => {
              const hTotal = Math.round((mesItem.cantidad / maxTrend) * 100);
              const hRes = Math.round((mesItem.resueltas / maxTrend) * 100);
              return (
                <div key={mesItem.mes} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-20">
                    <div
                      className="w-3 rounded-t-md bg-gradient-to-t from-blue-600 to-sky-400 transition-all duration-500"
                      style={{ height: `${Math.max(mesItem.cantidad > 0 ? 12 : 4, hTotal)}%` }}
                      title={`Reportadas: ${mesItem.cantidad}`}
                    />
                    <div
                      className="w-3 rounded-t-md bg-gradient-to-t from-emerald-600 to-teal-400 transition-all duration-500"
                      style={{ height: `${Math.max(mesItem.resueltas > 0 ? 12 : 4, hRes)}%` }}
                      title={`Atendidas: ${mesItem.resueltas}`}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    {mesItem.mes}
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
