// src/frontend/components/modules/incidencias/IncidenciaFilters.tsx
// Barra de filtros compacta para el módulo de Incidencias
// Skill: react-modernization

'use client';

import { Input, Select, Button } from '@/frontend/components/ui';
import { Search, RotateCcw } from 'lucide-react';

export interface IncidenciaFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  estadoFilter: string;
  onEstadoChange: (val: string) => void;
  severidadFilter: string;
  onSeveridadChange: (val: string) => void;
  categoriaFilter: string;
  onCategoriaChange: (val: string) => void;
  onReset: () => void;
}

export function IncidenciaFilters({
  search,
  onSearchChange,
  estadoFilter,
  onEstadoChange,
  severidadFilter,
  onSeveridadChange,
  categoriaFilter,
  onCategoriaChange,
  onReset,
}: IncidenciaFiltersProps) {
  const hasFilters = Boolean(search || estadoFilter || severidadFilter || categoriaFilter);

  return (
    <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
      <div className="flex-1 min-w-[210px]">
        <Input
          id="filter-incidencias-search"
          size="sm"
          placeholder="Buscar incidencia o equipo..."
          leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="w-40">
        <Select
          id="filter-incidencias-categoria"
          size="sm"
          searchable={false}
          placeholder="Categoría..."
          value={categoriaFilter}
          onChange={(e) => onCategoriaChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todas las categorías' },
            { value: 'hardware', label: 'Hardware' },
            { value: 'software', label: 'Software' },
            { value: 'red', label: 'Red / Conectividad' },
            { value: 'periferico', label: 'Periféricos' },
            { value: 'usuario', label: 'Usuario / Acceso' },
            { value: 'otro', label: 'Otros' },
          ]}
        />
      </div>

      <div className="w-36">
        <Select
          id="filter-incidencias-severidad"
          size="sm"
          searchable={false}
          placeholder="Severidad..."
          value={severidadFilter}
          onChange={(e) => onSeveridadChange(String(e.target.value))}
          options={[
            { value: '', label: 'Toda severidad' },
            { value: 'baja', label: 'Baja' },
            { value: 'media', label: 'Media' },
            { value: 'alta', label: 'Alta' },
            { value: 'critica', label: 'Crítica' },
          ]}
        />
      </div>

      <div className="w-40">
        <Select
          id="filter-incidencias-estado"
          size="sm"
          searchable={false}
          placeholder="Estado..."
          value={estadoFilter}
          onChange={(e) => onEstadoChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todos los estados' },
            { value: 'abierta', label: 'Abierta' },
            { value: 'en_analisis', label: 'En Análisis' },
            { value: 'escalada_orden', label: 'Escalada a Orden' },
            { value: 'resuelta', label: 'Resuelta' },
            { value: 'cerrada', label: 'Cerrada' },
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
