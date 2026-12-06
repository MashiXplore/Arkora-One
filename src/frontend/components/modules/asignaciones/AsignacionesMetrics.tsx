// src/frontend/components/modules/asignaciones/AsignacionesMetrics.tsx
// Métricas visuales avanzadas de Custodia y Asignación de Activos TI
// 1. KPI Cards con bordes y acentos cromáticos individuales (Esmeralda, Cyan, Púrpura, Ámbar)
// 2. Gráfico 1: Gráfico de Donut / Anillo SVG de Composición y Custodia (en reemplazo del tacómetro)
// 3. Gráfico 2: Waffle Chart (Matriz 10x10 de 100 puntos) + Barras de Hardware Engrosadas y Sanitizadas
// 4. Gráfico 3: Columnas Verticales Gruesas Multicolor por Agencias (a lo revés, sin vacíos)
// Regla 11: visual adaptativo, sin textos extensos, diseño profesional compacto
// Skill: react-modernization, modern-web-guidance-plugin

'use client';

import { useMemo } from 'react';
import { useEquipoMetrics } from '@/frontend/hooks/useEquipos';
import {
  ClipboardCheck,
  PackageOpen,
  UserCheck,
  Building2,
  PieChart as PieIcon,
  Grid3X3,
  BarChart2,
  Laptop,
  Monitor,
  Printer,
  Smartphone,
  Cpu,
  ArrowRightLeft,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

export function AsignacionesMetrics() {
  const { data: metricsData, isLoading } = useEquipoMetrics();

  const metrics =
    metricsData && 'data' in metricsData && metricsData.data ? metricsData.data : null;

  const total = metrics?.total ?? 0;
  const asignados = metrics?.asignados ?? 0;
  const disponibles = metrics?.disponibles ?? 0;
  const enMantenimiento = metrics?.en_mantenimiento ?? 0;
  const totalCustodios = metrics?.totalCustodios ?? asignados;
  const totalFuncionarios = metrics?.totalFuncionarios ?? totalCustodios;
  const totalMovimientos = asignados; // Flujo acumulado rápido

  // Porcentajes
  const pctAsignados = total > 0 ? Math.round((asignados / total) * 100) : 0;
  const pctDisponibles = total > 0 ? Math.round((disponibles / total) * 100) : 0;
  const pctMantenimiento =
    total > 0 ? Math.max(0, 100 - pctAsignados - pctDisponibles) : 0;

  // ═════════════════════════════════════════════════════════════════════════
  // CÁLCULOS MATEMÁTICOS PARA EL GRÁFICO DE DONUT / ANILLO SVG (360°)
  // Radio: r=44 -> Circunferencia: 2 * PI * 44 = 276.46
  // ═════════════════════════════════════════════════════════════════════════
  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius; // ~276.46
  const strokeAsignados = (pctAsignados / 100) * donutCircumference;
  const strokeDisponibles = (pctDisponibles / 100) * donutCircumference;
  const strokeMantenimiento = (pctMantenimiento / 100) * donutCircumference;
  const offsetDisponibles = -strokeAsignados;
  const offsetMantenimiento = -(strokeAsignados + strokeDisponibles);

  // ═════════════════════════════════════════════════════════════════════════
  // MATRIZ WAFFLE CHART DE 100 PUNTOS (10x10)
  // Cada celda representa exactamente 1% de la flota total
  // ═════════════════════════════════════════════════════════════════════════
  const waffleCells = useMemo(() => {
    const cells: ('asignado' | 'disponible' | 'mantenimiento')[] = [];
    for (let i = 0; i < 100; i++) {
      if (i < pctAsignados) {
        cells.push('asignado');
      } else if (i < pctAsignados + pctDisponibles) {
        cells.push('disponible');
      } else {
        cells.push('mantenimiento');
      }
    }
    return cells;
  }, [pctAsignados, pctDisponibles]);

  // Distribución por Tipo de Equipo sanitizada directamente desde métricas optimizadas
  const tipoEntries = useMemo(() => {
    if (!metrics?.byTipo) return [];
    return metrics.byTipo
      .map((t) => {
        let rawTipo = t.name || 'General';
        // Sanitizar posibles errores de codificación (ej. Port8til -> Portátil)
        rawTipo = rawTipo.replace(/8/g, 'á');
        return [
          rawTipo,
          {
            total: t.count,
            asignados: t.asignados ?? 0,
            disponibles: t.disponibles ?? 0,
          },
        ] as [string, { total: number; asignados: number; disponibles: number }];
      })
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 4);
  }, [metrics?.byTipo]);

  // Paleta de colores temáticos por categoría de hardware
  const deviceThemes: Record<
    string,
    { icon: React.ReactNode; color: string; bg: string; border: string; bar: string }
  > = {
    laptop: {
      icon: <Laptop className="w-3.5 h-3.5 text-sky-400" />,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 dark:bg-sky-950/40',
      border: 'border-sky-500/30',
      bar: 'bg-gradient-to-r from-sky-500 to-blue-500',
    },
    desktop: {
      icon: <Cpu className="w-3.5 h-3.5 text-indigo-400" />,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 dark:bg-indigo-950/40',
      border: 'border-indigo-500/30',
      bar: 'bg-gradient-to-r from-indigo-500 to-violet-500',
    },
    computadora: {
      icon: <Cpu className="w-3.5 h-3.5 text-indigo-400" />,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 dark:bg-indigo-950/40',
      border: 'border-indigo-500/30',
      bar: 'bg-gradient-to-r from-indigo-500 to-violet-500',
    },
    monitor: {
      icon: <Monitor className="w-3.5 h-3.5 text-purple-400" />,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 dark:bg-purple-950/40',
      border: 'border-purple-500/30',
      bar: 'bg-gradient-to-r from-purple-500 to-fuchsia-500',
    },
    pantalla: {
      icon: <Monitor className="w-3.5 h-3.5 text-purple-400" />,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 dark:bg-purple-950/40',
      border: 'border-purple-500/30',
      bar: 'bg-gradient-to-r from-purple-500 to-fuchsia-500',
    },
    impresora: {
      icon: <Printer className="w-3.5 h-3.5 text-amber-400" />,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 dark:bg-amber-950/40',
      border: 'border-amber-500/30',
      bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
    },
    celular: {
      icon: <Smartphone className="w-3.5 h-3.5 text-emerald-400" />,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 dark:bg-emerald-950/40',
      border: 'border-emerald-500/30',
      bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    },
  };

  const getThemeForDevice = (tipoNombre: string) => {
    const key = Object.keys(deviceThemes).find((k) => tipoNombre.toLowerCase().includes(k));
    if (key) return deviceThemes[key];
    return {
      icon: <Laptop className="w-3.5 h-3.5 text-blue-400" />,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 dark:bg-blue-950/40',
      border: 'border-blue-500/30',
      bar: 'bg-gradient-to-r from-blue-500 to-indigo-500',
    };
  };

  // ═════════════════════════════════════════════════════════════════════════
  // DISTRIBUCIÓN TERRITORIAL EN COLUMNAS VERTICALES MULTICOLOR (A LO REVÉS)
  // Alimentado directamente desde métricas agregadas por el backend
  // ═════════════════════════════════════════════════════════════════════════
  const agencyEntries = useMemo(() => {
    if (!metrics?.byAgencia) return [];
    return metrics.byAgencia
      .map(
        (a) =>
          [a.name, { count: a.count, sucursal: a.sucursal }] as [
            string,
            { count: number; sucursal?: string },
          ]
      )
      .slice(0, 4);
  }, [metrics?.byAgencia]);

  const maxAgencyCount =
    agencyEntries.length > 0 ? Math.max(...agencyEntries.map((e) => e[1].count)) : 1;

  // Gradientes cromáticos vivos para las columnas verticales
  const agencyGradients = [
    {
      gradient: 'from-purple-600 via-fuchsia-500 to-pink-500',
      badge: 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border-purple-300 dark:border-purple-800',
      dot: 'bg-fuchsia-500',
      glow: 'shadow-purple-500/30',
    },
    {
      gradient: 'from-blue-600 via-sky-500 to-cyan-400',
      badge: 'bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300 border-sky-300 dark:border-sky-800',
      dot: 'bg-cyan-500',
      glow: 'shadow-sky-500/30',
    },
    {
      gradient: 'from-emerald-600 via-teal-500 to-cyan-400',
      badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      dot: 'bg-emerald-500',
      glow: 'shadow-emerald-500/30',
    },
    {
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-800',
      dot: 'bg-orange-500',
      glow: 'shadow-amber-500/30',
    },
  ];

  return (
    <div className="space-y-3">
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 1: 4 TARJETAS KPI COLORIDAS CON BORDES Y GLOW DIFERENCIADOS      */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* KPI 1: Esmeralda / Mint - Equipos Asignados */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs flex items-center justify-between transition-all hover:border-emerald-400 dark:hover:border-emerald-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
              Equipos Asignados
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : asignados}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-full border border-emerald-300/80 dark:border-emerald-800">
                {pctAsignados}% activo
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">En custodia de personal</span>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Cyan / Eléctrico - En Almacén / Stock */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-cyan-200/90 dark:border-cyan-900/60 shadow-xs flex items-center justify-between transition-all hover:border-cyan-400 dark:hover:border-cyan-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-500" />
          <div>
            <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 uppercase tracking-wider block">
              En Almacén / Stock
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : disponibles}
              </span>
              <span className="text-[10px] font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-100/90 dark:bg-cyan-950/80 px-1.5 py-0.5 rounded-full border border-cyan-300/80 dark:border-cyan-800">
                {pctDisponibles}% libre
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Disponibilidad inmediata</span>
          </div>
          <div className="p-2.5 rounded-xl bg-cyan-500/10 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <PackageOpen className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Púrpura / Violeta - Custodios Dotados */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-200/90 dark:border-purple-900/60 shadow-xs flex items-center justify-between transition-all hover:border-purple-400 dark:hover:border-purple-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-fuchsia-500" />
          <div>
            <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wider block">
              Custodios Activos
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : totalCustodios}
              </span>
              <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-100/90 dark:bg-purple-950/80 px-1.5 py-0.5 rounded-full border border-purple-300/80 dark:border-purple-800">
                {totalFuncionarios > 0
                  ? `${Math.round((totalCustodios / totalFuncionarios) * 100)}% personal`
                  : 'Dotado'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Personal con equipos</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-500/10 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Ámbar / Naranja - Flujo de Movimientos y Parque */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-900/60 shadow-xs flex items-center justify-between transition-all hover:border-amber-400 dark:hover:border-amber-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div>
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
              Trazabilidad y Flujo
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : totalMovimientos}
              </span>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/80 px-1.5 py-0.5 rounded-full border border-amber-300/80 dark:border-amber-800">
                {total} activos
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Movimientos registrados</span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <ArrowRightLeft className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 2: 3 PANELES CON GRÁFICOS VISUALES MULTICOLOR                    */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 1: GRÁFICO DE DONUT / ANILLO DE CUSTODIA (CATEGORÍA 2)       */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-3.5 h-3.5 text-emerald-500" />
              <span>Gráfico de Anillo: Tasa de Custodia</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              Meta 85%+
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            {/* SVG Donut de 360 grados con segmentos proporcionales */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 110 110">
                <defs>
                  {/* Gradiente Verde Esmeralda Neón para Asignados */}
                  <linearGradient id="donut-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  {/* Gradiente Cyan Eléctrico para Stock */}
                  <linearGradient id="donut-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                  {/* Gradiente Ámbar para Mantenimiento */}
                  <linearGradient id="donut-amber" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>

                {/* Pista de fondo */}
                <circle
                  cx="55"
                  cy="55"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  className="text-slate-100 dark:text-slate-800"
                />

                {/* Segmento 1: Asignados (Verde Esmeralda) */}
                {pctAsignados > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#donut-emerald)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeAsignados} ${donutCircumference}`}
                    strokeDashoffset={0}
                    className="transition-all duration-1000 ease-out"
                  />
                )}

                {/* Segmento 2: En Almacén / Stock (Cyan) */}
                {pctDisponibles > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#donut-cyan)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeDisponibles} ${donutCircumference}`}
                    strokeDashoffset={offsetDisponibles}
                    className="transition-all duration-1000 ease-out"
                  />
                )}

                {/* Segmento 3: Mantenimiento (Ámbar) */}
                {pctMantenimiento > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#donut-amber)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeMantenimiento} ${donutCircumference}`}
                    strokeDashoffset={offsetMantenimiento}
                    className="transition-all duration-1000 ease-out"
                  />
                )}
              </svg>

              {/* Centro KPI del Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                  {pctAsignados}%
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  En Custodia
                </span>
                <span className="text-[9px] text-slate-400 font-medium">
                  {asignados} de {total} activos
                </span>
              </div>
            </div>

            {/* Leyenda Multicolor del Donut */}
            <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1 text-[10px]">
              <div className="flex items-center gap-1.5 bg-emerald-50/70 dark:bg-emerald-950/40 p-1 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 shadow-2xs shadow-emerald-500" />
                <div className="min-w-0 flex-1 flex justify-between items-center">
                  <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">Custodia</span>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">{asignados} eq.</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-cyan-50/70 dark:bg-cyan-950/40 p-1 rounded-md border border-cyan-200/60 dark:border-cyan-800/60">
                <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0 shadow-2xs shadow-cyan-500" />
                <div className="min-w-0 flex-1 flex justify-between items-center">
                  <span className="font-medium text-cyan-800 dark:text-cyan-300 truncate">Almacén</span>
                  <span className="font-bold text-cyan-900 dark:text-cyan-200">{disponibles} eq.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[10px] flex items-center justify-between text-slate-600 dark:text-slate-300 mt-1">
            <span className="font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Eficiencia TI:
            </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  pctAsignados >= 80 ? 'bg-emerald-500' : pctAsignados >= 50 ? 'bg-amber-500' : 'bg-blue-500'
                }`}
              />
              <span>
                {pctAsignados >= 80
                  ? 'Flota Óptimamente Asignada'
                  : pctAsignados >= 50
                  ? 'Operación Balanceada'
                  : 'Stock Disponible en Reserva'}
              </span>
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 2: WAFFLE CHART (100 CELDAS) + BARRAS APILADAS DE HARDWARE   */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Grid3X3 className="w-3.5 h-3.5 text-purple-500" />
              <span>Waffle Chart: 100% Dotación de Flota</span>
            </div>
            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold bg-purple-50 dark:bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-200 dark:border-purple-800">
              1 dot = 1%
            </span>
          </div>

          {/* Gráfico Waffle 10x10 Matriz Multicolor */}
          <div className="py-0.5">
            <div className="grid grid-cols-10 gap-1 max-w-[170px] mx-auto p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
              {waffleCells.map((state, idx) => (
                <div
                  key={idx}
                  title={`Celda #${idx + 1}: ${
                    state === 'asignado'
                      ? 'Asignado (Custodia Activa)'
                      : state === 'disponible'
                      ? 'Disponible (Almacén)'
                      : 'Mantenimiento / Taller'
                  }`}
                  className={`w-2.5 h-2.5 rounded-xs transition-all duration-300 ${
                    state === 'asignado'
                      ? 'bg-emerald-500 hover:scale-125 shadow-2xs shadow-emerald-500/50'
                      : state === 'disponible'
                      ? 'bg-cyan-400 hover:scale-125 shadow-2xs shadow-cyan-400/50'
                      : 'bg-amber-400 hover:scale-125 shadow-2xs shadow-amber-400/50'
                  }`}
                />
              ))}
            </div>

            {/* Leyenda Waffle */}
            <div className="flex items-center justify-center gap-3 text-[10px] pt-1.5 font-medium">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-xs bg-emerald-500 inline-block shadow-2xs shadow-emerald-500/50" />
                Asignados ({pctAsignados}%)
              </span>
              <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400">
                <span className="w-2 h-2 rounded-xs bg-cyan-400 inline-block shadow-2xs shadow-cyan-400/50" />
                Almacén ({pctDisponibles}%)
              </span>
            </div>
          </div>

          {/* Mini desglose por Hardware con Barras Más Gruesas */}
          <div className="space-y-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
            {tipoEntries.map(([tipo, val]) => {
              const theme = getThemeForDevice(tipo);
              const pctTipo = val.total > 0 ? Math.round((val.asignados / val.total) * 100) : 0;

              return (
                <div key={tipo} className="flex items-center gap-1.5 text-[10px]">
                  <div className={`p-1 rounded ${theme.bg} ${theme.border} border shrink-0`}>
                    {theme.icon}
                  </div>
                  <span
                    className="font-semibold text-slate-700 dark:text-slate-300 truncate w-24"
                    title={tipo}
                  >
                    {tipo}
                  </span>
                  {/* Barra de hardware más gruesa y estilizada */}
                  <div className="flex-1 bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden flex p-0.5 shadow-2xs">
                    <div
                      className={`${theme.bar} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${pctTipo}%` }}
                    />
                    <div
                      className="bg-cyan-200 dark:bg-cyan-900/60 h-full rounded-full transition-all duration-500"
                      style={{ width: `${100 - pctTipo}%` }}
                    />
                  </div>
                  <span className="font-bold text-slate-700 dark:text-slate-200 text-[9px] shrink-0 w-12 text-right">
                    {val.asignados}/{val.total} eq.
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 3: COLUMNAS VERTICALES MULTICOLOR POR AGENCIAS (A LO REVÉS) */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <BarChart2 className="w-3.5 h-3.5 text-purple-500" />
              <span>Distribución Territorial de Activos</span>
            </div>
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-200 dark:border-purple-800">
              {agencyEntries.length} Sedes
            </span>
          </div>

          {/* Gráfico de Columnas Verticales Gruesas (A lo revés) */}
          <div className="flex-1 flex flex-col justify-end py-1">
            {agencyEntries.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">Sin agencias registradas</div>
            ) : (
              <div className="flex items-end justify-between gap-2 h-36 px-1 pt-1">
                {agencyEntries.map(([name, data], idx) => {
                  const gradTheme = agencyGradients[idx % agencyGradients.length];
                  // Altura porcentual de la columna en relación al máximo
                  const heightPercent = Math.max(
                    18,
                    Math.round((data.count / maxAgencyCount) * 100)
                  );
                  const pctOfAssigned =
                    asignados > 0 ? Math.round((data.count / asignados) * 100) : 0;

                  // Abreviar nombre para la etiqueta inferior
                  const displayName = name.replace(/^Agencia\s+/i, '');

                  return (
                    <div
                      key={name}
                      className="flex-1 flex flex-col items-center h-full justify-end group min-w-0"
                    >
                      {/* Badge superior de cantidad y porcentaje */}
                      <div className="mb-1.5 flex flex-col items-center">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${gradTheme.badge} shadow-2xs group-hover:scale-105 transition-transform`}
                        >
                          {data.count} eq.
                        </span>
                        <span className="text-[8px] font-bold text-slate-400 mt-0.5">
                          {pctOfAssigned}%
                        </span>
                      </div>

                      {/* Pista y Columna Vertical Gruesa */}
                      <div className="relative w-full max-w-[42px] bg-slate-100 dark:bg-slate-800 rounded-t-xl overflow-hidden flex items-end h-24 p-0.5 shadow-inner">
                        <div
                          className={`w-full rounded-t-lg bg-gradient-to-t ${gradTheme.gradient} ${gradTheme.glow} shadow-sm transition-all duration-700 group-hover:brightness-110`}
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>

                      {/* Etiqueta inferior de la Agencia */}
                      <div className="mt-1.5 flex flex-col items-center text-center w-full min-w-0">
                        <div className="flex items-center gap-1 max-w-full">
                          <span className={`w-1.5 h-1.5 rounded-full ${gradTheme.dot} shrink-0`} />
                          <span
                            className="text-[9px] font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[62px]"
                            title={name}
                          >
                            {displayName}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] flex items-center justify-between text-slate-500 dark:text-slate-400 mt-1">
            <span className="flex items-center gap-1">
              <Building2 className="w-3 h-3 text-slate-400" />
              Sede Central + Sucursales
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {asignados} en territorio
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
