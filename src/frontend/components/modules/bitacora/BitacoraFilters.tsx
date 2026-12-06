// src/frontend/components/modules/bitacora/BitacoraFilters.tsx
// Barra de filtros compacta para Bitácora Técnica
// Skill: react-modernization

'use client';

import { Input, Select, Button } from '@/frontend/components/ui';
import { Search, RotateCcw } from 'lucide-react';

export interface BitacoraFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  tipoFilter: string;
  onTipoChange: (val: string) => void;
  estadoFilter: string;
  onEstadoChange: (val: string) => void;
  onReset: () => void;
}

export function BitacoraFilters({
  search,
  onSearchChange,
  tipoFilter,
  onTipoChange,
  estadoFilter,
  onEstadoChange,
  onReset,
}: BitacoraFiltersProps) {
  const hasFilters = Boolean(search || tipoFilter || estadoFilter);

  return (
    <div className="bg-white dark:bg-[#1f2120] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-wrap items-center gap-2">
      <div className="flex-1 min-w-[220px]">
        <Input
          id="filter-bitacora-search"
          size="sm"
          placeholder="Buscar por código, equipo, pieza o detalle..."
          leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="w-48">
        <Select
          id="filter-bitacora-tipo"
          size="sm"
          searchable={false}
          placeholder="Tipo de flujo..."
          value={tipoFilter}
          onChange={(e) => onTipoChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todos los flujos' },
            { value: 'recepcion_tecnico', label: 'Recepción a Técnico' },
            { value: 'laboratorio', label: 'En Laboratorio' },
            { value: 'prestamo', label: 'Préstamo Temporal' },
            { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
            { value: 'cambio_repuesto', label: 'Cambio de Repuesto' },
            { value: 'observacion', label: 'Observación Técnica' },
          ]}
        />
      </div>

      <div className="w-40">
        <Select
          id="filter-bitacora-estado"
          size="sm"
          searchable={false}
          placeholder="Estado..."
          value={estadoFilter}
          onChange={(e) => onEstadoChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todos los estados' },
            { value: 'activo', label: 'Activo' },
            { value: 'en_laboratorio', label: 'En Laboratorio' },
            { value: 'prestado', label: 'Prestado' },
            { value: 'devuelto', label: 'Devuelto' },
            { value: 'finalizado', label: 'Finalizado' },
          ]}
        />
      </div>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          title="Limpiar filtros"
        >
          Limpiar
        </Button>
      )}
    </div>
  );
}
