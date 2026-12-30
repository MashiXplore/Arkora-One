// src/frontend/components/modules/users/UsersPage.tsx
// Vista contenedora principal del módulo de Usuarios y Roles (solo ensambla)
// Cumple con la Regla 15 y 16: Métricas persistentes, cabecera unificada y diseño enterprise
// Skill: react-modernization, enterprise-ui-design

'use client';

import { useState, useEffect } from 'react';
import { UsersMetrics } from './UsersMetrics';
import { UsersFilters } from './UsersFilters';
import { UsersTable } from './UsersTable';
import { UserCreateModal } from './UserCreateModal';
import { UserEditModal } from './UserEditModal';
import { RoleCreateModal } from './RoleCreateModal';
import { RolesPermissionsTab } from './RolesPermissionsTab';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { UserPlus, Users as UsersIcon, ShieldCheck, ShieldPlus, EyeOff, BarChart3 } from 'lucide-react';
import type { UserWithRole } from '@/types/user.types';

export function UsersPage() {
  const { isAdmin, canCreate } = useMyPermissions();
  const [activeTab, setActiveTab] = useState('users');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithRole | null>(null);

  const [showMetrics, setShowMetrics] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_users');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_users', String(next));
      }
      return next;
    });
  };

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const tabs = [
    { id: 'users', label: 'Lista de Usuarios', icon: <UsersIcon className="w-4 h-4" /> },
    { id: 'permissions', label: 'Roles y Matriz de Permisos (RBAC)', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-2.5">
      {/* Fila superior compacta: Breadcrumbs + Botones de Acción y Toggle Métricas */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs items={[{ label: 'Usuarios y Permisos' }]} />

        <div className="flex items-center gap-2">
          {/* Botón para Ocultar / Mostrar Métricas */}
          <Button
            id="btn-toggle-metrics-users"
            variant="outline"
            size="sm"
            leftIcon={
              showMetrics ? (
                <EyeOff className="w-3.5 h-3.5 text-[#605e5c]" />
              ) : (
                <BarChart3 className="w-3.5 h-3.5 text-[#0078d4]" />
              )
            }
            onClick={handleToggleMetrics}
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          {activeTab === 'users' && canCreate('users') && (
            <Button
              id="btn-new-user"
              variant="primary"
              size="sm"
              leftIcon={<UserPlus className="w-3.5 h-3.5" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nuevo Usuario
            </Button>
          )}

          {activeTab === 'permissions' && (isAdmin || canCreate('users')) && (
            <Button
              id="btn-new-role"
              variant="primary"
              size="sm"
              leftIcon={<ShieldPlus className="w-3.5 h-3.5" />}
              onClick={() => setIsCreateRoleOpen(true)}
            >
              Nuevo Rol
            </Button>
          )}
        </div>
      </div>

      {/* Métricas del módulo con gráficos visuales (condicional) */}
      {showMetrics && <UsersMetrics />}

      {/* Navegación por pestañas */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Contenido de Pestaña 1: Usuarios */}
      {activeTab === 'users' && (
        <div className="space-y-2">
          <UsersFilters
            search={search}
            onSearchChange={setSearch}
            roleFilter={roleFilter}
            onRoleChange={setRoleFilter}
            onReset={() => {
              setSearch('');
              setRoleFilter('');
            }}
          />
          <UsersTable
            search={search}
            roleFilter={roleFilter}
            onEditUser={(user) => setEditingUser(user)}
          />
        </div>
      )}

      {/* Contenido de Pestaña 2: Roles y Permisos */}
      {activeTab === 'permissions' && <RolesPermissionsTab />}

      {/* Modal de creación */}
      <UserCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {/* Modal de edición */}
      <UserEditModal
        isOpen={Boolean(editingUser)}
        user={editingUser}
        onClose={() => setEditingUser(null)}
      />

      {/* Modal de creación de rol personalizado */}
      <RoleCreateModal
        isOpen={isCreateRoleOpen}
        onClose={() => setIsCreateRoleOpen(false)}
      />
    </div>
  );
}
