// src/frontend/components/modules/users/UsersFilters.tsx
// Barra de búsqueda y filtros Fluent UI v9 / SharePoint Migration Enterprise
// Skill: react-modernization

'use client';

import { Search, RotateCcw } from 'lucide-react';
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
    { value: '', label: 'Todos los Roles (RBAC)' },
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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-white dark:bg-[#1f2120] p-2 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex flex-1 flex-col sm:flex-row items-center gap-2 w-full">
        {/* Fluent Search Input (32px height, 4px rounded, 1px border, blue focus) */}
        <div className="relative flex-1 w-full sm:min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#605e5c] dark:text-[#a19f9d] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="filter-search-users"
            type="text"
            placeholder="Buscar por nombre, usuario (@) o correo..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-8 pl-8 pr-2.5 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] placeholder-[#8a8886] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors"
          />
        </div>

        {/* Fluent Select Dropdown (32px height, 4px rounded) */}
        <div className="w-full sm:w-56">
          <select
            id="filter-role-users"
            value={roleFilter}
            onChange={(e) => onRoleChange(e.target.value)}
            className="w-full h-8 px-2 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors cursor-pointer"
          >
            {roleOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && onReset && (
          <button
            onClick={onReset}
            className="h-8 px-2.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-transparent text-[#605e5c] dark:text-[#a19f9d] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Restablecer filtros"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        )}
      </div>
    </div>
  );
}
