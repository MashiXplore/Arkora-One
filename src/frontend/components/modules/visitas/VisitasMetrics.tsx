// src/frontend/components/modules/visitas/VisitasMetrics.tsx
// Métricas visuales variadas del módulo Visitas a Agencias (Regla 11 AGENTS.md)
// Datos 100% reales desde /api/v1/visitas/metrics

'use client';

import { useVisitaMetrics } from '@/frontend/hooks/useVisitas';
import { StatsCard } from '@/frontend/components/ui';
import {
  Building2,
  FileCheck2,
  FileClock,
  Lock,
  CalendarRange,
  PieChart as PieIcon,
  Clock,
  Layers,
} from 'lucide-react';
import type { EstadoVisita } from '@/types/visita.types';

const estadoMeta: Record<EstadoVisita, { label: string; color: string; bg: string }> = {
  borrador: { label: 'Borrador', color: 'bg-amber-500', bg: 'text-amber-600 dark:text-amber-400' },
  emitido: { label: 'Emitido', color: 'bg-blue-500', bg: 'text-blue-600 dark:text-blue-400' },
  cerrado: { label: 'Cerrado', color: 'bg-emerald-500', bg: 'text-emerald-600 dark:text-emerald-400' },
  anulado: { label: 'Anulado', color: 'bg-rose-500', bg: 'text-rose-600 dark:text-rose-400' },
};

