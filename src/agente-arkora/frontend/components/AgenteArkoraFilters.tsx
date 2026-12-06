// src/agente-arkora/frontend/components/AgenteArkoraFilters.tsx
// Barra de filtros compacta con búsqueda integrada para Agente Arkora
// Skill: enterprise-ui-design

'use client';

import { Input, Select, Button } from '@/frontend/components/ui';
import { Search, RotateCcw } from 'lucide-react';
import type { PuntoDistribucionEntity } from '../../types/agente-arkora.types';

interface AgenteArkoraFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  nodoFilter: string;
  onNodoFilterChange: (val: string) => void;
  nodos: PuntoDistribucionEntity[];
  onReset: () => void;
}

export function AgenteArkoraFilters({
  search,
  onSearchChange,
  nodoFilter,
  onNodoFilterChange,
  nodos,
  onReset,
}: AgenteArkoraFiltersProps) {
  const nodoOptions = [
    { value: '', label: 'Todos los Puntos de Distribución' },
    ...nodos.map((n) => ({
      value: String(n.id),
      label: n.nombre,
    })),
  ];

  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 bg-white dark:bg-[#1f2120] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-1 min-w-[200px]">
          <Input
            size="sm"
            placeholder="Buscar agente..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
          />
        </div>

        <div className="w-full sm:w-64">
          <Select
            size="sm"
            options={nodoOptions}
            value={nodoFilter}
            onChange={(e) => onNodoFilterChange(e.target.value)}
          />
        </div>

        {(search || nodoFilter) && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onReset}
            className="text-xs h-8 px-2.5"
          >
            Limpiar
          </Button>
        )}
      </div>
    </div>
  );
}
