// src/frontend/components/modules/users/UsersFilters.tsx
// Barra de búsqueda y filtros compacta (Regla 13 y Regla 15)
// Skill: react-modernization

'use client';

import { Search, RotateCcw } from 'lucide-react';
import { Input, Select, Button } from '@/frontend/components/ui';
import { useRoles } from '@/frontend/hooks/useRoles';

export interface UsersFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  roleFilter: string;
  onRoleChange: (value: string) => void;
  onReset?: () => void;
}

export function UsersFilters({
  search,
  onSearchChange,
  roleFilter,
  onRoleChange,
  onReset,
}: UsersFiltersProps) {
  const { data: rolesData } = useRoles();

  const roleOptions = [
    { value: '', label: 'Todos los Roles' },
    ...(rolesData
      ? rolesData.map((r) => ({ value: String(r.id), label: r.name }))
      : [
          { value: '1', label: 'Administrador' },
          { value: '2', label: 'Técnico' },
          { value: '3', label: 'Supervisor' },
          { value: '4', label: 'Solicitante' },
        ]),
  ];

  const hasActiveFilters = Boolean(search || roleFilter);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="flex flex-1 flex-col sm:flex-row items-center gap-2 w-full">
        <div className="flex-1 w-full sm:min-w-[200px]">
          <Input
            id="filter-search-users"
            placeholder="Buscar usuario..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            id="filter-role-users"
            value={roleFilter}
            onChange={(e) => onRoleChange(e.target.value)}
            options={roleOptions}
          />
        </div>

        {hasActiveFilters && onReset && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="text-xs h-9 px-2.5"
            title="Limpiar filtros"
          >
            Limpiar
          </Button>
        )}
      </div>
    </div>
  );
}
