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
      {/* FILA 1: 4 TARJETAS KPI FLUENT UI v9 CON BARRAS GRUESAS DE 8PX         */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* KPI 1: Fluent Blue - Total Flota TI */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Total Activos TI
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
              <Laptop className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef] leading-tight">
                {isLoading ? '—' : total}
              </span>
              <span className="text-[10px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] bg-[#eff6fc] dark:bg-[#002e5a]/40 px-1.5 py-0.5 rounded-[4px] border border-[#c7e0f4]">
                Inventariados
              </span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">Parque tecnológico total</span>
          </div>
          {/* Fluent Thick Progress Bar (8px height, pill caps) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div className="h-full bg-[#0078d4] rounded-full transition-all duration-500 w-full" />
          </div>
        </div>

        {/* KPI 2: Fluent Green - Operativos en Producción */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Operativos en Uso
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#dff6dd] dark:bg-[#107c10]/20 text-[#107c10] dark:text-[#a8e5a7] border border-[#a8e5a7]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#107c10] dark:text-[#a8e5a7] leading-tight">
                {isLoading ? '—' : operativo}
              </span>
              <span className="text-[10px] font-semibold text-[#107c10] dark:text-[#a8e5a7] bg-[#dff6dd] dark:bg-[#107c10]/40 px-1.5 py-0.5 rounded-[4px] border border-[#a8e5a7]">
                {opPercent}% activo
              </span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">En funcionamiento óptimo</span>
          </div>
          {/* Fluent Thick Progress Bar (8px height) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#107c10] rounded-full transition-all duration-500"
              style={{ width: `${opPercent}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Fluent Orange/Red - En Mantenimiento */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              En Mantenimiento
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#fde7e9] dark:bg-[#d83b01]/20 text-[#d83b01] dark:text-[#ffaa8a] border border-[#f3b2b8]">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#d83b01] dark:text-[#ffaa8a] leading-tight">
                {isLoading ? '—' : mantenimiento}
              </span>
              <span className="text-[10px] font-semibold text-[#d83b01] dark:text-[#ffaa8a] bg-[#fde7e9] dark:bg-[#d83b01]/40 px-1.5 py-0.5 rounded-[4px] border border-[#f3b2b8]">
                {mantPercent}% taller
              </span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">Soporte técnico y revisión</span>
          </div>
          {/* Fluent Thick Progress Bar (8px height) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#d83b01] rounded-full transition-all duration-500"
              style={{ width: `${mantPercent}%` }}
            />
          </div>
        </div>

        {/* KPI 4: SharePoint Purple - Catálogo Tecnológico */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Catálogo de Marcas
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#f3effa] dark:bg-[#8764b8]/20 text-[#8764b8] dark:text-[#d8baff] border border-[#d8baff]">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#8764b8] dark:text-[#d8baff] leading-tight">
                {isLoading ? '—' : metrics.totalMarcas}
              </span>
              <span className="text-[10px] font-semibold text-[#8764b8] dark:text-[#d8baff] bg-[#f3effa] dark:bg-[#8764b8]/40 px-1.5 py-0.5 rounded-[4px] border border-[#d8baff]">
                {metrics.totalModelos} modelos
              </span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">Fabricantes homologados</span>
          </div>
          {/* Fluent Thick Progress Bar (8px height) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div className="h-full bg-[#8764b8] rounded-full transition-all duration-500 w-full" />
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* FILA 2: 3 PANELES CON GRÁFICOS VISUALES FLUENT LEVEL 1                 */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 1: GRÁFICO DE ANILLO / DONUT DE SALUD OPERATIVA (ESTADOS)   */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <PieIcon className="w-3.5 h-3.5 text-[#107c10]" />
              <span>Salud Operativa del Parque</span>
            </div>
            <span className="text-[10px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] bg-[#eff6fc] dark:bg-[#002e5a]/40 px-2 py-0.5 rounded-[4px] border border-[#c7e0f4]">
              {total} Equipos
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            {/* SVG Donut de 360 grados */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 110 110">
                {/* Pista de fondo */}
                <circle
                  cx="55"
                  cy="55"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="11"
                  className="text-[#edebe9] dark:text-[#2f3130]"
                />

                {/* Operativo */}
                {opPercent > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={donutRadius}
                    fill="none"
                    stroke="#107c10"
                    strokeWidth="11"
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
                    stroke="#d83b01"
                    strokeWidth="11"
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
                    stroke="#605e5c"
                    strokeWidth="11"
                    strokeDasharray={`${strokeBaja} ${donutCircumference}`}
                    strokeDashoffset={offsetBaja}
                    className="transition-all duration-1000 ease-out"
                  />
                )}
              </svg>

              {/* Centro KPI del Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef] leading-none">
                  {opPercent}%
                </span>
                <span className="text-[10px] font-semibold text-[#107c10] mt-0.5">
                  Operatividad
                </span>
                <span className="text-[9px] text-[#605e5c] dark:text-[#a19f9d] font-medium">
                  {operativo} de {total} activos
                </span>
              </div>
            </div>

            {/* Leyenda Compacta del Donut */}
            <div className="w-full grid grid-cols-3 gap-1.5 pt-2 border-t border-[#edebe9] dark:border-[#2f3130] mt-1 text-[10px]">
              <div className="flex items-center gap-1.5 bg-[#dff6dd]/60 dark:bg-[#107c10]/20 p-1 rounded-[4px] border border-[#a8e5a7]/80">
                <span className="w-2 h-2 rounded-full bg-[#107c10] shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{operativo}</span>
                  <span className="text-[8px] text-[#107c10]">Operativo</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-[#fde7e9]/60 dark:bg-[#d83b01]/20 p-1 rounded-[4px] border border-[#f3b2b8]/80">
                <span className="w-2 h-2 rounded-full bg-[#d83b01] shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{mantenimiento}</span>
                  <span className="text-[8px] text-[#d83b01]">Taller</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-[#f4f3f2] dark:bg-[#252726] p-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130]">
                <span className="w-2 h-2 rounded-full bg-[#605e5c] shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col">
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{baja}</span>
                  <span className="text-[8px] text-[#605e5c]">Baja</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-1.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[10px] flex items-center justify-between text-[#605e5c] dark:text-[#a19f9d] mt-2">
            <span className="font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#107c10]" />
              Disponibilidad:
            </span>
            <span className="font-semibold text-[#107c10] flex items-center gap-1.5">
              <span>{opPercent >= 80 ? 'Flota en Estado Óptimo' : 'Revisión Recomendada'}</span>
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 2: CATEGORÍAS DE HARDWARE CON BARRAS TEMÁTICAS ENGROSADAS    */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Cpu className="w-3.5 h-3.5 text-[#0078d4]" />
              <span>Categorías de Hardware</span>
            </div>
            <span className="text-[10px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] bg-[#eff6fc] dark:bg-[#002e5a]/40 px-2 py-0.5 rounded-[4px] border border-[#c7e0f4]">
              {tiposHardware.length} Tipos
            </span>
          </div>

          {/* Barras de Hardware Gruesas (8px) */}
          <div className="space-y-2.5 py-1 flex-1 flex flex-col justify-around">
            {tiposHardware.length === 0 ? (
              <div className="text-center text-[#8a8886] text-xs py-8">Sin categorías registradas</div>
            ) : (
              tiposHardware.map((tipo, idx) => {
                const percent = Math.round((tipo.count / maxTipoCount) * 100);
                const pctOfTotal = total > 0 ? Math.round((tipo.count / total) * 100) : 0;
                const colors = ['bg-[#0078d4]', 'bg-[#8764b8]', 'bg-[#028388]', 'bg-[#605e5c]'];
                const barColor = colors[idx % colors.length];

                return (
                  <div key={tipo.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">
                        {tipo.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-[4px] bg-[#eff6fc] text-[#0078d4] border border-[#c7e0f4]">
                          {tipo.count} un.
                        </span>
                        <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] font-semibold w-7 text-right">
                          {pctOfTotal}%
                        </span>
                      </div>
                    </div>

                    {/* Fluent Thick Progress Bar (8px height) */}
                    <div className="w-full bg-[#f4f3f2] dark:bg-[#252726] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${Math.max(percent, 10)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-2 border-t border-[#edebe9] dark:border-[#2f3130] text-[10px] flex items-center justify-between text-[#605e5c] dark:text-[#a19f9d] mt-2">
            <span className="flex items-center gap-1">
              <Laptop className="w-3.5 h-3.5 text-[#0078d4]" />
              Equipos de Cómputo y Periféricos
            </span>
            <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              {metrics.totalTipos} tipos en catálogo
            </span>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* PANEL 3: COLUMNAS VERTICALES POR MARCA LÍDER                        */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Award className="w-3.5 h-3.5 text-[#8764b8]" />
              <span>Marcas Principales de la Flota</span>
            </div>
            <span className="text-[10px] font-semibold text-[#8764b8] dark:text-[#d8baff] bg-[#f3effa] dark:bg-[#8764b8]/40 px-2 py-0.5 rounded-[4px] border border-[#d8baff]">
              {marcasLideres.length} Marcas
            </span>
          </div>

          {/* Gráfico de Columnas Verticales Fluent */}
          <div className="flex-1 flex flex-col justify-end py-1">
            {marcasLideres.length === 0 ? (
              <div className="text-center text-[#8a8886] text-xs py-8">Sin marcas registradas</div>
            ) : (
              <div className="flex items-end justify-between gap-2 h-36 px-1 pt-1">
                {marcasLideres.map((marca, idx) => {
                  const heightPercent = Math.max(
                    18,
                    Math.round((marca.count / maxMarcaCount) * 100)
                  );
                  const pctOfTotal = total > 0 ? Math.round((marca.count / total) * 100) : 0;
                  const columnColors = ['bg-[#0078d4]', 'bg-[#8764b8]', 'bg-[#028388]', 'bg-[#605e5c]'];
                  const barColor = columnColors[idx % columnColors.length];

                  return (
                    <div
                      key={marca.id}
                      className="flex-1 flex flex-col items-center h-full justify-end group min-w-0"
                    >
                      {/* Badge superior */}
                      <div className="mb-1.5 flex flex-col items-center">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] bg-[#f4f3f2] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] border border-[#edebe9] dark:border-[#2f3130]">
                          {marca.count}
                        </span>
                        <span className="text-[8px] font-semibold text-[#605e5c] mt-0.5">
                          {pctOfTotal}%
                        </span>
                      </div>

                      {/* Columna Vertical */}
                      <div className="relative w-full max-w-[40px] bg-[#f4f3f2] dark:bg-[#252726] rounded-t-[4px] overflow-hidden flex items-end h-24 p-0.5">
                        <div
                          className={`w-full rounded-t-[3px] ${barColor} shadow-2xs transition-all duration-500`}
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>

                      {/* Etiqueta de la Marca */}
                      <div className="mt-1.5 text-center w-full min-w-0">
                        <span
                          className="text-[10px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate block max-w-full"
                          title={marca.name}
                        >
                          {marca.name}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#edebe9] dark:border-[#2f3130] text-[10px] flex items-center justify-between text-[#605e5c] dark:text-[#a19f9d] mt-2">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#8764b8]" />
              Fabricantes Homologados
            </span>
            <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              {metrics.totalMarcas} en inventario
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
