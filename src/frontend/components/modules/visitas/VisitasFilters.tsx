// src/frontend/components/modules/visitas/VisitasFilters.tsx
// Barra de filtros compacta para el módulo Visitas a Agencias (Reglas 13, 15 y 16)

'use client';

import { Input, Select, Button } from '@/frontend/components/ui';
import { useAgencias } from '@/frontend/hooks/useFuncionarios';
import { Search, RotateCcw } from 'lucide-react';
import type { Agencia } from '@/types/funcionario.types';

export interface VisitasFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  agenciaFilter: string;
  onAgenciaChange: (val: string) => void;
  tipoFilter: string;
  onTipoChange: (val: string) => void;
  estadoFilter: string;
  onEstadoChange: (val: string) => void;
  fechaDesde: string;
  onFechaDesdeChange: (val: string) => void;
  fechaHasta: string;
  onFechaHastaChange: (val: string) => void;
  onReset: () => void;
}

export function VisitasFilters({
  search,
  onSearchChange,
  agenciaFilter,
  onAgenciaChange,
  tipoFilter,
  onTipoChange,
  estadoFilter,
  onEstadoChange,
  fechaDesde,
  onFechaDesdeChange,
  fechaHasta,
  onFechaHastaChange,
  onReset,
}: VisitasFiltersProps) {
  const { data: agenciasData } = useAgencias();
  const agencias: Agencia[] =
    agenciasData && 'success' in agenciasData && agenciasData.success && Array.isArray(agenciasData.data)
      ? agenciasData.data
      : [];

  const hasFilters = Boolean(
    search || agenciaFilter || tipoFilter || estadoFilter || fechaDesde || fechaHasta
  );

  return (
    <div className="bg-white dark:bg-[#1f2120] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-wrap items-center gap-2">
      <div className="flex-1 min-w-[200px]">
        <Input
          id="filter-visitas-search"
          size="sm"
          placeholder="Buscar código, agencia o técnico..."
          leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="w-48">
        <Select
          id="filter-visitas-agencia"
          size="sm"
          searchable
          placeholder="Todas las agencias"
          value={agenciaFilter}
          onChange={(e) => onAgenciaChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todas las agencias' },
            ...agencias.map((ag) => ({
              value: String(ag.id),
              label: ag.nombre,
            })),
          ]}
        />
      </div>

      <div className="w-40">
        <Select
          id="filter-visitas-tipo"
          size="sm"
          searchable={false}
          placeholder="Tipo de trabajo"
          value={tipoFilter}
          onChange={(e) => onTipoChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todos los tipos' },
            { value: 'mant_hardware', label: 'Mant. Hardware' },
            { value: 'act_software', label: 'Act. Software' },
            { value: 'revision', label: 'Revisión' },
            { value: 'incidencia', label: 'Incidencia' },
          ]}
        />
      </div>

      <div className="w-36">
        <Select
          id="filter-visitas-estado"
          size="sm"
          searchable={false}
          placeholder="Estado"
          value={estadoFilter}
          onChange={(e) => onEstadoChange(String(e.target.value))}
          options={[
            { value: '', label: 'Todos los estados' },
            { value: 'borrador', label: 'Borrador' },
            { value: 'emitido', label: 'Emitido' },
            { value: 'cerrado', label: 'Cerrado' },
            { value: 'anulado', label: 'Anulado' },
          ]}
        />
      </div>

      <div className="w-34">
        <Input
          id="filter-visitas-desde"
          size="sm"
          type="date"
          title="Desde"
          value={fechaDesde}
          onChange={(e) => onFechaDesdeChange(e.target.value)}
        />
      </div>

      <div className="w-34">
        <Input
          id="filter-visitas-hasta"
          size="sm"
          type="date"
          title="Hasta"
          value={fechaHasta}
          onChange={(e) => onFechaHastaChange(e.target.value)}
        />
      </div>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Limpiar
        </Button>
      )}
    </div>
  );
}
