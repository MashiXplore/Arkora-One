// src/frontend/components/modules/users/RolesPermissionsTab.tsx
// Gestión de matriz de permisos por Rol (RBAC) - Fluent UI v9 / SharePoint Migration Enterprise
// Skill: react-modernization

'use client';

import { usePermissions, useUpdatePermission, useSeedDemoUsers } from '@/frontend/hooks/usePermissions';
import { Table, showToast } from '@/frontend/components/ui';
import { Shield, UserPlus, Check, X, ShieldAlert } from 'lucide-react';
import type { RoleWithPermissions, ModulePermission } from '@/types/role.types';

export function RolesPermissionsTab() {
  const { data: roles, isLoading } = usePermissions();
  const updatePermissionMutation = useUpdatePermission();
  const seedDemoUsersMutation = useSeedDemoUsers();

  const handleTogglePermission = async (
    roleId: number,
    moduleId: number,
    field: 'canCreate' | 'canRead' | 'canUpdate' | 'canDelete',
    currentValue: boolean
  ) => {
    try {
      await updatePermissionMutation.mutateAsync({
        roleId,
        moduleId,
        [field]: !currentValue,
      });
      showToast.success('Permiso actualizado correctamente');
    } catch {
      showToast.error('Error al actualizar el permiso');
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
      defaultWidth: 240,
      cell: (row: RoleWithPermissions) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded-[4px] bg-[#f3effa] dark:bg-[#8764b8]/20 text-[#8764b8] border border-[#d8baff] dark:border-[#8764b8]/40">
              <Shield className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-xs text-[#1a1c1c] dark:text-[#f1f0ef]">{row.name}</span>
          </div>
          <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] mt-1 pl-6">
            {row.description || 'Sin descripción asignada'}
          </span>
        </div>
      ),
    },
    {
      id: 'usuarios',
      header: 'Usuarios Asignados',
      defaultWidth: 160,
      cell: (row: RoleWithPermissions) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#eff6fc] dark:bg-[#002e5a]/40 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
          {row._count?.users ?? 0} identidades
        </span>
      ),
    },
    {
      id: 'permisos',
      header: 'Permisos por Módulo',
      defaultWidth: 500,
      cell: (row: RoleWithPermissions) => (
        <div className="flex flex-col gap-1.5 py-1">
          {row.rolePermissions.map((permission: ModulePermission) => (
            <div
              key={permission.id}
              className="flex items-center justify-between p-1.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-xs"
            >
              <span className="font-medium text-xs text-[#1a1c1c] dark:text-[#f1f0ef] w-36 truncate">
                {permission.module.name}
              </span>

              <div className="flex items-center gap-2">
                {/* Crear */}
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePermission(
                      row.id,
                      permission.moduleId,
                      'canCreate',
                      permission.canCreate
                    )
                  }
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border flex items-center gap-1 transition-colors cursor-pointer ${
                    permission.canCreate
                      ? 'bg-[#dff6dd] dark:bg-[#107c10]/30 text-[#107c10] dark:text-[#a8e5a7] border-[#a8e5a7]'
                      : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                  }`}
                  title="Permiso de creación"
                >
                  {permission.canCreate ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>Crear</span>
                </button>

                {/* Leer */}
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePermission(
                      row.id,
                      permission.moduleId,
                      'canRead',
                      permission.canRead
                    )
                  }
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border flex items-center gap-1 transition-colors cursor-pointer ${
                    permission.canRead
                      ? 'bg-[#eff6fc] dark:bg-[#002e5a]/40 text-[#0078d4] dark:text-[#a3c9ff] border-[#c7e0f4]'
                      : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                  }`}
                  title="Permiso de visualización"
                >
                  {permission.canRead ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>Ver</span>
                </button>

                {/* Actualizar */}
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePermission(
                      row.id,
                      permission.moduleId,
                      'canUpdate',
                      permission.canUpdate
                    )
                  }
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border flex items-center gap-1 transition-colors cursor-pointer ${
                    permission.canUpdate
                      ? 'bg-[#fff4ce] dark:bg-[#795e00]/30 text-[#795e00] dark:text-[#fce100] border-[#ecd27a]'
                      : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                  }`}
                  title="Permiso de edición"
                >
                  {permission.canUpdate ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>Editar</span>
                </button>

                {/* Eliminar */}
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePermission(
                      row.id,
                      permission.moduleId,
                      'canDelete',
                      permission.canDelete
                    )
                  }
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border flex items-center gap-1 transition-colors cursor-pointer ${
                    permission.canDelete
                      ? 'bg-[#fde7e9] dark:bg-[#d83b01]/30 text-[#d83b01] dark:text-[#ffaa8a] border-[#f3b2b8]'
                      : 'bg-white dark:bg-[#1f2120] text-[#8a8886] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
                  }`}
                  title="Permiso de revocación / borrado"
                >
                  {permission.canDelete ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      {/* Fluent Enterprise Action Card */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div>
          <h2 className="text-sm font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#0078d4]" />
            Aprovisionamiento Automático de Cuentas por Defecto
          </h2>
          <p className="text-xs text-[#605e5c] dark:text-[#a19f9d] mt-0.5">
            Genera identidades base para <strong>Técnico</strong>, <strong>Supervisor</strong> y <strong>Solicitante</strong> para pruebas de validación con credenciales predeterminadas.
          </p>
        </div>
        <button
          onClick={handleSeedDemoUsers}
          disabled={seedDemoUsersMutation.isPending}
          className="h-8 px-3 rounded-[4px] bg-[#0078d4] hover:bg-[#005faa] disabled:opacity-50 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{seedDemoUsersMutation.isPending ? 'Aprovisionando...' : 'Aprovisionar Usuarios Base'}</span>
        </button>
      </div>

      {/* Tabla Fluent UI v9 de Matriz de Permisos */}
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
    </div>
  );
}
