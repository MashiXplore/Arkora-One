// src/frontend/components/modules/equipos/EquiposMetrics.tsx
// Métricas visuales del módulo de Equipos TI con gráficos adaptativos según Regla 11
// 1. KPI Cards con bordes y acentos cromáticos individuales
// 2. Panel 1: Donut SVG 360° de Salud Operativa del Parque (Operativo / Taller / Baja)
// 3. Panel 2: Distribución de Hardware con barras temáticas engrosadas
// 4. Panel 3: Columnas Verticales Gruesas por Fabricante/Marca Líder (sin vacíos)
// Skill: react-modernization, modern-web-guidance-plugin

'use client';

import { useMemo } from 'react';
import {
  Laptop,
  CheckCircle2,
  Wrench,
  AlertOctagon,
  Layers,
  PieChart as PieIcon,
  BarChart2,
  Cpu,
  Monitor,
  Printer,
  ShieldCheck,
  Award,
} from 'lucide-react';
import { useEquipoMetrics } from '@/frontend/hooks/useEquipos';
import type { EquipoMetrics } from '@/types/equipo.types';

export function EquiposMetrics() {
  const { data, isLoading } = useEquipoMetrics();

  const metrics: EquipoMetrics =
    data && 'success' in data && data.success && data.data
      ? (data.data as EquipoMetrics)
      : {
          total: 0,
          operativo: 0,
          en_mantenimiento: 0,
          de_baja: 0,
          en_desuso: 0,
          asignados: 0,
          disponibles: 0,
          totalMarcas: 0,
          totalTipos: 0,
          totalModelos: 0,
          byTipo: [],
          byMarca: [],
        };

  const total = metrics.total || 0;
  const operativo = metrics.operativo || 0;
  const mantenimiento = metrics.en_mantenimiento || 0;
  const baja = (metrics.de_baja || 0) + (metrics.en_desuso || 0);

  const opPercent = total > 0 ? Math.round((operativo / total) * 100) : 0;
  const mantPercent = total > 0 ? Math.round((mantenimiento / total) * 100) : 0;
  const bajaPercent = total > 0 ? Math.max(0, 100 - opPercent - mantPercent) : 0;

  // ═════════════════════════════════════════════════════════════════════════
  // CÁLCULOS MATEMÁTICOS PARA EL DONUT DE SALUD OPERATIVA (360°)
  // r=44 -> Circunferencia: 2 * PI * 44 = 276.46
  // ═════════════════════════════════════════════════════════════════════════
  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const strokeOperativo = (opPercent / 100) * donutCircumference;
  const strokeMant = (mantPercent / 100) * donutCircumference;
  const strokeBaja = (bajaPercent / 100) * donutCircumference;
  const offsetMant = -strokeOperativo;
  const offsetBaja = -(strokeOperativo + strokeMant);

  // Tipos de Hardware Sanitizados y Ordenados
  const tiposHardware = useMemo(() => {
    return (metrics.byTipo || [])
      .map((t) => ({
        id: t.id,
        name: t.name.replace(/8/g, 'á'),
        count: t.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [metrics.byTipo]);

  const maxTipoCount = tiposHardware.length > 0 ? Math.max(...tiposHardware.map((t) => t.count)) : 1;

  // Marcas Líderes para Columnas Verticales
  const marcasLideres = useMemo(() => {
    return (metrics.byMarca || [])
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [metrics.byMarca]);

  const maxMarcaCount = marcasLideres.length > 0 ? Math.max(...marcasLideres.map((m) => m.count)) : 1;

  // Gradientes cromáticos vivos para las columnas de marcas
  const brandGradients = [
    {
      gradient: 'from-blue-600 via-sky-500 to-cyan-400',
      badge: 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border-blue-300 dark:border-blue-800',
      dot: 'bg-sky-500',
    },
    {
      gradient: 'from-purple-600 via-violet-500 to-fuchsia-400',
      badge: 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border-purple-300 dark:border-purple-800',
      dot: 'bg-fuchsia-500',
    },
    {
      gradient: 'from-emerald-600 via-teal-500 to-cyan-400',
      badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      dot: 'bg-emerald-500',
    },
    {
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-800',
      dot: 'bg-orange-500',
    },
  ];

  return (
    <div className="space-y-3">
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 1: 4 TARJETAS KPI COLORIDAS CON BORDES Y GLOW DIFERENCIADOS      */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* KPI 1: Sky / Azul - Total Flota TI */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-200/90 dark:border-sky-900/60 shadow-xs flex items-center justify-between transition-all hover:border-sky-400 dark:hover:border-sky-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 to-blue-500" />
          <div>
            <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wider block">
              Total Activos TI
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : total}
              </span>
              <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100/90 dark:bg-sky-950/80 px-1.5 py-0.5 rounded-full border border-sky-300/80 dark:border-sky-800">
                Inventariados
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Parque tecnológico total</span>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-500/10 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Laptop className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Esmeralda - Operativos en Producción */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs flex items-center justify-between transition-all hover:border-emerald-400 dark:hover:border-emerald-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
              Operativos en Uso
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : operativo}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-full border border-emerald-300/80 dark:border-emerald-800">
                {opPercent}% funcional
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">En funcionamiento óptimo</span>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Ámbar - En Soporte Técnico / Taller */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-900/60 shadow-xs flex items-center justify-between transition-all hover:border-amber-400 dark:hover:border-amber-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div>
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
              En Mantenimiento
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : mantenimiento}
              </span>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/80 px-1.5 py-0.5 rounded-full border border-amber-300/80 dark:border-amber-800">
                {mantPercent}% taller
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Servicio técnico y revisión</span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Púrpura - Diversidad de Marcas y Modelos */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-200/90 dark:border-purple-900/60 shadow-xs flex items-center justify-between transition-all hover:border-purple-400 dark:hover:border-purple-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-fuchsia-500" />
          <div>
            <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wider block">
              Catálogo Tecnológico
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : metrics.totalMarcas}
              </span>
              <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-100/90 dark:bg-purple-950/80 px-1.5 py-0.5 rounded-full border border-purple-300/80 dark:border-purple-800">
                {metrics.totalModelos} modelos
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Marcas activas registradas</span>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-500/10 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 2: 3 PANELES CON GRÁFICOS VISUALES MULTICOLOR                    */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 1: GRÁFICO DE ANILLO / DONUT DE SALUD OPERATIVA (ESTADOS)   */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-3.5 h-3.5 text-emerald-500" />
              <span>Salud Operativa del Parque</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              {total} Equipos
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            {/* SVG Donut de 360 grados */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 110 110">
                <defs>
                  <linearGradient id="eq-donut-operativo" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="eq-donut-mant" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                  <linearGradient id="eq-donut-baja" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#e11d48" />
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

                {/* Operativo */}
                {opPercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#eq-donut-operativo)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeOperativo} ${donutCircumference}`}
                    strokeDashoffset={0}
                    className="transition-all duration-1000 ease-out"
                  />
                )}

                {/* En Mantenimiento */}
                {mantPercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#eq-donut-mant)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeMant} ${donutCircumference}`}
                    strokeDashoffset={offsetMant}
                    className="transition-all duration-1000 ease-out"
                  />
                )}

                {/* De Baja / Desuso */}
                {bajaPercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#eq-donut-baja)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeBaja} ${donutCircumference}`}
                    strokeDashoffset={offsetBaja}
                    className="transition-all duration-1000 ease-out"
                  />
                )}
              </svg>

              {/* Centro KPI del Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                  {opPercent}%
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Operatividad
                </span>
                <span className="text-[9px] text-slate-400 font-medium">
                  {operativo} de {total} activos
                </span>
              </div>
            </div>

            {/* Leyenda Compacta del Donut */}
            <div className="w-full grid grid-cols-3 gap-1 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1 text-[10px]">
              <div className="flex items-center gap-1 bg-emerald-50/70 dark:bg-emerald-950/40 p-1 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-emerald-900 dark:text-emerald-200">{operativo}</span>
                  <span className="text-[8px] text-emerald-700 dark:text-emerald-400">Operativo</span>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-amber-50/70 dark:bg-amber-950/40 p-1 rounded-md border border-amber-200/60 dark:border-amber-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-amber-900 dark:text-amber-200">{mantenimiento}</span>
                  <span className="text-[8px] text-amber-700 dark:text-amber-400">Taller</span>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-rose-50/70 dark:bg-rose-950/40 p-1 rounded-md border border-rose-200/60 dark:border-rose-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-rose-900 dark:text-rose-200">{baja}</span>
                  <span className="text-[8px] text-rose-700 dark:text-rose-400">Baja</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[10px] flex items-center justify-between text-slate-600 dark:text-slate-300 mt-1">
            <span className="font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Estado General:
            </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  opPercent >= 80 ? 'bg-emerald-500' : opPercent >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                }`}
              />
              <span>
                {opPercent >= 80 ? 'Alta Disponibilidad' : opPercent >= 50 ? 'Regular' : 'Atención Requerida'}
              </span>
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 2: CATEGORÍAS DE HARDWARE CON BARRAS TEMÁTICAS ENGROSADAS    */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-sky-500" />
              <span>Categorías de Hardware</span>
            </div>
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-1.5 py-0.5 rounded border border-sky-200 dark:border-sky-800">
              {tiposHardware.length} Tipos
            </span>
          </div>

          {/* Barras de Hardware Engrosadas */}
          <div className="space-y-2 py-1 flex-1 flex flex-col justify-around">
            {tiposHardware.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">Sin categorías registradas</div>
            ) : (
              tiposHardware.map((tipo, idx) => {
                const percent = Math.round((tipo.count / maxTipoCount) * 100);
                const pctOfTotal = total > 0 ? Math.round((tipo.count / total) * 100) : 0;
                const gradTheme = brandGradients[idx % brandGradients.length];

                return (
                  <div key={tipo.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full ${gradTheme.dot} shrink-0`} />
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {tipo.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${gradTheme.badge}`}>
                          {tipo.count} un.
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold w-7 text-right">
                          {pctOfTotal}%
                        </span>
                      </div>
                    </div>

                    {/* Barra de altura generosa (h-2.5) */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden flex items-center p-0.5 shadow-inner">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${gradTheme.gradient} transition-all duration-700 shadow-2xs`}
                        style={{ width: `${Math.max(percent, 12)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] flex items-center justify-between text-slate-500 dark:text-slate-400 mt-1">
            <span className="flex items-center gap-1">
              <Laptop className="w-3 h-3 text-slate-400" />
              Equipos de Cómputo y Periféricos
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {metrics.totalTipos} tipos en catálogo
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 3: COLUMNAS VERTICALES GRUESAS POR MARCA LÍDER (SIN VACÍOS)  */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Award className="w-3.5 h-3.5 text-purple-500" />
              <span>Marcas Principales de la Flota</span>
            </div>
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-200 dark:border-purple-800">
              {marcasLideres.length} Marcas
            </span>
          </div>

          {/* Gráfico de Columnas Verticales Gruesas */}
          <div className="flex-1 flex flex-col justify-end py-1">
            {marcasLideres.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">Sin marcas registradas</div>
            ) : (
              <div className="flex items-end justify-between gap-2 h-36 px-1 pt-1">
                {marcasLideres.map((marca, idx) => {
                  const gradTheme = brandGradients[idx % brandGradients.length];
                  const heightPercent = Math.max(
                    18,
                    Math.round((marca.count / maxMarcaCount) * 100)
                  );
                  const pctOfTotal = total > 0 ? Math.round((marca.count / total) * 100) : 0;

                  return (
                    <div
                      key={marca.id}
                      className="flex-1 flex flex-col items-center h-full justify-end group min-w-0"
                    >
                      {/* Badge superior */}
                      <div className="mb-1.5 flex flex-col items-center">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${gradTheme.badge} shadow-2xs group-hover:scale-105 transition-transform`}
                        >
                          {marca.count} eq.
                        </span>
                        <span className="text-[8px] font-bold text-slate-400 mt-0.5">
                          {pctOfTotal}%
                        </span>
                      </div>

                      {/* Columna Vertical Gruesa */}
                      <div className="relative w-full max-w-[42px] bg-slate-100 dark:bg-slate-800 rounded-t-xl overflow-hidden flex items-end h-24 p-0.5 shadow-inner">
                        <div
                          className={`w-full rounded-t-lg bg-gradient-to-t ${gradTheme.gradient} shadow-sm transition-all duration-700 group-hover:brightness-110`}
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>

                      {/* Etiqueta de la Marca */}
                      <div className="mt-1.5 flex flex-col items-center text-center w-full min-w-0">
                        <div className="flex items-center gap-1 max-w-full">
                          <span className={`w-1.5 h-1.5 rounded-full ${gradTheme.dot} shrink-0`} />
                          <span
                            className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[62px]"
                            title={marca.name}
                          >
                            {marca.name}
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
              <Layers className="w-3 h-3 text-slate-400" />
              Fabricantes Homologados
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {metrics.totalMarcas} en inventario
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