export function VisitasMetrics() {
  const { data, isLoading } = useVisitaMetrics();
  const metrics = data && 'data' in data ? data.data : null;

  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-[6px] bg-[#f4f3f2] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]"
          />
        ))}
      </div>
    );
  }

  // Donut cónico para composición por Tipo de Visita
  const tipoSlices = [
    { label: 'Mant. HW', count: metrics.porTipo.mantHardware, hex: '#0078d4', dot: 'bg-[#0078d4]' },
    { label: 'Act. SW', count: metrics.porTipo.actSoftware, hex: '#8764b8', dot: 'bg-[#8764b8]' },
    { label: 'Revisión', count: metrics.porTipo.revision, hex: '#d83b01', dot: 'bg-[#d83b01]' },
    { label: 'Incidencia', count: metrics.porTipo.incidencia, hex: '#107c10', dot: 'bg-[#107c10]' },
  ];
  const totalTipos = tipoSlices.reduce((acc, s) => acc + s.count, 0) || 1;
  let currentDeg = 0;
  const stops: string[] = [];
  for (const s of tipoSlices) {
    const deg = (s.count / totalTipos) * 360;
    if (deg > 0) {
      stops.push(`${s.hex} ${currentDeg}deg ${currentDeg + deg}deg`);
      currentDeg += deg;
    }
  }
  const donutGradient =
    stops.length > 0 ? `conic-gradient(${stops.join(', ')})` : 'conic-gradient(#edebe9 0deg 360deg)';

  const maxMes = Math.max(1, ...metrics.visitasPorMes.map((m) => m.total));
  const maxDias = Math.max(
    30,
    ...metrics.agenciasRezagadas.map((a) => (a.diasSinMant === null ? 90 : a.diasSinMant))
  );

  return (
    <div className="space-y-3">
      {/* KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard
          title="Total Informes Visita"
          value={metrics.total}
          icon={<Building2 className="w-5 h-5 text-[#0078d4]" />}
        />
        <StatsCard
          title="En Borrador"
          value={metrics.borradores}
          icon={<FileClock className="w-5 h-5 text-[#d83b01]" />}
        />
        <StatsCard
          title="Pendientes Firma (Emitidos)"
          value={metrics.emitidos}
          icon={<FileCheck2 className="w-5 h-5 text-[#8764b8]" />}
        />
        <StatsCard
          title="Cerrados Firmados"
          value={`${metrics.cerrados} (${metrics.tasaCierreFormal}%)`}
          icon={<Lock className="w-5 h-5 text-[#107c10]" />}
        />
      </div>

      {/* 4 familias de gráficos visuales */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
        {/* 1. Columnas Mensuales */}
        <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
              <CalendarRange className="w-3.5 h-3.5 text-[#0078d4]" />
              Visitas 6 Meses
            </span>
            <div className="flex items-center gap-2 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-[#0078d4]">
                <span className="w-2 h-2 rounded-[2px] bg-[#0078d4]" /> Total
              </span>
              <span className="flex items-center gap-1 text-[#107c10]">
                <span className="w-2 h-2 rounded-[2px] bg-[#107c10]" /> Cerradas
              </span>
            </div>
          </div>

          <div className="flex-1 flex items-end justify-between gap-1.5 pt-2 min-h-[104px]">
            {metrics.visitasPorMes.map((m) => {
              const hTotal = Math.round((m.total / maxMes) * 100);
              const hCer = Math.round((m.cerradas / maxMes) * 100);
              return (
                <div key={m.mes} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 h-20">
                    <div
                      className="w-2.5 rounded-t-[3px] bg-gradient-to-t from-[#0078d4] to-[#50a8f2] transition-all duration-500"
                      style={{ height: `${Math.max(m.total > 0 ? 14 : 4, hTotal)}%` }}
                      title={`Total: ${m.total}`}
                    />
                    <div
                      className="w-2.5 rounded-t-[3px] bg-gradient-to-t from-[#107c10] to-[#34c759] transition-all duration-500"
                      style={{ height: `${Math.max(m.cerradas > 0 ? 14 : 4, hCer)}%` }}
                      title={`Cerradas: ${m.cerradas}`}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                    {m.mes.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Donut por Tipo de Trabajo */}
        <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] p-3.5 flex items-center gap-3">
          <div
            className="relative w-22 h-22 rounded-full shrink-0 flex items-center justify-center"
            style={{ background: donutGradient }}
          >
            <div className="w-14 h-14 rounded-full bg-white dark:bg-[#1f2120] flex flex-col items-center justify-center shadow-inner">
              <PieIcon className="w-3.5 h-3.5 text-[#0078d4]" />
              <span className="text-xs font-black text-[#1a1c1c] dark:text-[#f1f0ef] leading-tight">
                {metrics.total}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-1 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d] mb-1">
              Por Tipo de Visita
            </div>
            {tipoSlices.map((s) => (
              <div
                key={s.label}
                className="flex items-center justify-between text-[11px] px-1.5 py-0.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726]"
              >
                <span className="flex items-center gap-1.5 text-[#404752] dark:text-[#c0c7d4] truncate">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                  {s.label}
                </span>
                <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
                  {s.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Barras Horizontales: Agencias con más días sin mantenimiento */}
        <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#d83b01]" />
              Días Sin Mantenimiento
            </span>
          </div>

          <div className="space-y-1.5">
            {metrics.agenciasRezagadas.length === 0 ? (
              <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                Sin agencias registradas
              </span>
            ) : (
              metrics.agenciasRezagadas.slice(0, 4).map((ag) => {
                const diasVal = ag.diasSinMant === null ? maxDias : ag.diasSinMant;
                const widthPct = Math.min(100, Math.max(12, Math.round((diasVal / maxDias) * 100)));
                const barClass =
                  ag.diasSinMant === null || ag.diasSinMant > 90
                    ? 'bg-[#ba1a1a]'
                    : ag.diasSinMant > 45
                    ? 'bg-[#d83b01]'
                    : 'bg-[#107c10]';
                return (
                  <div key={ag.agenciaId} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate pr-2">
                        {ag.agenciaNombre}
                      </span>
                      <span className="font-bold text-[#605e5c] dark:text-[#a19f9d] shrink-0 tabular-nums">
                        {ag.diasSinMant === null ? 'Sin registro' : `${ag.diasSinMant}d`}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#f4f3f2] dark:bg-[#252726] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barClass} transition-all duration-500`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 4. Flujo de Cierre Formal */}
        <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#8764b8]" />
              Flujo de Informes
            </span>
          </div>

          <div className="space-y-1.5">
            {metrics.porEstado.map((st) => {
              const meta = estadoMeta[st.estado];
              const pct = metrics.total > 0 ? Math.round((st.cantidad / metrics.total) * 100) : 0;
              return (
                <div key={st.estado} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-semibold ${meta.bg}`}>{meta.label}</span>
                    <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tabular-nums">
                      {st.cantidad} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#f4f3f2] dark:bg-[#252726] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${meta.color} transition-all duration-500`}
                      style={{ width: `${st.cantidad > 0 ? Math.max(8, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
