// src/frontend/components/modules/equipos/EquiposFilters.tsx
// Barra de filtros específica para el módulo de Equipos
// Skill: react-modernization

'use client';

import { Input, Select, Button } from '@/frontend/components/ui';
import { Search, RotateCcw } from 'lucide-react';
import { useMarcas, useTiposEquipo, useModelos } from '@/frontend/hooks/useEquipos';

export interface EquiposFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  marcaFilter: string;
  onMarcaChange: (value: string) => void;
  tipoFilter: string;
  onTipoChange: (value: string) => void;
  modeloFilter: string;
  onModeloChange: (value: string) => void;
  estadoFilter: string;
  onEstadoChange: (value: string) => void;
  onReset: () => void;
}

export function EquiposFilters({
  search,
  onSearchChange,
  marcaFilter,
  onMarcaChange,
  tipoFilter,
  onTipoChange,
  modeloFilter,
  onModeloChange,
  estadoFilter,
  onEstadoChange,
  onReset,
}: EquiposFiltersProps) {
  const { data: marcasData } = useMarcas();
  const selectedMarcaId = marcaFilter ? Number(marcaFilter) : undefined;
  const selectedTipoId = tipoFilter ? Number(tipoFilter) : undefined;
  const { data: tiposData } = useTiposEquipo(selectedMarcaId);
  const { data: modelosData } = useModelos({ marcaId: selectedMarcaId, tipoEquipoId: selectedTipoId });

  const marcas =
    marcasData && 'success' in marcasData && marcasData.success && Array.isArray(marcasData.data)
      ? marcasData.data
      : [];

  const tipos =
    tiposData && 'success' in tiposData && tiposData.success && Array.isArray(tiposData.data)
      ? tiposData.data
      : [];

  const modelos =
    modelosData && 'success' in modelosData && modelosData.success && Array.isArray(modelosData.data)
      ? modelosData.data
      : [];

  const hasActiveFilters = Boolean(
    search || marcaFilter || tipoFilter || modeloFilter || estadoFilter
  );

  return (
    <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-2 sm:p-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5 sm:gap-2 items-center">
        {/* Búsqueda */}
        <div className="lg:col-span-1 relative">
          <Search className="w-3.5 h-3.5 text-[#605e5c] dark:text-[#a19f9d] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="filter-search-equipo"
            type="text"
            placeholder="Buscar por código, serie o custodio..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-8 pl-8 pr-2.5 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] placeholder-[#8a8886] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors"
          />
        </div>

        {/* Marca */}
        <div>
          <select
            id="filter-marca"
            value={marcaFilter}
            onChange={(e) => {
              onMarcaChange(e.target.value);
              onTipoChange('');
              onModeloChange('');
            }}
            className="w-full h-8 px-2 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors cursor-pointer"
          >
            <option value="">Todas las Marcas</option>
            {marcas.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {m.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Tipo de Equipo */}
        <div>
          <select
            id="filter-tipo"
            value={tipoFilter}
            onChange={(e) => {
              onTipoChange(e.target.value);
              onModeloChange('');
            }}
            className="w-full h-8 px-2 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors cursor-pointer"
          >
            <option value="">Todos los Tipos</option>
            {tipos.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Modelo */}
        <div>
          <select
            id="filter-modelo"
            value={modeloFilter}
            onChange={(e) => onModeloChange(e.target.value)}
            className="w-full h-8 px-2 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors cursor-pointer"
          >
            <option value="">Todos los Modelos</option>
            {modelos.map((mod) => (
              <option key={mod.id} value={String(mod.id)}>
                {mod.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Estado Operativo + Reset */}
        <div className="flex items-center gap-1.5">
          <div className="flex-1">
            <select
              id="filter-estado-operativo"
              value={estadoFilter}
              onChange={(e) => onEstadoChange(e.target.value)}
              className="w-full h-8 px-2 text-xs rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] focus:ring-1 focus:ring-[#0078d4] focus:bg-white dark:focus:bg-[#1f2120] transition-colors cursor-pointer"
            >
              <option value="">Todos los Estados</option>
              <option value="operativo">Operativo</option>
              <option value="en_mantenimiento">En Mantenimiento</option>
              <option value="de_baja">De Baja</option>
              <option value="en_desuso">En Desuso</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={onReset}
              title="Restablecer filtros"
              className="h-8 px-2.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-transparent text-[#605e5c] dark:text-[#a19f9d] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
