// src/frontend/components/modules/funcionarios/FuncionariosMetrics.tsx
// Métricas visuales del módulo de Funcionarios según Regla 11
// 1. KPI Cards con acentos de color individuales
// 2. Panel 1: Donut SVG 360° de Estado de Personal (Activos vs Inactivos)
// 3. Panel 2: Cargos y Puestos con barras engrosadas multicolores
// 4. Panel 3: Columnas Verticales Gruesas por Sucursal Regional (sin vacíos)
// Skill: react-modernization, modern-web-guidance-plugin

'use client';

import { useMemo } from 'react';
import {
  Users,
  UserCheck,
  Building2,
  Briefcase,
  PieChart as PieIcon,
  BarChart2,
  Building,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { useFuncionarioMetrics } from '@/frontend/hooks/useFuncionarios';
import type { FuncionarioMetrics } from '@/types/funcionario.types';

export function FuncionariosMetrics() {
  const { data, isLoading } = useFuncionarioMetrics();

  const metrics: FuncionarioMetrics =
    data && 'success' in data && data.success && data.data
      ? (data.data as FuncionarioMetrics)
      : {
          total: 0,
          active: 0,
          inactive: 0,
          totalSucursales: 0,
          totalAgencias: 0,
          totalCargos: 0,
          bySucursal: [],
          byCargo: [],
        };

  const total = metrics.total || 0;
  const activeCount = metrics.active || 0;
  const inactiveCount = metrics.inactive || 0;

  const activePercent = total > 0 ? Math.round((activeCount / total) * 100) : 0;
  const inactivePercent = total > 0 ? Math.max(0, 100 - activePercent) : 0;

  // ═════════════════════════════════════════════════════════════════════════
  // CÁLCULOS MATEMÁTICOS PARA EL DONUT DE ESTADO DE PERSONAL (360°)
  // r=44 -> Circunferencia: 2 * PI * 44 = 276.46
  // ═════════════════════════════════════════════════════════════════════════
  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const strokeActive = (activePercent / 100) * donutCircumference;
  const strokeInactive = (inactivePercent / 100) * donutCircumference;
  const offsetInactive = -strokeActive;

  // Sucursales ordenadas para Columnas Verticales
  const sucursalData = useMemo(() => {
    return (metrics.bySucursal || [])
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [metrics.bySucursal]);

  const maxSucursalCount =
    sucursalData.length > 0 ? Math.max(...sucursalData.map((s) => s.count)) : 1;

  // Cargos más frecuentes con barras engrosadas
  const cargoData = useMemo(() => {
    return (metrics.byCargo || [])
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [metrics.byCargo]);

  const maxCargoCount = cargoData.length > 0 ? Math.max(...cargoData.map((c) => c.count)) : 1;

  // Gradientes cromáticos vivos para las columnas y barras
  const branchGradients = [
    {
      gradient: 'from-blue-600 via-sky-500 to-cyan-400',
      badge: 'bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300 border-sky-300 dark:border-sky-800',
      dot: 'bg-cyan-500',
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
        {/* KPI 1: Azul / Sky - Total Funcionarios */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-blue-200/90 dark:border-blue-900/60 shadow-xs flex items-center justify-between transition-all hover:border-blue-400 dark:hover:border-blue-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <div>
            <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider block">
              Total Personal
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : total}
              </span>
              <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-100/90 dark:bg-blue-950/80 px-1.5 py-0.5 rounded-full border border-blue-300/80 dark:border-blue-800">
                Institucionales
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Nómina total registrada</span>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-500/10 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Esmeralda - Activos en Planta */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs flex items-center justify-between transition-all hover:border-emerald-400 dark:hover:border-emerald-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
              Activos en Planta
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : activeCount}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-full border border-emerald-300/80 dark:border-emerald-800">
                {activePercent}% vigente
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">En ejercicio de funciones</span>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Índigo - Sedes Territoriales */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/90 dark:border-indigo-900/60 shadow-xs flex items-center justify-between transition-all hover:border-indigo-400 dark:hover:border-indigo-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
          <div>
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block">
              Presencia Territorial
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : metrics.totalSucursales}
              </span>
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100/90 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded-full border border-indigo-300/80 dark:border-indigo-800">
                {metrics.totalAgencias} agencias
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Sucursales departamentales</span>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-500/10 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Ámbar - Cargos y Puestos */}
        <div className="relative overflow-hidden p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-900/60 shadow-xs flex items-center justify-between transition-all hover:border-amber-400 dark:hover:border-amber-700 group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div>
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
              Estructura de Cargos
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                {isLoading ? '—' : metrics.totalCargos}
              </span>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/80 px-1.5 py-0.5 rounded-full border border-amber-300/80 dark:border-amber-800">
                Puestos
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">Perfiles organizacionales</span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs group-hover:scale-105 transition-transform">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 2: 3 PANELES CON GRÁFICOS VISUALES MULTICOLOR                    */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 1: GRÁFICO DE ANILLO / DONUT DE ESTADO DE NÓMINA            */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <PieIcon className="w-3.5 h-3.5 text-emerald-500" />
              <span>Estado de la Nómina</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              {total} Funcionarios
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            {/* SVG Donut de 360 grados */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 110 110">
                <defs>
                  <linearGradient id="func-donut-active" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="func-donut-inactive" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#be123c" />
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

                {/* Activo */}
                {activePercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#func-donut-active)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeActive} ${donutCircumference}`}
                    strokeDashoffset={0}
                    className="transition-all duration-1000 ease-out"
                  />
                )}

                {/* Inactivo */}
                {inactivePercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#func-donut-inactive)"
                    strokeWidth="13"
                    strokeDasharray={`${strokeInactive} ${donutCircumference}`}
                    strokeDashoffset={offsetInactive}
                    className="transition-all duration-1000 ease-out"
                  />
                )}
              </svg>

              {/* Centro KPI del Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">
                  {activePercent}%
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Personal Activo
                </span>
                <span className="text-[9px] text-slate-400 font-medium">
                  {activeCount} de {total} personas
                </span>
              </div>
            </div>

            {/* Leyenda Compacta del Donut */}
            <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 mt-1 text-[10px]">
              <div className="flex items-center gap-1.5 bg-emerald-50/70 dark:bg-emerald-950/40 p-1 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 shadow-2xs shadow-emerald-500" />
                <div className="min-w-0 flex-1 flex justify-between items-center">
                  <span className="font-medium text-emerald-800 dark:text-emerald-300">Activos</span>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">{activeCount} pers.</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-rose-50/70 dark:bg-rose-950/40 p-1 rounded-md border border-rose-200/60 dark:border-rose-800/60">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 shadow-2xs shadow-rose-500" />
                <div className="min-w-0 flex-1 flex justify-between items-center">
                  <span className="font-medium text-rose-800 dark:text-rose-300">Inactivos</span>
                  <span className="font-bold text-rose-900 dark:text-rose-200">{inactiveCount} pers.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[10px] flex items-center justify-between text-slate-600 dark:text-slate-300 mt-1">
            <span className="font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Estado de Dotación:
            </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${activePercent >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span>{activePercent >= 90 ? 'Plantel Completo' : 'Rotación Regular'}</span>
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 2: CARGOS Y PUESTOS PRINCIPALES CON BARRAS ENGROSADAS       */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Briefcase className="w-3.5 h-3.5 text-amber-500" />
              <span>Cargos Más Frecuentes</span>
            </div>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
              {cargoData.length} Puestos
            </span>
          </div>

          {/* Barras de Cargos Engrosadas */}
          <div className="space-y-2 py-1 flex-1 flex flex-col justify-around">
            {cargoData.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">Sin cargos registrados</div>
            ) : (
              cargoData.map((cargo, idx) => {
                const percent = Math.round((cargo.count / maxCargoCount) * 100);
                const pctOfTotal = total > 0 ? Math.round((cargo.count / total) * 100) : 0;
                const gradTheme = branchGradients[idx % branchGradients.length];

                return (
                  <div key={cargo.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full ${gradTheme.dot} shrink-0`} />
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate" title={cargo.name}>
                          {cargo.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${gradTheme.badge}`}>
                          {cargo.count} pers.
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
              <Users className="w-3 h-3 text-slate-400" />
              Perfiles Institucionales
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {metrics.totalCargos} cargos definidos
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 3: COLUMNAS VERTICALES GRUESAS POR SUCURSAL (SIN VACÍOS)     */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-indigo-500" />
              <span>Distribución por Sucursales</span>
            </div>
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
              {sucursalData.length} Sedes
            </span>
          </div>

          {/* Gráfico de Columnas Verticales Gruesas */}
          <div className="flex-1 flex flex-col justify-end py-1">
            {sucursalData.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">Sin sucursales registradas</div>
            ) : (
              <div className="flex items-end justify-between gap-2 h-36 px-1 pt-1">
                {sucursalData.map((suc, idx) => {
                  const gradTheme = branchGradients[idx % branchGradients.length];
                  const heightPercent = Math.max(
                    18,
                    Math.round((suc.count / maxSucursalCount) * 100)
                  );
                  const pctOfTotal = total > 0 ? Math.round((suc.count / total) * 100) : 0;
                  const displayName = suc.name.replace(/^Sucursal\s+/i, '');

                  return (
                    <div
                      key={suc.id}
                      className="flex-1 flex flex-col items-center h-full justify-end group min-w-0"
                    >
                      {/* Badge superior */}
                      <div className="mb-1.5 flex flex-col items-center">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${gradTheme.badge} shadow-2xs group-hover:scale-105 transition-transform`}
                        >
                          {suc.count} pers.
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

                      {/* Etiqueta de la Sucursal */}
                      <div className="mt-1.5 flex flex-col items-center text-center w-full min-w-0">
                        <div className="flex items-center gap-1 max-w-full">
                          <span className={`w-1.5 h-1.5 rounded-full ${gradTheme.dot} shrink-0`} />
                          <span
                            className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[62px]"
                            title={suc.name}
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
              <Building className="w-3 h-3 text-slate-400" />
              Oficinas y Agencias Vinculadas
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {metrics.totalAgencias} agencias activas
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
