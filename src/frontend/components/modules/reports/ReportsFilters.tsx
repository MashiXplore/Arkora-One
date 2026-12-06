// src/frontend/components/modules/reports/ReportsFilters.tsx
// Barra de control y filtrado analítico para el módulo de Reportes de Arkora TI
// Skill: react-modernization

'use client';

import React from 'react';
import {
  FileText,
  Calendar,
  Filter,
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Building2,
  Laptop,
  CheckCircle,
  Wrench,
  Clock,
  Package,
  Users,
  Award,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { Button } from '@/frontend/components/ui';
import { REPORT_CATALOG } from '@/frontend/hooks/useReports';
import type { ReportType, ReportFilterParams } from '@/types/report.types';
import { useSucursales, useAgencias } from '@/frontend/hooks/useFuncionarios';
import { useTiposEquipo, useMarcas } from '@/frontend/hooks/useEquipos';
import type { Sucursal, Agencia } from '@/types/funcionario.types';
import type { TipoEquipo, Marca } from '@/types/equipo.types';

interface ReportsFiltersProps {
  filters: ReportFilterParams;
  onChangeFilters: (newFilters: Partial<ReportFilterParams>) => void;
  onOpenPreview: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  isLoading?: boolean;
}

const ICONS_MAP: Record<string, React.ReactNode> = {
  Laptop: <Laptop className="w-4 h-4 text-blue-500" />,
  Clock: <Clock className="w-4 h-4 text-purple-500" />,
  Package: <Package className="w-4 h-4 text-emerald-500" />,
  Users: <Users className="w-4 h-4 text-cyan-500" />,
  Wrench: <Wrench className="w-4 h-4 text-amber-500" />,
  Award: <Award className="w-4 h-4 text-indigo-500" />,
  AlertTriangle: <AlertTriangle className="w-4 h-4 text-rose-500" />,
  Trash2: <Trash2 className="w-4 h-4 text-red-500" />,
  FileText: <FileText className="w-4 h-4 text-teal-500" />,
};

export function ReportsFilters({
  filters,
  onChangeFilters,
  onOpenPreview,
  onExportExcel,
  onExportCsv,
  isLoading = false,
}: ReportsFiltersProps) {
  const { data: sucursalesData } = useSucursales();
  const { data: agenciasData } = useAgencias(filters.sucursalId);
  const { data: tiposData } = useTiposEquipo();
  const { data: marcasData } = useMarcas();

  const sucursales: Sucursal[] =
    sucursalesData && 'data' in sucursalesData && Array.isArray(sucursalesData.data)
      ? sucursalesData.data
      : [];
  const agencias: Agencia[] =
    agenciasData && 'data' in agenciasData && Array.isArray(agenciasData.data)
      ? agenciasData.data
      : [];
  const tiposEquipo: TipoEquipo[] =
    tiposData && 'data' in tiposData && Array.isArray(tiposData.data)
      ? tiposData.data
      : [];
  const marcas: Marca[] =
    marcasData && 'data' in marcasData && Array.isArray(marcasData.data)
      ? marcasData.data
      : [];

  const activeReportInfo =
    REPORT_CATALOG.find((r) => r.id === filters.type) || REPORT_CATALOG[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          FILA 1: SELECTOR DE TIPO DE REPORTE + ACCIONES DE EXPORTACIÓN
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Selector de Reporte Principal */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg shrink-0">
            {ICONS_MAP[activeReportInfo.icon] || <FileText className="w-4 h-4 text-blue-500" />}
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Reporte:
            </span>
          </div>

          <select
            value={filters.type}
            onChange={(e) =>
              onChangeFilters({
                type: e.target.value as ReportType,
                page: 1,
              })
            }
            className="w-full max-w-md h-9 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-xs"
          >
            {REPORT_CATALOG.map((rep) => (
              <option key={rep.id} value={rep.id} className="text-xs font-medium">
                [{rep.badge}] {rep.title}
              </option>
            ))}
          </select>
        </div>

        {/* Botones de Acción de Exportación y Vista Previa */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={onExportCsv}
            disabled={isLoading}
            className="h-8.5 text-xs font-semibold gap-1.5"
            title="Descargar archivo en formato CSV separado por comas"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onExportExcel}
            disabled={isLoading}
            className="h-8.5 text-xs font-semibold gap-1.5 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            title="Exportar archivo estructurado para Microsoft Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Excel (.xls)</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onOpenPreview}
            disabled={isLoading}
            className="h-8.5 text-xs font-bold gap-1.5 shadow-sm shadow-blue-500/25 bg-blue-600 hover:bg-blue-700 text-white"
            title="Ver vista previa oficial con membrete y descargar PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir / PDF</span>
          </Button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FILA 2: FILTROS CONTEXTUALES Y RANGO TEMPORAL
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
        {/* Filtro: Búsqueda Rápida */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Búsqueda
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar en el reporte..."
              value={filters.search || ''}
              onChange={(e) => onChangeFilters({ search: e.target.value || undefined, page: 1 })}
              className="w-full h-8 pl-8 pr-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Filtro: Fecha Desde */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Desde
          </label>
          <input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => onChangeFilters({ dateFrom: e.target.value || undefined, page: 1 })}
            className="w-full h-8 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Filtro: Fecha Hasta */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Hasta
          </label>
          <input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) => onChangeFilters({ dateTo: e.target.value || undefined, page: 1 })}
            className="w-full h-8 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Filtro: Sucursal / Regional */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Sucursal
          </label>
          <select
            value={filters.sucursalId || ''}
            onChange={(e) =>
              onChangeFilters({
                sucursalId: e.target.value ? Number(e.target.value) : undefined,
                agenciaId: undefined,
                page: 1,
              })
            }
            className="w-full h-8 px-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">Todas las sucursales</option>
            {sucursales.map((s: Sucursal) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro: Agencia / Dependencia */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Agencia
          </label>
          <select
            value={filters.agenciaId || ''}
            onChange={(e) =>
              onChangeFilters({
                agenciaId: e.target.value ? Number(e.target.value) : undefined,
                page: 1,
              })
            }
            className="w-full h-8 px-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">Todas las agencias</option>
            {agencias.map((a: Agencia) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
