// src/frontend/components/modules/dashboard/views/GeneralDashboardView.tsx
// Vista General del Dashboard Maestro de Arkora TI con las 5 familias de gráficos
// Skill: react-modernization

'use client';

import React from 'react';
import { Cpu, MapPin, BookOpen, Smartphone, ArrowUpRight } from 'lucide-react';
import type { DashboardMetrics, DashboardModule } from '@/types/dashboard.types';

import { ScorecardKPIs } from '../charts/ScorecardKPIs';
import { DonutKPIChart } from '../charts/DonutKPIChart';
import { WaffleChart } from '../charts/WaffleChart';
import { GaugeChart } from '../charts/GaugeChart';
import { BulletChart } from '../charts/BulletChart';
import { RadarChart } from '../charts/RadarChart';
import { AreaTrendChart } from '../charts/AreaTrendChart';
import { FunnelChart } from '../charts/FunnelChart';
import { TopAgenciasBarChart } from '../charts/TopAgenciasBarChart';
import { StackedEquiposBarChart } from '../charts/StackedEquiposBarChart';
import { HeatmapIncidenciasChart } from '../charts/HeatmapIncidenciasChart';
import { TreemapChart } from '../charts/TreemapChart';
import { ScatterAntiguedadChart } from '../charts/ScatterAntiguedadChart';

interface GeneralDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
  onSelectModule?: (module: DashboardModule) => void;
}

export function GeneralDashboardView({
  metrics,
  isLoading = false,
  onSelectModule,
}: GeneralDashboardViewProps) {
  const { moduloAgenteArkora: ag, moduloVisitas: vis, moduloBitacora: bit, moduloAppMovil: app } = metrics;

  const specializedModules = [
    {
      id: 'agente_arkora' as DashboardModule,
      title: 'Agente Arkora',
      icon: Cpu,
      accent: '#0078d4',
      metric: `${ag.equiposMonitoreados}`,
      badge: `${ag.coberturaAgentePercent}% cob.`,
      detailLeft: `Cumplimiento: ${ag.cumplimientoPercent}%`,
      detailRight: `Nodos: ${ag.nodosOnline}/${ag.nodosTotal}`,
      progress: ag.cumplimientoPercent,
    },
    {
      id: 'visitas' as DashboardModule,
      title: 'Visitas a Agencias',
      icon: MapPin,
      accent: '#107c10',
      metric: `${vis.totalVisitas}`,
      badge: `${vis.coberturaAgenciasPercent}% red`,
      detailLeft: `Cerradas: ${vis.cerradas}`,
      detailRight: `Equipos: ${vis.equiposIntervenidos}`,
      progress: vis.coberturaAgenciasPercent,
    },
    {
      id: 'bitacora' as DashboardModule,
      title: 'Bitácora y Préstamos',
      icon: BookOpen,
      accent: '#d83b01',
      metric: `${bit.totalEventos}`,
      badge: bit.prestamosVencidos > 0 ? `${bit.prestamosVencidos} venc.` : `${bit.prestamosActivos} prést.`,
      detailLeft: `Laboratorio: ${bit.enLaboratorio}`,
      detailRight: `Préstamos: ${bit.prestamosActivos}`,
      progress:
        bit.totalEventos > 0
          ? Math.round((bit.devueltosFinalizados / bit.totalEventos) * 100)
          : 0,
    },
    {
      id: 'app_movil' as DashboardModule,
      title: 'App Móvil',
      icon: Smartphone,
      accent: '#8764b8',
      metric: `${app.dispositivosActivos}`,
      badge: app.versionActual,
      detailLeft: `Sesiones: ${app.sesionesActivas}`,
      detailRight: `Descargas: ${app.totalDescargas}`,
      progress: app.adopcionVersionActualPercent,
    },
  ];

  return (
    <div className="space-y-3">
      {/* BLOQUE 1: TARJETAS SCORECARDS KPI CON SPARKLINES */}
      <ScorecardKPIs kpis={metrics.kpis} isLoading={isLoading} />

      {/* BLOQUE 1B: PULSO DE MÓDULOS ESPECIALIZADOS (DRILL-DOWN DIRECTO) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {specializedModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectModule?.(mod.id)}
              className="text-left bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] hover:border-[#0078d4] dark:hover:border-[#0078d4] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" style={{ color: mod.accent }} />
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">
                    {mod.title}
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#605e5c] group-hover:text-[#0078d4] transition-colors shrink-0" />
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
                  {isLoading ? '...' : mod.metric}
                </span>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-[4px]"
                  style={{ backgroundColor: `${mod.accent}18`, color: mod.accent }}
                >
                  {mod.badge}
                </span>
              </div>

              <div className="mt-2 w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, Math.max(mod.progress > 0 ? 6 : 0, mod.progress))}%`, backgroundColor: mod.accent }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                <span>{mod.detailLeft}</span>
                <span>{mod.detailRight}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* BLOQUE 2: SALUD DEL PARQUE, ASIGNACIÓN, GAUGE Y BULLET */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <DonutKPIChart data={metrics.saludParque} />
        <WaffleChart data={metrics.asignacionStock} />
        <GaugeChart data={metrics.disponibilidadSlaGauge} />
        <BulletChart data={metrics.metaPreventivoBullet} />
      </div>

      {/* BLOQUE 3: ÁREA DE TENDENCIA, RADAR DE 6 EJES Y EMBUDO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-1">
          <AreaTrendChart data={metrics.tendenciaTemporal} />
        </div>
        <div className="lg:col-span-1">
          <RadarChart data={metrics.radarMadurez} />
        </div>
        <div className="lg:col-span-1">
          <FunnelChart data={metrics.funnelOrdenes} />
        </div>
      </div>

      {/* BLOQUE 4: COMPARACIÓN Y FLUJO (BARRAS H, APILADAS Y HEATMAP) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <TopAgenciasBarChart data={metrics.topAgenciasCriticas} />
        <StackedEquiposBarChart data={metrics.equiposPorTipoEstado} />
        <HeatmapIncidenciasChart data={metrics.heatmapIncidencias} />
      </div>

      {/* BLOQUE 5: INVENTARIO JERÁRQUICO Y DETECCIÓN DE OBSOLESCENCIA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TreemapChart data={metrics.treemapInventario} />
        <ScatterAntiguedadChart data={metrics.scatterAntiguedadFallas} />
      </div>
    </div>
  );
}
