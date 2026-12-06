// src/frontend/components/modules/dashboard/charts/ScorecardKPIs.tsx
// Tarjetas Scorecards KPI Ejecutivas con Sparklines y porcentaje de variación
// Skill: react-modernization

'use client';

import React from 'react';
import {
  Laptop,
  ShieldCheck,
  Wrench,
  Clock,
  UserCheck,
  FileCheck2,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface ScorecardKPIsProps {
  kpis: DashboardMetrics['kpis'];
  isLoading?: boolean;
}

// Generador de sparkline SVG compacto
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 64;
  const height = 20;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function ScorecardKPIs({ kpis, isLoading = false }: ScorecardKPIsProps) {
  const cards = [
    {
      title: 'Total Equipos TI',
      value: kpis.totalEquipos.value,
      change: kpis.totalEquipos.changePercent,
      trend: kpis.totalEquipos.trend,
      sparkline: kpis.totalEquipos.sparkline,
      sparkColor: '#3b82f6',
      icon: <Laptop className="w-4 h-4 text-blue-500" />,
      badgeBg: 'bg-blue-50 dark:bg-blue-950/50',
      subtitle: 'Inventario global',
    },
    {
      title: 'Disponibilidad SLA',
      value: kpis.disponibilidadSLA.value,
      change: kpis.disponibilidadSLA.changePercent,
      trend: kpis.disponibilidadSLA.trend,
      sparkline: kpis.disponibilidadSLA.sparkline,
      sparkColor: '#10b981',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />,
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50',
      subtitle: 'Infraestructura activa',
    },
    {
      title: 'Órdenes en Taller',
      value: kpis.ordenesActivas.value,
      change: kpis.ordenesActivas.changePercent,
      trend: kpis.ordenesActivas.trend,
      sparkline: kpis.ordenesActivas.sparkline,
      sparkColor: '#f59e0b',
      icon: <Wrench className="w-4 h-4 text-amber-500" />,
      badgeBg: 'bg-amber-50 dark:bg-amber-950/50',
      subtitle: 'En proceso / creadas',
    },
    {
      title: 'MTTR Promedio',
      value: kpis.mttrPromedioHoras.value,
      change: kpis.mttrPromedioHoras.changePercent,
      trend: kpis.mttrPromedioHoras.trend,
      sparkline: kpis.mttrPromedioHoras.sparkline,
      sparkColor: '#8b5cf6',
      icon: <Clock className="w-4 h-4 text-purple-500" />,
      badgeBg: 'bg-purple-50 dark:bg-purple-950/50',
      subtitle: 'Tiempo de resolución',
    },
    {
      title: 'Tasa de Asignación',
      value: kpis.tasaAsignacion.value,
      change: kpis.tasaAsignacion.changePercent,
      trend: kpis.tasaAsignacion.trend,
      sparkline: kpis.tasaAsignacion.sparkline,
      sparkColor: '#06b6d4',
      icon: <UserCheck className="w-4 h-4 text-cyan-500" />,
      badgeBg: 'bg-cyan-50 dark:bg-cyan-950/50',
      subtitle: 'En manos de personal',
    },
    {
      title: 'Cobertura Informes',
      value: kpis.coberturaInformes.value,
      change: kpis.coberturaInformes.changePercent,
      trend: kpis.coberturaInformes.trend,
      sparkline: kpis.coberturaInformes.sparkline,
      sparkColor: '#ec4899',
      icon: <FileCheck2 className="w-4 h-4 text-pink-500" />,
      badgeBg: 'bg-pink-50 dark:bg-pink-950/50',
      subtitle: 'Dictamen documentado',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
      {cards.map((card, idx) => {
        const isPositive = card.change && card.change > 0;
        const isNegative = card.change && card.change < 0;

        return (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            {/* Header: Título e Icono */}
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                {card.title}
              </span>
              <div className={`p-1.5 rounded-lg ${card.badgeBg}`}>
                {card.icon}
              </div>
            </div>

            {/* Valor Principal */}
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                {isLoading ? '...' : card.value}
              </span>
              <Sparkline data={card.sparkline} color={card.sparkColor} />
            </div>

            {/* Footer: Variación vs periodo anterior */}
            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800/60 pt-1.5">
              <span className="truncate">{card.subtitle}</span>
              {card.change !== undefined && card.change !== 0 ? (
                <span
                  className={`flex items-center font-bold ${
                    isPositive ? 'text-emerald-500' : isNegative ? 'text-rose-500' : 'text-slate-400'
                  }`}
                >
                  {isPositive && <TrendingUp className="w-3 h-3 mr-0.5 inline" />}
                  {isNegative && <TrendingDown className="w-3 h-3 mr-0.5 inline" />}
                  {isPositive ? `+${card.change}%` : `${card.change}%`}
                </span>
              ) : (
                <span className="text-slate-400 flex items-center">
                  <Minus className="w-2.5 h-2.5 mr-0.5" /> 0%
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
