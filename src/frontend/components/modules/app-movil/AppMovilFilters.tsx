// src/frontend/components/modules/app-movil/AppMovilFilters.tsx
// Barra de filtros compacta para Dispositivos Android conectados (Reglas 13.3 y 15.2 AGENTS.md)

'use client';

import { Button, Input, Select } from '@/frontend/components/ui';
import { RotateCcw, Search } from 'lucide-react';

export interface AppMovilFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  estadoFilter: string;
  onEstadoChange: (val: string) => void;
  onReset: () => void;
}

export function AppMovilFilters({
  search,
  onSearchChange,
  estadoFilter,
  onEstadoChange,
  onReset,
}: AppMovilFiltersProps) {
  const hasActiveFilters = Boolean(search || estadoFilter);

  return (
    <search className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-7">
          <Input
            size="sm"
            name="search"
            label="Buscar dispositivo, modelo o usuario"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
          />
        </div>

        <div className="sm:col-span-3">
          <Select
            size="sm"
            label="Estado de Acceso"
            value={estadoFilter}
            onChange={(e) => onEstadoChange(e.target.value)}
            options={[
              { value: 'activo', label: 'Autorizados' },
              { value: 'revocado', label: 'Revocados' },
            ]}
          />
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasActiveFilters}
            onClick={onReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="w-full sm:w-auto"
          >
            Limpiar
          </Button>
        </div>
      </div>
    </search>
  );
}
