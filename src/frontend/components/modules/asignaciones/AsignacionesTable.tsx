// src/frontend/components/modules/asignaciones/AsignacionesTable.tsx
// Tabla de custodia y trazabilidad de asignación de equipos TI (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { Table, Column, Badge, Button } from '@/frontend/components/ui';
import {
  Laptop,
  Building2,
  Calendar,
  History,
  ArrowRightLeft,
  Printer,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  BookOpen,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';

export interface AsignacionesTableProps {
  search: string;
  custodiaFilter: string;
  agenciaFilter: string;
  tipoEquipoFilter: string;
  onAssignOrReassign: (equipo: EquipoWithRelations) => void;
  onViewHistory: (equipo: EquipoWithRelations) => void;
  onPrintActa: (equipo: EquipoWithRelations) => void;
  onRegisterBitacora?: (equipo: EquipoWithRelations) => void;
}

export function AsignacionesTable({
  search,
  custodiaFilter,
  agenciaFilter,
  tipoEquipoFilter,
  onAssignOrReassign,
  onViewHistory,
  onPrintActa,
  onRegisterBitacora,
}: AsignacionesTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_asignaciones');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  // Reset a página 1 al cambiar filtros de búsqueda
  useEffect(() => {
    setPage(1);
  }, [search, custodiaFilter, agenciaFilter, tipoEquipoFilter]);

  const { data, isLoading } = useEquipos({
    page: 1,
    pageSize: 300,
    search: search || undefined,
    tipoEquipoId: tipoEquipoFilter ? Number(tipoEquipoFilter) : undefined,
  });

  const rawEquipos =
    data && 'data' in data && Array.isArray(data.data) ? (data.data as EquipoWithRelations[]) : [];

  // Filtrado adicional por custodia y agencia
  const filteredEquipos = useMemo(() => {
    return rawEquipos.filter((eq) => {
      if (custodiaFilter === 'asignado' && !eq.funcionario_id) return false;
      if (custodiaFilter === 'disponible' && eq.funcionario_id) return false;

      if (agenciaFilter) {
        if (!eq.funcionario?.agenciaId || String(eq.funcionario.agenciaId) !== agenciaFilter) {
          return false;
        }
      }

      return true;
    });
  }, [rawEquipos, custodiaFilter, agenciaFilter]);

  const totalRecords = filteredEquipos.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedEquipos = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEquipos.slice(start, start + pageSize);
  }, [filteredEquipos, page, pageSize]);

  const formatDate = (dateVal: string | Date | null) => {
    if (!dateVal) return '-';
    return new Date(dateVal).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const columns: Column<EquipoWithRelations>[] = [
    {
      id: 'etiqueta',
      header: 'Código Activo',
      accessorKey: 'numero_etiqueta',
      defaultWidth: 140,
      minWidth: 100,
      cell: (row: EquipoWithRelations) => (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
            <Laptop className="w-3.5 h-3.5 shrink-0" />
            <span>{row.numero_etiqueta}</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {row.tipo_equipo?.nombre || 'Equipo'}
          </span>
        </div>
      ),
    },
    {
      id: 'modelo',
      header: 'Marca y Modelo',
      defaultWidth: 180,
      minWidth: 130,
      cell: (row: EquipoWithRelations) => (
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {row.marca?.nombre} {row.modelo?.nombre}
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            S/N: {row.numero_serie || 'No registrado'}
          </span>
        </div>
      ),
    },
    {
      id: 'custodio',
      header: 'Custodio Responsable',
      defaultWidth: 200,
      minWidth: 140,
      cell: (row: EquipoWithRelations) =>
        row.funcionario ? (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0">
              {row.funcionario.nombre.charAt(0)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                {row.funcionario.nombre}
              </span>
              <span className="text-[10px] text-slate-400 truncate">
                {row.funcionario.departamento_area || 'Área general'}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-medium">
            <PackageOpen className="w-3.5 h-3.5 shrink-0" />
            <span>En Almacén TI / Stock</span>
          </div>
        ),
    },
    {
      id: 'agencia',
      header: 'Agencia / Ubicación',
      defaultWidth: 180,
      minWidth: 130,
      cell: (row: EquipoWithRelations) =>
        row.funcionario?.agencia ? (
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 font-medium">
              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{row.funcionario.agencia.nombre}</span>
            </div>
            <span className="text-[10px] text-slate-400">
              {row.funcionario.agencia.sucursal?.nombre || 'Regional'}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Sede Central - TI</span>
        ),
    },
    {
      id: 'estado_custodia',
      header: 'Estado Custodia',
      defaultWidth: 120,
      minWidth: 90,
      cell: (row: EquipoWithRelations) =>
        row.funcionario_id ? (
          <Badge variant="success" className="text-[10px] py-0.5 px-1.5">Asignado</Badge>
        ) : (
          <Badge variant="info" className="text-[10px] py-0.5 px-1.5">En Almacén</Badge>
        ),
    },
    {
      id: 'fecha',
      header: 'Fecha Reg.',
      defaultWidth: 110,
      minWidth: 80,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center gap-1 text-xs text-slate-500 font-mono">
          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{formatDate(row.fecha_ingreso || row.createdAt)}</span>
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 150,
      minWidth: 120,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center justify-end gap-1">
          {/* Asignar o Reasignar */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAssignOrReassign(row)}
            title={row.funcionario_id ? 'Reasignar / Devolver custodia' : 'Asignar a funcionario'}
            className="h-7 px-2 text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
          >
            <ArrowRightLeft className="w-3 h-3 mr-1" />
            <span>{row.funcionario_id ? 'Reasignar' : 'Asignar'}</span>
          </Button>

          {/* Historial de Trazabilidad */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewHistory(row)}
            title="Ver trazabilidad y seguimiento histórico"
            className="h-7 w-7 p-1 text-slate-500 hover:text-indigo-600"
          >
            <History className="w-3.5 h-3.5" />
          </Button>

          {/* Registrar evento técnico en bitácora */}
          {onRegisterBitacora && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRegisterBitacora(row)}
              title="Registrar evento en bitácora"
              className="h-7 w-7 p-1 text-slate-500 hover:text-[#0078d4]"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </Button>
          )}

          {/* Imprimir Acta */}
          {row.funcionario_id && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPrintActa(row)}
              title="Imprimir Acta de Asignación y Entrega"
              className="h-7 w-7 p-1 text-slate-500 hover:text-emerald-600"
            >
              <Printer className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <Table
          tableId="asignaciones"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedEquipos}
          isLoading={isLoading}
          emptyMessage="No se encontraron registros de asignación con los filtros aplicados"
        />

        {/* Barra de Paginación Integrada, Compacta y Completa */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 text-xs gap-2 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3 text-slate-500 text-[11px]">
            <span>
              {totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {Math.min(page * pageSize, totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {totalRecords}
                  </strong>{' '}
                  activos
                </>
              ) : (
                '0 registros'
              )}
            </span>

            {/* Selector de Filas por Página (10, 20, 50, 100) */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 hidden sm:inline">Mostrar:</span>
              <select
                suppressHydrationWarning
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  setPage(1);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('arkora_page_size_asignaciones', String(newSize));
                  }
                }}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value={10}>10 filas</option>
                <option value={20}>20 filas</option>
                <option value={50}>50 filas</option>
                <option value={100}>100 filas</option>
              </select>
            </div>
          </div>

          {/* Botones de Navegación Anterior / Siguiente */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>

              <span className="px-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Pág. {page} de {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
