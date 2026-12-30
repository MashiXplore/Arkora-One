// src/frontend/components/modules/users/UsersTable.tsx
// Tabla de usuarios con ordenamiento, búsqueda, paginación y acciones CRUD (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect } from 'react';
import { useUsers, useDeleteUser } from '@/frontend/hooks/useUsers';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { UserWithRole } from '@/types/user.types';

export interface UsersTableProps {
  search: string;
  roleFilter: string;
  onEditUser: (user: UserWithRole) => void;
}

export function UsersTable({ search, roleFilter, onEditUser }: UsersTableProps) {
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditUsers = canUpdate('users');
  const canDeleteUsers = canDelete('users');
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
        const roleBadgeStyles: Record<string, string> = {
          Administrador:
            'bg-[#f3effa] dark:bg-[#8764b8]/20 text-[#8764b8] dark:text-[#d8baff] border border-[#d8baff] dark:border-[#8764b8]/40',
          Técnico:
            'bg-[#eff6fc] dark:bg-[#0078d4]/20 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#0078d4]/40',
          Supervisor:
            'bg-[#e6f2f2] dark:bg-[#028388]/20 text-[#028388] dark:text-[#7fcfcf] border border-[#b2dede] dark:border-[#028388]/40',
          Solicitante:
            'bg-[#f4f3f2] dark:bg-[#252726] text-[#605e5c] dark:text-[#a19f9d] border border-[#edebe9] dark:border-[#2f3130]',
        };
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
              roleBadgeStyles[roleName] || roleBadgeStyles.Solicitante
            }`}
          >
            {roleName}
          </span>
        );
      },
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: UserWithRole) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
            row.isActive
              ? 'bg-[#dff6dd] dark:bg-[#107c10]/20 text-[#107c10] dark:text-[#a8e5a7] border border-[#a8e5a7] dark:border-[#107c10]/40'
              : 'bg-[#fde7e9] dark:bg-[#d83b01]/20 text-[#d83b01] dark:text-[#ffaa8a] border border-[#f3b2b8] dark:border-[#d83b01]/40'
          }`}
        >
          {row.isActive ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: UserWithRole) => (
        <div className="flex items-center justify-end gap-1">
          {canEditUsers && (
            <button
              onClick={() => onEditUser(row)}
              title="Editar usuario"
              className="h-7 w-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#0078d4] hover:bg-[#eff6fc] dark:hover:bg-[#002e5a]/40 transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canDeleteUsers && (
            <button
              className="h-7 w-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#d83b01] hover:bg-[#fde7e9] dark:hover:bg-[#d83b01]/20 transition-colors cursor-pointer"
              onClick={() => setUserToDelete(row)}
              title="Eliminar usuario"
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
          tableId="users"
          enableColumnResizing={true}
          columns={columns}
          data={users}
          isLoading={isLoading}
          emptyMessage="No hay usuarios registrados en el directorio"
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
                  usuarios
                </>
              ) : (
                '0 usuarios registrados'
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
                    localStorage.setItem('arkora_page_size_users', String(newSize));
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

          {/* Botones de Navegación Anterior / Siguiente */}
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
