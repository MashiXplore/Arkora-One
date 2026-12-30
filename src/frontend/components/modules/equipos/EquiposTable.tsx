// src/frontend/components/modules/equipos/EquiposTable.tsx
// Tabla de equipos con ordenamiento, búsqueda, paginación y estado operativo
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { useEquipos, useDeleteEquipo } from '@/frontend/hooks/useEquipos';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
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
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditEquipo = canUpdate('inventory');
  const canDeleteEquipo = canDelete('inventory');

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
      cell: (row: EquipoWithRelations) => {
        const badgeStyles: Record<EstadoOperativoType, string> = {
          operativo:
            'bg-[#dff6dd] dark:bg-[#107c10]/20 text-[#107c10] dark:text-[#a8e5a7] border border-[#a8e5a7]',
          en_mantenimiento:
            'bg-[#fff4ce] dark:bg-[#795e00]/20 text-[#795e00] dark:text-[#fce100] border border-[#ecd27a]',
          de_baja:
            'bg-[#fde7e9] dark:bg-[#d83b01]/20 text-[#d83b01] dark:text-[#ffaa8a] border border-[#f3b2b8]',
          en_desuso:
            'bg-[#f4f3f2] dark:bg-[#252726] text-[#605e5c] dark:text-[#a19f9d] border border-[#edebe9] dark:border-[#2f3130]',
        };
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
              badgeStyles[row.estado_operativo] || badgeStyles.operativo
            }`}
          >
            {formatStatusLabel(row.estado_operativo)}
          </span>
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      accessorKey: 'id' as keyof EquipoWithRelations,
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: EquipoWithRelations) => (
        <div className="flex items-center gap-1 justify-end">
          {canEditEquipo && (
            <button
              onClick={() => onEdit(row)}
              title="Editar equipo"
              className="h-7 w-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#0078d4] hover:bg-[#eff6fc] dark:hover:bg-[#002e5a]/40 transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canDeleteEquipo && (
            <button
              onClick={() => setItemToDelete(row)}
              title="Eliminar equipo"
              className="h-7 w-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#d83b01] hover:bg-[#fde7e9] dark:hover:bg-[#d83b01]/20 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <Table
          tableId="equipos"
          enableColumnResizing={true}
          columns={columns}
          data={equipos}
          isLoading={isLoading}
          emptyMessage="No se encontraron equipos con los filtros seleccionados"
        />

        {/* Barra de Paginación Integrada Fluent UI v9 */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-2 border-t border-[#edebe9] dark:border-[#2f3130] text-xs gap-2 bg-[#faf9f8] dark:bg-[#252726]">
          <div className="flex items-center gap-3 text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
            <span>
              {pagination && pagination.totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {Math.min(page * pageSize, pagination.totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {pagination.totalRecords}
                  </strong>{' '}
                  equipos
                </>
              ) : (
                '0 equipos registrados'
              )}
            </span>

            {/* Selector de Filas por Página (10, 20, 50, 100) */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-[#edebe9] dark:border-[#2f3130]">
              <span className="text-[11px] text-[#8a8886] hidden sm:inline">Mostrar:</span>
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
                className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] cursor-pointer"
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
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] font-medium flex items-center gap-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <span className="px-2 text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                Pág. {pagination.page} de {pagination.totalPages}
              </span>

              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages}
                className="px-2 py-0.5 h-6 text-[11px] font-medium flex items-center gap-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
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
