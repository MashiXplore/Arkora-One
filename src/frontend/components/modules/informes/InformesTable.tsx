// src/frontend/components/modules/informes/InformesTable.tsx
// Tabla de Informes Técnicos con paginación, redimensión interactiva y persistencia (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useInformes, useDeleteInforme } from '@/frontend/hooks/useOrdenes';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  FileText,
  Printer,
  Eye,
  Edit2,
  Trash2,
  Laptop,
  User,
  Wrench,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import type { InformeWithRelations } from '@/types/orden.types';

export interface InformesTableProps {
  search: string;
  tipoFilter: string;
  agenciaFilter: string;
  onViewDetail: (id: number) => void;
  onEdit?: (informe: InformeWithRelations) => void;
  onPrint: (informe: InformeWithRelations) => void;
}

export function InformesTable({
  search,
  tipoFilter,
  agenciaFilter,
  onViewDetail,
  onEdit,
  onPrint,
}: InformesTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditInforme = canUpdate('informes');
  const canDeleteInforme = canDelete('informes');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_informes');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);
  const [itemToDelete, setItemToDelete] = useState<InformeWithRelations | null>(null);

  // Reset a página 1 al cambiar filtros de búsqueda
  useEffect(() => {
    setPage(1);
  }, [search, tipoFilter, agenciaFilter]);

  const { data, isLoading } = useInformes({
    page: 1,
    pageSize: 300,
    search: search || undefined,
    agenciaId: agenciaFilter ? Number(agenciaFilter) : undefined,
  });

  const deleteMutation = useDeleteInforme();

  const rawInformes =
    data && 'data' in data && Array.isArray(data.data)
      ? (data.data as InformeWithRelations[])
      : [];

  // Filtrado local por tipo/clasificación
  const filteredInformes = useMemo(() => {
    return rawInformes.filter((inf) => {
      if (tipoFilter && !inf.tipo_informe.toLowerCase().includes(tipoFilter.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [rawInformes, tipoFilter]);

  const totalRecords = filteredInformes.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedInformes = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredInformes.slice(start, start + pageSize);
  }, [filteredInformes, page, pageSize]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const res = await deleteMutation.mutateAsync(itemToDelete.id);
      if (res.success) {
        showToast.success('Informe técnico eliminado correctamente');
      } else {
        showToast.error(res.error?.message ?? 'Error al eliminar informe');
      }
    } catch {
      showToast.error('Error al procesar la solicitud');
    } finally {
      setItemToDelete(null);
    }
  };

  const formatDate = (dateVal: string | Date | null) => {
    if (!dateVal) return '-';
    return new Date(dateVal).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getTipoBadge = (tipo: string) => {
    const lower = tipo.toLowerCase();
    if (lower.includes('grave') || lower.includes('falla')) {
      return <Badge variant="danger" className="text-[10px] py-0.5 px-1.5">{tipo}</Badge>;
    }
    if (lower.includes('pieza') || lower.includes('repuesto')) {
      return <Badge variant="warning" className="text-[10px] py-0.5 px-1.5">{tipo}</Badge>;
    }
    if (lower.includes('baja') || lower.includes('obsolescencia')) {
      return <Badge variant="danger" className="text-[10px] py-0.5 px-1.5">{tipo}</Badge>;
    }
    if (lower.includes('diagnostico') || lower.includes('evaluacion')) {
      return <Badge variant="info" className="text-[10px] py-0.5 px-1.5">{tipo}</Badge>;
    }
    return <Badge variant="neutral" className="text-[10px] py-0.5 px-1.5">{tipo}</Badge>;
  };

  const columns: Column<InformeWithRelations>[] = [
    {
      id: 'referencia',
      header: 'Referencia / Título',
      accessorKey: 'titulo',
      defaultWidth: 240,
      minWidth: 160,
      cell: (row: InformeWithRelations) => (
        <div className="flex flex-col min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onViewDetail(row.id)}
            className="justify-start px-0 py-0 h-auto text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 hover:underline hover:bg-transparent text-left"
            title="Ver informe completo"
          >
            <span className="break-words">{row.titulo}</span>
          </Button>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              INF-{String(row.id).padStart(5, '0')}
            </span>
            {row.orden && (
              <span className="font-mono text-[10px] text-slate-400">
                Ord: {row.orden.numero_orden}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'fecha',
      header: 'Fecha',
      accessorKey: 'fecha',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: InformeWithRelations) => (
        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs">
          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{formatDate(row.fecha)}</span>
        </div>
      ),
    },
    {
      id: 'equipo',
      header: 'Equipo Auditado',
      defaultWidth: 180,
      minWidth: 130,
      cell: (row: InformeWithRelations) => (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Laptop className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span>{row.orden?.equipo?.numero_etiqueta || 'S/N'}</span>
          </div>
          <span className="text-[11px] text-slate-400 truncate">
            {row.orden?.equipo?.marca?.nombre} {row.orden?.equipo?.modelo?.nombre}
          </span>
        </div>
      ),
    },
    {
      id: 'funcionario',
      header: 'Funcionario / Agencia',
      defaultWidth: 180,
      minWidth: 130,
      cell: (row: InformeWithRelations) => (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
            <User className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{row.orden?.funcionario?.nombre || 'General'}</span>
          </div>
          <span className="text-[11px] text-slate-400 truncate">
            {row.orden?.funcionario?.agencia?.nombre || 'Agencia no reg.'}
          </span>
        </div>
      ),
    },
    {
      id: 'tipo_informe',
      header: 'Clasificación',
      accessorKey: 'tipo_informe',
      defaultWidth: 140,
      minWidth: 100,
      cell: (row: InformeWithRelations) => getTipoBadge(row.tipo_informe),
    },
    {
      id: 'dictamen',
      header: 'Diagnóstico / Solución',
      accessorKey: 'diagnostico_final',
      defaultWidth: 200,
      minWidth: 140,
      cell: (row: InformeWithRelations) => (
        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
          {row.diagnostico_final || row.solucion_aplicada || row.descripcion || '-'}
        </p>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 110,
      minWidth: 90,
      cell: (row: InformeWithRelations) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewDetail(row.id)}
            title="Ver informe técnico"
            className="h-7 w-7 p-1 text-slate-500 hover:text-blue-600"
          >
            <Eye className="w-3.5 h-3.5" />
          </Button>

          {onEdit && canEditInforme && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(row)}
              title="Editar informe técnico"
              className="h-7 w-7 p-1 text-slate-500 hover:text-amber-600"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPrint(row)}
            title="Imprimir informe oficial"
            className="h-7 w-7 p-1 text-slate-500 hover:text-emerald-600"
          >
            <Printer className="w-3.5 h-3.5" />
          </Button>

          {canDeleteInforme && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setItemToDelete(row)}
              title="Eliminar informe"
              className="h-7 w-7 p-1 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <Table
          tableId="informes"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedInformes}
          isLoading={isLoading}
          emptyMessage="No se encontraron informes técnicos con los filtros seleccionados"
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
                  informes
                </>
              ) : (
                '0 informes registrados'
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
                    localStorage.setItem('arkora_page_size_informes', String(newSize));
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

      {/* Diálogo de Eliminación */}
      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
        title="¿Eliminar Informe Técnico?"
        message={`¿Estás seguro de eliminar el informe ${itemToDelete?.titulo}? Esta acción es irreversible.`}
        confirmText="Eliminar Informe"
        cancelText="Cancelar"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
