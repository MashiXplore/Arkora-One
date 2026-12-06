// src/frontend/components/modules/reports/ReportsTable.tsx
// Componente de tabla con columnas dinámicas adaptadas al tipo de reporte seleccionado
// Cumple con la Regla 9 de AGENTS.md: Búsqueda en vivo, paginación, columnas personalizables
// Skill: react-modernization

'use client';

import React, { useMemo } from 'react';
import { Table, type Column, Badge } from '@/frontend/components/ui';
import type { ReportResult, ReportType } from '@/types/report.types';
import { ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';

interface ReportsTableProps {
  reportResult: ReportResult | null;
  isLoading?: boolean;
  currentPage: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange?: (newSize: number) => void;
}

export function ReportsTable({
  reportResult,
  isLoading = false,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: ReportsTableProps) {
  const items = reportResult?.items || [];
  const total = reportResult?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const reportType = reportResult?.reportType || 'inventario_general';

  // Generador dinámico de columnas según el reporte activo
  const columns = useMemo<Column<Record<string, unknown>>[]>(() => {
    switch (reportType) {
      // 1. INVENTARIO GENERAL
      case 'inventario_general':
        return [
          {
            header: 'Etiqueta / Activo',
            accessorKey: 'etiqueta',
            cell: (row) => (
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                {String(row.etiqueta)}
              </span>
            ),
          },
          {
            header: 'Tipo',
            accessorKey: 'tipo',
            cell: (row) => <span className="font-semibold text-slate-800 dark:text-slate-200">{String(row.tipo)}</span>,
          },
          {
            header: 'Marca y Modelo',
            cell: (row) => (
              <span className="text-slate-600 dark:text-slate-400">
                {String(row.marca)} {String(row.modelo)}
              </span>
            ),
          },
          {
            header: 'Serie',
            accessorKey: 'serie',
            cell: (row) => <span className="font-mono text-xs text-slate-500">{String(row.serie)}</span>,
          },
          {
            header: 'Estado',
            accessorKey: 'estado',
            cell: (row) => {
              const val = String(row.estado);
              const variant =
                val === 'operativo'
                  ? 'success'
                  : val === 'en_mantenimiento'
                  ? 'warning'
                  : 'danger';
              return <Badge variant={variant}>{val.replace('_', ' ').toUpperCase()}</Badge>;
            },
          },
          {
            header: 'Custodio Actual',
            accessorKey: 'custodio',
            cell: (row) => (
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {String(row.custodio)}
              </span>
            ),
          },
          {
            header: 'Agencia',
            accessorKey: 'agencia',
            cell: (row) => <span className="text-xs text-slate-500">{String(row.agencia)}</span>,
          },
          {
            header: 'Ingreso',
            accessorKey: 'fechaIngreso',
            cell: (row) => <span className="text-xs text-slate-400 font-mono">{String(row.fechaIngreso)}</span>,
          },
        ];

      // 2. OBSOLESCENCIA
      case 'equipos_obsolescencia':
        return [
          {
            header: 'Etiqueta',
            accessorKey: 'etiqueta',
            cell: (row) => (
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                {String(row.etiqueta)}
              </span>
            ),
          },
          {
            header: 'Equipo',
            cell: (row) => (
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {String(row.tipo)} - {String(row.marca)} {String(row.modelo)}
              </span>
            ),
          },
          {
            header: 'Fecha Ingreso',
            accessorKey: 'fechaIngreso',
            cell: (row) => <span className="font-mono text-xs">{String(row.fechaIngreso)}</span>,
          },
          {
            header: 'Antigüedad',
            accessorKey: 'antiguedadAnios',
            cell: (row) => (
              <span className="font-bold text-rose-600 dark:text-rose-400 font-mono">
                {String(row.antiguedadAnios)} años
              </span>
            ),
          },
          {
            header: 'Nivel de Riesgo',
            accessorKey: 'nivelRiesgo',
            cell: (row) => <Badge variant="danger">{String(row.nivelRiesgo)}</Badge>,
          },
          {
            header: 'Custodio Actual',
            accessorKey: 'custodio',
            cell: (row) => <span>{String(row.custodio)}</span>,
          },
          {
            header: 'Agencia',
            accessorKey: 'agencia',
            cell: (row) => <span className="text-xs text-slate-500">{String(row.agencia)}</span>,
          },
        ];

      // 3. STOCK BODEGA
      case 'equipos_stock':
        return [
          {
            header: 'Etiqueta',
            accessorKey: 'etiqueta',
            cell: (row) => (
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {String(row.etiqueta)}
              </span>
            ),
          },
          {
            header: 'Tipo',
            accessorKey: 'tipo',
            cell: (row) => <span className="font-semibold">{String(row.tipo)}</span>,
          },
          {
            header: 'Marca y Modelo',
            cell: (row) => (
              <span>
                {String(row.marca)} {String(row.modelo)}
              </span>
            ),
          },
          {
            header: 'Serie',
            accessorKey: 'serie',
            cell: (row) => <span className="font-mono text-xs">{String(row.serie)}</span>,
          },
          {
            header: 'Disponibilidad',
            accessorKey: 'estado',
            cell: () => <Badge variant="success">DISPONIBLE</Badge>,
          },
          {
            header: 'Ubicación',
            accessorKey: 'ubicacion',
            cell: (row) => <span className="text-xs font-semibold text-slate-600">{String(row.ubicacion)}</span>,
          },
          {
            header: 'Observaciones',
            accessorKey: 'observaciones',
            cell: (row) => <span className="text-xs text-slate-500 italic">{String(row.observaciones)}</span>,
          },
        ];

      // 4. PADRÓN DE DOTACIÓN
      case 'dotacion_funcionarios':
        return [
          {
            header: 'Funcionario',
            accessorKey: 'funcionario',
            cell: (row) => (
              <div className="flex flex-col">
                <span className="font-bold text-slate-900 dark:text-white">{String(row.funcionario)}</span>
                <span className="text-[11px] text-slate-400">{String(row.cargo)}</span>
              </div>
            ),
          },
          {
            header: 'Área / Depto',
            accessorKey: 'area',
            cell: (row) => <span className="text-xs">{String(row.area)}</span>,
          },
          {
            header: 'Agencia',
            accessorKey: 'agencia',
            cell: (row) => <span className="text-xs font-medium">{String(row.agencia)}</span>,
          },
          {
            header: 'Equipos Asignados',
            accessorKey: 'totalEquipos',
            cell: (row) => {
              const qty = Number(row.totalEquipos);
              return (
                <span
                  className={`font-black font-mono px-2 py-0.5 rounded text-xs ${
                    qty > 0
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {qty} eq.
                </span>
              );
            },
          },
          {
            header: 'Detalle de Activos',
            accessorKey: 'detalleEquipos',
            cell: (row) => (
              <span className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1" title={String(row.detalleEquipos)}>
                {String(row.detalleEquipos)}
              </span>
            ),
          },
        ];

      // 5. ÓRDENES DE MANTENIMIENTO
      case 'ordenes_mantenimiento':
        return [
          {
            header: 'Nro. Orden',
            accessorKey: 'numeroOrden',
            cell: (row) => (
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                {String(row.numeroOrden)}
              </span>
            ),
          },
          {
            header: 'Fecha',
            accessorKey: 'fecha',
            cell: (row) => <span className="font-mono text-xs">{String(row.fecha)}</span>,
          },
          {
            header: 'Servicio',
            accessorKey: 'servicio',
            cell: (row) => <span className="text-xs font-semibold">{String(row.servicio)}</span>,
          },
          {
            header: 'Prioridad',
            accessorKey: 'prioridad',
            cell: (row) => {
              const p = String(row.prioridad);
              const variant = p === 'URGENTE' || p === 'ALTA' ? 'danger' : 'info';
              return <Badge variant={variant}>{p}</Badge>;
            },
          },
          {
            header: 'Estado',
            accessorKey: 'estado',
            cell: (row) => {
              const st = String(row.estado);
              const variant = st === 'FINALIZADO' || st === 'ENTREGADO' ? 'success' : 'warning';
              return <Badge variant={variant}>{st}</Badge>;
            },
          },
          {
            header: 'Equipo Afectado',
            accessorKey: 'equipo',
            cell: (row) => <span className="text-xs text-slate-700 dark:text-slate-300">{String(row.equipo)}</span>,
          },
          {
            header: 'Solicitante',
            accessorKey: 'solicitante',
            cell: (row) => <span className="text-xs">{String(row.solicitante)}</span>,
          },
          {
            header: 'Técnico Responsable',
            accessorKey: 'tecnico',
            cell: (row) => <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{String(row.tecnico)}</span>,
          },
        ];

      // 6. PRODUCTIVIDAD TÉCNICA
      case 'productividad_tecnicos':
        return [
          {
            header: 'Técnico',
            accessorKey: 'tecnico',
            cell: (row) => (
              <div className="flex flex-col">
                <span className="font-bold text-slate-900 dark:text-white">{String(row.tecnico)}</span>
                <span className="text-[11px] text-slate-400">{String(row.email)}</span>
              </div>
            ),
          },
          {
            header: 'Órdenes Totales',
            accessorKey: 'ordenesAsignadas',
            cell: (row) => <span className="font-mono font-bold text-center block">{String(row.ordenesAsignadas)}</span>,
          },
          {
            header: 'Resueltas',
            accessorKey: 'ordenesResueltas',
            cell: (row) => (
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-center block">
                {String(row.ordenesResueltas)}
              </span>
            ),
          },
          {
            header: 'En Proceso',
            accessorKey: 'ordenesEnProceso',
            cell: (row) => (
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-center block">
                {String(row.ordenesEnProceso)}
              </span>
            ),
          },
          {
            header: 'Informes Emitidos',
            accessorKey: 'informesGenerados',
            cell: (row) => <span className="font-mono text-center block">{String(row.informesGenerados)}</span>,
          },
          {
            header: 'Tasa Resolución',
            accessorKey: 'tasaResolucion',
            cell: (row) => (
              <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400">
                {String(row.tasaResolucion)}
              </span>
            ),
          },
          {
            header: 'Rendimiento',
            accessorKey: 'rendimiento',
            cell: (row) => {
              const r = String(row.rendimiento);
              return <Badge variant={r === 'Excelente' ? 'success' : 'warning'}>{r}</Badge>;
            },
          },
        ];

      // 7. EQUIPOS REINCIDENTES
      case 'equipos_reincidentes':
        return [
          {
            header: 'Etiqueta',
            accessorKey: 'etiqueta',
            cell: (row) => (
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {String(row.etiqueta)}
              </span>
            ),
          },
          {
            header: 'Equipo',
            cell: (row) => (
              <span className="font-semibold">
                {String(row.tipo)} {String(row.marca)} {String(row.modelo)}
              </span>
            ),
          },
          {
            header: 'Ingresos a Taller',
            accessorKey: 'totalIngresos',
            cell: (row) => (
              <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 text-sm">
                {String(row.totalIngresos)} fallas
              </span>
            ),
          },
          {
            header: 'Último Ingreso',
            accessorKey: 'ultimaFalla',
            cell: (row) => <span className="font-mono text-xs">{String(row.ultimaFalla)}</span>,
          },
          {
            header: 'Custodio Actual',
            accessorKey: 'custodio',
            cell: (row) => <span>{String(row.custodio)}</span>,
          },
          {
            header: 'Dictamen / Recomendación',
            accessorKey: 'recomendacion',
            cell: (row) => <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{String(row.recomendacion)}</span>,
          },
        ];

      // 8. BAJAS / RAEE
      case 'bajas_raee':
        return [
          {
            header: 'Etiqueta',
            accessorKey: 'etiqueta',
            cell: (row) => (
              <span className="font-mono font-bold text-red-600 dark:text-red-400">
                {String(row.etiqueta)}
              </span>
            ),
          },
          {
            header: 'Equipo',
            cell: (row) => (
              <span>
                {String(row.tipo)} {String(row.marca)} {String(row.modelo)}
              </span>
            ),
          },
          {
            header: 'Serie',
            accessorKey: 'serie',
            cell: (row) => <span className="font-mono text-xs">{String(row.serie)}</span>,
          },
          {
            header: 'Condición',
            accessorKey: 'estado',
            cell: (row) => <Badge variant="danger">{String(row.estado)}</Badge>,
          },
          {
            header: 'Motivo de Baja',
            accessorKey: 'motivo',
            cell: (row) => <span className="text-xs text-slate-600 dark:text-slate-400">{String(row.motivo)}</span>,
          },
          {
            header: 'Disposición',
            accessorKey: 'disposicion',
            cell: (row) => <span className="text-xs font-medium text-slate-500">{String(row.disposicion)}</span>,
          },
        ];

      // 9. INFORMES TÉCNICOS
      case 'informes_tecnicos':
        return [
          {
            header: 'Nro. Orden',
            accessorKey: 'orden',
            cell: (row) => (
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                {String(row.orden)}
              </span>
            ),
          },
          {
            header: 'Título del Informe',
            accessorKey: 'titulo',
            cell: (row) => <span className="font-semibold text-slate-900 dark:text-white">{String(row.titulo)}</span>,
          },
          {
            header: 'Tipo',
            accessorKey: 'tipoInforme',
            cell: (row) => <Badge variant="info">{String(row.tipoInforme)}</Badge>,
          },
          {
            header: 'Fecha',
            accessorKey: 'fecha',
            cell: (row) => <span className="font-mono text-xs">{String(row.fecha)}</span>,
          },
          {
            header: 'Técnico Perito',
            accessorKey: 'tecnico',
            cell: (row) => <span className="font-medium text-xs">{String(row.tecnico)}</span>,
          },
          {
            header: 'Equipo',
            accessorKey: 'equipo',
            cell: (row) => <span className="text-xs text-slate-600">{String(row.equipo)}</span>,
          },
          {
            header: 'Solución Aplicada',
            accessorKey: 'solucion',
            cell: (row) => <span className="text-xs text-emerald-700 dark:text-emerald-400 truncate max-w-xs">{String(row.solucion)}</span>,
          },
        ];

      default:
        return [];
    }
  }, [reportType]);

  return (
    <div className="space-y-2">
      {/* Resumen del Reporte Activo */}
      {reportResult?.summary && (
        <div className="flex items-center justify-between px-3.5 py-2 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/40 rounded-xl text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-blue-900 dark:text-blue-200">{reportResult.title}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-600 dark:text-slate-300">
              {reportResult.summary.etiquetaPrimaria}:{' '}
              <strong className="text-blue-700 dark:text-blue-300">
                {reportResult.summary.valorPrimario}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">
              {reportResult.summary.etiquetaSecundaria}:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {reportResult.summary.valorSecundario}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Tabla Atómica con Columnas Personalizables y Redimensión Persistente */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <Table
          tableId={`reports_${reportType}`}
          enableColumnResizing={true}
          columns={columns}
          data={items}
          isLoading={isLoading}
          emptyMessage="No se encontraron registros para los filtros seleccionados"
          allowColumnToggle={true}
        />

        {/* Paginador Compacto Estándar Regla 15 */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 text-xs gap-2 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3 text-slate-500 text-[11px]">
            <span>
              {total > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(currentPage - 1) * pageSize + 1}
                  </strong>{' '}
                  al{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {Math.min(currentPage * pageSize, total)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {total}
                  </strong>{' '}
                  registros
                </>
              ) : (
                '0 registros encontrados'
              )}
            </span>

            {/* Selector de Filas por Página */}
            {onPageSizeChange && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 hidden sm:inline">Mostrar:</span>
                <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value={10}>10 filas</option>
                  <option value={20}>20 filas</option>
                  <option value={50}>50 filas</option>
                  <option value={100}>100 filas</option>
                </select>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isLoading}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <span className="px-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Pág. {currentPage} de {totalPages}
              </span>

              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isLoading}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
