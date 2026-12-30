// src/frontend/components/modules/funcionarios/FuncionariosTable.tsx
// Tabla de funcionarios con paginación en servidor, redimensión interactiva y persistencia (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect } from 'react';
import { useFuncionarios, useDeleteFuncionario } from '@/frontend/hooks/useFuncionarios';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, ChevronLeft, ChevronRight, Mail, Phone, Building2 } from 'lucide-react';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';

export interface FuncionariosTableProps {
  search: string;
  sucursalFilter: string;
  agenciaFilter: string;
  cargoFilter: string;
  estadoFilter: string;
  onEdit: (funcionario: FuncionarioWithRelations) => void;
}

export function FuncionariosTable({
  search,
  sucursalFilter,
  agenciaFilter,
  cargoFilter,
  estadoFilter,
  onEdit,
}: FuncionariosTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [itemToDelete, setItemToDelete] = useState<FuncionarioWithRelations | null>(null);
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditFunc = canUpdate('funcionarios');
  const canDeleteFunc = canDelete('funcionarios');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_funcionarios');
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
  }, [search, sucursalFilter, agenciaFilter, cargoFilter, estadoFilter]);

  const { data, isLoading } = useFuncionarios({
    page,
    pageSize,
    search: search || undefined,
    sucursalId: sucursalFilter ? Number(sucursalFilter) : undefined,
    agenciaId: agenciaFilter ? Number(agenciaFilter) : undefined,
    cargoId: cargoFilter ? Number(cargoFilter) : undefined,
    estado: estadoFilter !== '' ? estadoFilter === 'true' : undefined,
  });

  const deleteMutation = useDeleteFuncionario();

  const funcionarios =
    data && 'data' in data && Array.isArray(data.data)
      ? (data.data as FuncionarioWithRelations[])
      : [];

  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(itemToDelete.id);
      if (result.success) {
        showToast.success('Funcionario eliminado correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión al eliminar');
    } finally {
      setItemToDelete(null);
    }
  };

  const columns: Column<FuncionarioWithRelations>[] = [
    {
      id: 'funcionario',
      header: 'Funcionario',
      accessorKey: 'nombre',
      defaultWidth: 230,
      minWidth: 160,
      cell: (row: FuncionarioWithRelations) => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold text-xs shrink-0">
            {row.nombre.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.nombre}</div>
            <div className="text-[11px] text-slate-400">{row.departamento_area || 'Sin departamento'}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'cargo',
      header: 'Cargo / Puesto',
      accessorKey: 'cargo',
      defaultWidth: 180,
      minWidth: 120,
      cell: (row: FuncionarioWithRelations) => (
        <span className="inline-flex items-center text-xs font-medium text-slate-800 dark:text-slate-200">
          {row.cargo?.nombre ?? 'Sin cargo'}
        </span>
      ),
    },
    {
      id: 'agencia_sucursal',
      header: 'Agencia y Sucursal',
      defaultWidth: 200,
      minWidth: 140,
      cell: (row: FuncionarioWithRelations) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>{row.agencia?.nombre ?? 'Sin agencia'}</span>
          </div>
          <div className="text-slate-400 pl-4.5 text-[11px]">
            {row.agencia?.sucursal?.nombre ?? 'Sucursal no asignada'}
          </div>
        </div>
      ),
    },
    {
      id: 'contacto',
      header: 'Contacto',
      accessorKey: 'correo',
      defaultWidth: 190,
      minWidth: 130,
      cell: (row: FuncionarioWithRelations) => (
        <div className="space-y-0.5 text-xs">
          {row.correo ? (
            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-[11px]">
              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="break-all">{row.correo}</span>
            </div>
          ) : null}
          {row.telefono ? (
            <div className="flex items-center gap-1 text-slate-500 text-[11px]">
              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{row.telefono}</span>
            </div>
          ) : null}
          {!row.correo && !row.telefono && (
            <span className="text-slate-400 text-[11px]">Sin datos de contacto</span>
          )}
        </div>
      ),
    },
    {
      id: 'estado',
      header: 'Estado',
      accessorKey: 'estado',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: FuncionarioWithRelations) => (
        <Badge variant={row.estado ? 'success' : 'danger'} className="text-[10px] py-0.5 px-1.5">
          {row.estado ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: FuncionarioWithRelations) => (
        <div className="flex items-center gap-0.5 justify-end">
          {canEditFunc && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(row)}
              title="Editar funcionario"
              className="h-7 w-7 p-1"
            >
              <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            </Button>
          )}
          {canDeleteFunc && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setItemToDelete(row)}
              title="Eliminar funcionario"
              className="h-7 w-7 p-1"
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
          tableId="funcionarios"
          enableColumnResizing={true}
          columns={columns}
          data={funcionarios}
          isLoading={isLoading}
          emptyMessage="No se encontraron funcionarios con los filtros seleccionados"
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
                  funcionarios
                </>
              ) : (
                '0 funcionarios registrados'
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
                    localStorage.setItem('arkora_page_size_funcionarios', String(newSize));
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
        title="Eliminar Funcionario"
        message={`¿Estás seguro de que deseas eliminar al funcionario "${itemToDelete?.nombre}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setItemToDelete(null)}
      />
    </div>
  );
}
