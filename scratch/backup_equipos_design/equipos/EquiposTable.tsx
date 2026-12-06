// src/frontend/components/modules/equipos/EquiposTable.tsx
// Tabla de equipos con ordenamiento, búsqueda, paginación y estado operativo
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { useEquipos, useDeleteEquipo } from '@/frontend/hooks/useEquipos';
import { Table, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, ChevronLeft, ChevronRight, Laptop, User, Tag, Calendar } from 'lucide-react';
import type { EquipoWithRelations, EstadoOperativoType } from '@/types/equipo.types';

export interface EquiposTableProps {
  search: string;
  marcaFilter: string;
  tipoFilter: string;
  modeloFilter: string;
  estadoFilter: string;
  onEdit: (equipo: EquipoWithRelations) => void;
}

export function EquiposTable({
  search,
  marcaFilter,
  tipoFilter,
  modeloFilter,
  estadoFilter,
  onEdit,
}: EquiposTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [itemToDelete, setItemToDelete] = useState<EquipoWithRelations | null>(null);

  // Sincronizar pageSize tras la hidratación segura en cliente
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_equipos');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  // Reiniciar a la página 1 cuando cambie cualquier filtro
  useEffect(() => {
    setPage(1);
  }, [search, marcaFilter, tipoFilter, modeloFilter, estadoFilter]);

  const { data, isLoading } = useEquipos({
    page,
    pageSize,
    search: search || undefined,
    marcaId: marcaFilter ? Number(marcaFilter) : undefined,
    tipoEquipoId: tipoFilter ? Number(tipoFilter) : undefined,
    modeloId: modeloFilter ? Number(modeloFilter) : undefined,
    estadoOperativo: (estadoFilter as EstadoOperativoType) || undefined,
  });

  const deleteMutation = useDeleteEquipo();

  const equipos =
    data && 'data' in data && Array.isArray(data.data) ? (data.data as EquipoWithRelations[]) : [];

  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(itemToDelete.id);
      if (result.success) {
        showToast.success('Equipo eliminado correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión');
    } finally {
      setItemToDelete(null);
    }
  };

  const getStatusBadgeVariant = (status: EstadoOperativoType): 'success' | 'warning' | 'danger' | 'info' => {
    switch (status) {
      case 'operativo':
        return 'success';
      case 'en_mantenimiento':
        return 'warning';
      case 'de_baja':
        return 'danger';
      case 'en_desuso':
        return 'info';
      default:
        return 'info';
    }
  };

  const formatStatusLabel = (status: EstadoOperativoType) => {
    switch (status) {
      case 'operativo':
        return 'Operativo';
      case 'en_mantenimiento':
        return 'Mantenimiento';
      case 'de_baja':
        return 'De Baja';
      case 'en_desuso':
        return 'En Desuso';
      default:
        return status;
    }
  };

  const columns = [
    {
      id: 'codigo_etiqueta',
      header: 'Código / Etiqueta',
      accessorKey: 'numero_etiqueta' as keyof EquipoWithRelations,
      defaultWidth: 160,
      minWidth: 110,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Tag className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-slate-100 block break-words leading-tight">
              {row.numero_etiqueta}
            </span>
            {row.numero_serie && (
              <div className="text-[10px] text-slate-400 break-words leading-tight">
                S/N: {row.numero_serie}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'hardware',
      header: 'Hardware (Marca y Modelo)',
      accessorKey: 'modelo' as keyof EquipoWithRelations,
      defaultWidth: 200,
      minWidth: 130,
      cell: (row: EquipoWithRelations) => (
        <div className="space-y-0.5 text-xs">
          <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1.5 break-words leading-snug">
            <Laptop className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span className="break-words">
              {row.marca?.nombre} {row.modelo?.nombre}
            </span>
          </div>
          <div className="text-slate-400 text-[11px] pl-5 break-words leading-tight">
            {row.tipo_equipo?.nombre}
          </div>
        </div>
      ),
    },
    {
      id: 'custodio',
      header: 'Custodio / Funcionario',
      accessorKey: 'funcionario' as keyof EquipoWithRelations,
      defaultWidth: 180,
      minWidth: 120,
      cell: (row: EquipoWithRelations) => (
        <div className="text-xs">
          {row.funcionario ? (
            <div className="space-y-0.5">
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1.5 break-words leading-snug">
                <User className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                <span className="break-words">{row.funcionario.nombre}</span>
              </div>
              <div className="text-slate-400 text-[11px] pl-5 break-words leading-tight">
                {row.funcionario.agencia?.nombre || 'Sin agencia'}
              </div>
            </div>
          ) : (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Disponible
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'fecha_ingreso',
      header: 'Fecha Ingreso',
      accessorKey: 'fecha_ingreso' as keyof EquipoWithRelations,
      defaultWidth: 120,
      minWidth: 90,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="whitespace-nowrap text-[11px]">
            {row.fecha_ingreso
              ? new Date(row.fecha_ingreso).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : 'No registrada'}
          </span>
        </div>
      ),
    },
    {
      id: 'estado_operativo',
      header: 'Estado Operativo',
      accessorKey: 'estado_operativo' as keyof EquipoWithRelations,
      defaultWidth: 120,
      minWidth: 85,
      cell: (row: EquipoWithRelations) => (
        <Badge variant={getStatusBadgeVariant(row.estado_operativo)} className="text-[10px] py-0.5 px-1.5">
          {formatStatusLabel(row.estado_operativo)}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      accessorKey: 'id' as keyof EquipoWithRelations,
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button variant="ghost" size="sm" onClick={() => onEdit(row)} title="Editar equipo" className="h-7 w-7 p-1">
            <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setItemToDelete(row)} title="Eliminar equipo" className="h-7 w-7 p-1">
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <Table
          tableId="equipos"
          enableColumnResizing={true}
          columns={columns}
          data={equipos}
          isLoading={isLoading}
          emptyMessage="No se encontraron equipos con los filtros seleccionados"
        />

        {/* Barra de Paginación Integrada, Compacta y Completa */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 text-xs gap-2 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3 text-slate-500 text-[11px]">
            <span>
              {pagination && pagination.totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {Math.min(page * pageSize, pagination.totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {pagination.totalRecords}
                  </strong>{' '}
                  equipos
                </>
              ) : (
                '0 equipos registrados'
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
                    localStorage.setItem('arkora_page_size_equipos', String(newSize));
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

          {/* Botones de Navegación Anterior / Siguiente y Páginas */}
          {pagination && pagination.totalPages > 1 && (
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
                Pág. {pagination.page} de {pagination.totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages}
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

      {/* Diálogo de Confirmación */}
      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        title="Eliminar Equipo"
        message={`¿Estás seguro de que deseas eliminar el equipo "${itemToDelete?.numero_etiqueta}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setItemToDelete(null)}
      />
    </div>
  );
}
