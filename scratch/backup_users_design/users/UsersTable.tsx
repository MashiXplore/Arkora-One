// src/frontend/components/modules/users/UsersTable.tsx
// Tabla de usuarios con ordenamiento, búsqueda, paginación y acciones CRUD (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect } from 'react';
import { useUsers, useDeleteUser } from '@/frontend/hooks/useUsers';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { UserWithRole } from '@/types/user.types';

export interface UsersTableProps {
  search: string;
  roleFilter: string;
  onEditUser: (user: UserWithRole) => void;
}

export function UsersTable({ search, roleFilter, onEditUser }: UsersTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_users');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);
  const [userToDelete, setUserToDelete] = useState<UserWithRole | null>(null);

  // Reset a página 1 al cambiar filtros de búsqueda
  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  const { data, isLoading } = useUsers({ page, pageSize, search });
  const deleteUserMutation = useDeleteUser();

  const rawUsers = data && 'data' in data ? (data.data as UserWithRole[]) : [];
  const pagination = data && 'pagination' in data ? data.pagination : null;

  // Filtrar por rol si se seleccionó en UsersFilters
  const users = roleFilter
    ? rawUsers.filter((u) => u.roleId === Number(roleFilter))
    : rawUsers;

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      const result = await deleteUserMutation.mutateAsync(userToDelete.id);
      if (result.success) {
        showToast.success('Usuario eliminado correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar usuario');
      }
    } catch {
      showToast.error('Error de conexión al eliminar usuario');
    } finally {
      setUserToDelete(null);
    }
  };

  const columns: Column<UserWithRole>[] = [
    {
      id: 'name',
      header: 'Nombre Completo',
      accessorKey: 'name',
      defaultWidth: 200,
      minWidth: 140,
      cell: (row: UserWithRole) => (
        <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.name}</span>
      ),
    },
    {
      id: 'username',
      header: 'Usuario',
      accessorKey: 'username',
      defaultWidth: 150,
      minWidth: 110,
      cell: (row: UserWithRole) => (
        <span className="text-slate-600 dark:text-slate-400 font-mono text-xs">@{row.username}</span>
      ),
    },
    {
      id: 'email',
      header: 'Correo Electrónico',
      accessorKey: 'email',
      defaultWidth: 220,
      minWidth: 150,
      cell: (row: UserWithRole) => (
        <span className="text-slate-600 dark:text-slate-300 text-xs break-all">{row.email}</span>
      ),
    },
    {
      id: 'role',
      header: 'Rol de Sistema',
      defaultWidth: 130,
      minWidth: 100,
      cell: (row: UserWithRole) => {
        const roleName = row.role?.name || 'Solicitante';
        const variantMap: Record<string, 'info' | 'warning' | 'danger' | 'neutral'> = {
          Administrador: 'danger',
          Técnico: 'info',
          Supervisor: 'warning',
          Solicitante: 'neutral',
        };
        return <Badge variant={variantMap[roleName] || 'neutral'} className="text-[10px] py-0.5 px-1.5">{roleName}</Badge>;
      },
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: UserWithRole) => (
        <Badge variant={row.isActive ? 'success' : 'danger'} className="text-[10px] py-0.5 px-1.5">
          {row.isActive ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: UserWithRole) => (
        <div className="flex items-center justify-end gap-0.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEditUser(row)}
            title="Editar usuario"
            className="h-7 w-7 p-1 text-slate-500 hover:text-blue-600"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            onClick={() => setUserToDelete(row)}
            title="Eliminar usuario"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <Table
          tableId="users"
          enableColumnResizing={true}
          columns={columns}
          data={users}
          isLoading={isLoading}
          emptyMessage="No hay usuarios registrados"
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
                  usuarios
                </>
              ) : (
                '0 usuarios registrados'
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
                    localStorage.setItem('arkora_page_size_users', String(newSize));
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

      {/* Modal de confirmación de eliminación */}
      <ConfirmDialog
        isOpen={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        onConfirm={handleDelete}
        title="¿Eliminar usuario?"
        message={`Esta acción desactivará al usuario ${userToDelete?.name} (@${userToDelete?.username}).`}
        confirmText="Eliminar Usuario"
        isLoading={deleteUserMutation.isPending}
      />
    </div>
  );
}
