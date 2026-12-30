// src/frontend/components/modules/users/RolesPermissionsTab.tsx
// Gestión de roles personalizados y matriz de permisos por Rol (RBAC)
// Skill: react-modernization, enterprise-ui-design

'use client';

import { useState } from 'react';
import {
  usePermissions,
  useUpdatePermission,
  useDeleteRole,
  useSeedDemoUsers,
} from '@/frontend/hooks/usePermissions';
import { useMyPermissions, normalizeRoleName } from '@/frontend/hooks/useAuth';
import { Table, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Shield, UserPlus, Check, X, Lock, Trash2 } from 'lucide-react';
import type { RoleWithPermissions, ModulePermission } from '@/types/role.types';

const BASE_ROLE_KEYS = new Set(['ADMINISTRADOR', 'TECNICO', 'SUPERVISOR', 'SOLICITANTE']);

export function RolesPermissionsTab() {
  const { data: roles, isLoading } = usePermissions();
  const { isAdmin, canUpdate, canDelete } = useMyPermissions();
  const updatePermissionMutation = useUpdatePermission();
  const deleteRoleMutation = useDeleteRole();
  const seedDemoUsersMutation = useSeedDemoUsers();

  const [roleToDelete, setRoleToDelete] = useState<RoleWithPermissions | null>(null);

  const canEditMatrix = isAdmin || canUpdate('users');
  const canDeleteRole = isAdmin || canDelete('users');

  const handleTogglePermission = async (
    role: RoleWithPermissions,
    moduleId: number,
    field: 'canCreate' | 'canRead' | 'canUpdate' | 'canDelete',
    currentValue: boolean
  ) => {
    if (!canEditMatrix || normalizeRoleName(role.name) === 'ADMINISTRADOR') return;
    try {
      await updatePermissionMutation.mutateAsync({
        roleId: role.id,
        moduleId,
        [field]: !currentValue,
      });
      showToast.success('Permiso actualizado');
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al actualizar el permiso');
    }
  };

  const handleDeleteRole = async () => {
    if (!roleToDelete) return;
    try {
      await deleteRoleMutation.mutateAsync(roleToDelete.id);
      showToast.success(`Rol "${roleToDelete.name}" eliminado`);
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'No se pudo eliminar el rol');
    } finally {
      setRoleToDelete(null);
    }
  };

  const handleSeedDemoUsers = async () => {
    try {
      await seedDemoUsersMutation.mutateAsync();
      showToast.success('Usuarios por defecto generados correctamente');
    } catch {
      showToast.error('Error al generar usuarios por defecto');
    }
  };

  const columns = [
    {
      id: 'rol',
      header: 'Rol de Sistema',
      defaultWidth: 220,
      cell: (row: RoleWithPermissions) => {
        const key = normalizeRoleName(row.name);
        const isRowAdmin = key === 'ADMINISTRADOR';
        const isBaseRole = BASE_ROLE_KEYS.has(key);
        const userCount = row._count?.users ?? 0;

        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1 rounded-[4px] bg-[#f3effa] dark:bg-[#8764b8]/20 text-[#8764b8] border border-[#d8baff] dark:border-[#8764b8]/40 shrink-0">
                  <Shield className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-xs text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                  {row.name}
                </span>
              </div>

              {!isBaseRole && canDeleteRole && (
                <button
                  type="button"
                  disabled={userCount > 0}
                  onClick={() => setRoleToDelete(row)}
                  title={
                    userCount > 0
                      ? 'Reasigna los usuarios de este rol antes de eliminarlo'
                      : 'Eliminar rol personalizado'
                  }
                  className="p-1 rounded-[4px] text-[#605e5c] hover:text-[#ba1a1a] hover:bg-[#fde7e9] disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] pl-6 break-words">
              {row.description || 'Sin descripción'}
            </span>

            <div className="pl-6 flex items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold bg-[#eff6fc] dark:bg-[#002e5a]/40 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
                {userCount} {userCount === 1 ? 'usuario' : 'usuarios'}
              </span>
              {isRowAdmin && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold bg-[#dff6dd] dark:bg-emerald-950/50 text-[#107c10] dark:text-emerald-300 border border-[#a8e0a4] dark:border-emerald-800">
                  <Lock className="w-2.5 h-2.5" />
                  Acceso Total
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: 'permisos',
      header: 'Permisos por Módulo',
      defaultWidth: 680,
      cell: (row: RoleWithPermissions) => {
        const isRowAdmin = normalizeRoleName(row.name) === 'ADMINISTRADOR';
        const locked = isRowAdmin || !canEditMatrix;

        return (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-1.5 py-1">
            {row.rolePermissions.map((permission: ModulePermission) => (
              <div
                key={permission.id}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-xs"
              >
                <span
                  className="font-medium text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] truncate min-w-0 flex-1"
                  title={permission.module.name}
                >
                  {permission.module.name}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Ver */}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      handleTogglePermission(row, permission.moduleId, 'canRead', permission.canRead)
                    }
                    className={`px-1.5 py-0.5 text-[10.5px] font-semibold rounded-[4px] border flex items-center gap-0.5 transition-colors ${
                      locked ? 'cursor-default opacity-80' : 'cursor-pointer'
                    } ${
                      permission.canRead
                        ? 'bg-[#eff6fc] dark:bg-[#002e5a]/40 text-[#0078d4] dark:text-[#a3c9ff] border-[#c7e0f4] dark:border-[#004883]'
                        : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                    }`}
                    title="Permiso de visualización"
                  >
                    {permission.canRead ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />}
                    <span>Ver</span>
                  </button>

                  {/* Crear */}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      handleTogglePermission(
                        row,
                        permission.moduleId,
                        'canCreate',
                        permission.canCreate
                      )
                    }
                    className={`px-1.5 py-0.5 text-[10.5px] font-semibold rounded-[4px] border flex items-center gap-0.5 transition-colors ${
                      locked ? 'cursor-default opacity-80' : 'cursor-pointer'
                    } ${
                      permission.canCreate
                        ? 'bg-[#dff6dd] dark:bg-[#107c10]/30 text-[#107c10] dark:text-[#a8e5a7] border-[#a8e5a7]'
                        : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                    }`}
                    title="Permiso de creación"
                  >
                    {permission.canCreate ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />}
                    <span>Crear</span>
                  </button>

                  {/* Editar */}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      handleTogglePermission(
                        row,
                        permission.moduleId,
                        'canUpdate',
                        permission.canUpdate
                      )
                    }
                    className={`px-1.5 py-0.5 text-[10.5px] font-semibold rounded-[4px] border flex items-center gap-0.5 transition-colors ${
                      locked ? 'cursor-default opacity-80' : 'cursor-pointer'
                    } ${
                      permission.canUpdate
                        ? 'bg-[#fff4ce] dark:bg-[#795e00]/30 text-[#795e00] dark:text-[#fce100] border-[#ecd27a]'
                        : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                    }`}
                    title="Permiso de edición"
                  >
                    {permission.canUpdate ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />}
                    <span>Editar</span>
                  </button>

                  {/* Eliminar */}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      handleTogglePermission(
                        row,
                        permission.moduleId,
                        'canDelete',
                        permission.canDelete
                      )
                    }
                    className={`px-1.5 py-0.5 text-[10.5px] font-semibold rounded-[4px] border flex items-center gap-0.5 transition-colors ${
                      locked ? 'cursor-default opacity-80' : 'cursor-pointer'
                    } ${
                      permission.canDelete
                        ? 'bg-[#fde7e9] dark:bg-[#d83b01]/30 text-[#ba1a1a] dark:text-[#ffaa8a] border-[#f3b2b8]'
                        : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                    }`}
                    title="Permiso de eliminación"
                  >
                    {permission.canDelete ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />}
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-3">
      {isAdmin && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div>
            <h2 className="text-sm font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#0078d4]" />
              Aprovisionamiento Automático de Cuentas por Defecto
            </h2>
            <p className="text-xs text-[#605e5c] dark:text-[#a19f9d] mt-0.5">
              Genera identidades base para <strong>Técnico</strong>, <strong>Supervisor</strong> y{' '}
              <strong>Solicitante</strong> para pruebas de validación con credenciales predeterminadas.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<UserPlus className="w-3.5 h-3.5" />}
            isLoading={seedDemoUsersMutation.isPending}
            onClick={handleSeedDemoUsers}
            className="shrink-0"
          >
            {seedDemoUsersMutation.isPending ? 'Aprovisionando...' : 'Aprovisionar Usuarios Base'}
          </Button>
        </div>
      )}

      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <Table
          tableId="roles_permissions"
          enableColumnResizing={true}
          columns={columns}
          data={roles ?? []}
          isLoading={isLoading}
          emptyMessage="No hay roles configurados en la matriz."
        />
      </div>

      <ConfirmDialog
        isOpen={Boolean(roleToDelete)}
        onClose={() => setRoleToDelete(null)}
        onConfirm={handleDeleteRole}
        title="¿Eliminar Rol Personalizado?"
        message={`¿Confirmas eliminar el rol "${roleToDelete?.name ?? ''}" y su configuración de permisos?`}
        confirmText="Eliminar Rol"
        cancelText="Cancelar"
        variant="danger"
        isLoading={deleteRoleMutation.isPending}
      />
    </div>
  );
}
