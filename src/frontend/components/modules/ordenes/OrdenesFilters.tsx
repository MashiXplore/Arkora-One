// src/frontend/components/modules/ordenes/OrdenesFilters.tsx
// Barra única de filtros dinámicos para Órdenes de Servicio, Asignaciones y Bitácora
// Skill: react-modernization, enterprise-ui-design

'use client';

import { Search, RotateCcw } from 'lucide-react';
import { Input, Select, Button } from '@/frontend/components/ui';
import type { CategoriaOperacionOrden } from '@/types/orden.types';

export interface OrdenesFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  categoriaFilter: CategoriaOperacionOrden | '';
  onCategoriaChange: (val: CategoriaOperacionOrden | '') => void;
  subtipoFilter: string;
  onSubtipoChange: (val: string) => void;
  estadoFilter: string;
  onEstadoChange: (val: string) => void;
  onReset: () => void;
}

const CATEGORIA_OPTIONS = [
  { value: '', label: 'Todas las operaciones' },
  { value: 'servicio', label: 'Servicio Técnico' },
  { value: 'asignacion', label: 'Asignación / Custodia' },
  { value: 'bitacora', label: 'Bitácora Interna' },
];

const SUBTIPOS_POR_CATEGORIA: Record<string, { value: string; label: string }[]> = {
  '': [
    { value: '', label: 'Todos los flujos' },
    { value: 'reparacion', label: 'Reparación' },
    { value: 'mantenimiento_preventivo', label: 'Mant. Preventivo' },
    { value: 'mantenimiento_correctivo', label: 'Mant. Correctivo' },
    { value: 'diagnostico', label: 'Diagnóstico' },
    { value: 'instalacion', label: 'Instalación' },
    { value: 'asignacion', label: 'Asignación' },
    { value: 'reasignacion', label: 'Reasignación' },
    { value: 'devolucion_almacen', label: 'Devolución a Almacén' },
    { value: 'recepcion_tecnico', label: 'Recepción a Técnico' },
    { value: 'laboratorio', label: 'En Laboratorio' },
    { value: 'prestamo', label: 'Préstamo Temporal' },
    { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
    { value: 'cambio_repuesto', label: 'Cambio Repuesto' },
    { value: 'observacion', label: 'Observación Técnica' },
  ],
  servicio: [
    { value: '', label: 'Todos los servicios' },
    { value: 'reparacion', label: 'Reparación' },
    { value: 'mantenimiento_preventivo', label: 'Mant. Preventivo' },
    { value: 'mantenimiento_correctivo', label: 'Mant. Correctivo' },
    { value: 'diagnostico', label: 'Diagnóstico' },
    { value: 'instalacion', label: 'Instalación' },
  ],
  asignacion: [
    { value: '', label: 'Todos los movimientos' },
    { value: 'asignacion', label: 'Asignación' },
    { value: 'reasignacion', label: 'Reasignación' },
    { value: 'devolucion_almacen', label: 'Devolución a Almacén' },
  ],
  bitacora: [
    { value: '', label: 'Todos los flujos' },
    { value: 'recepcion_tecnico', label: 'Recepción a Técnico' },
    { value: 'laboratorio', label: 'En Laboratorio' },
    { value: 'prestamo', label: 'Préstamo Temporal' },
    { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
    { value: 'cambio_repuesto', label: 'Cambio Repuesto' },
    { value: 'observacion', label: 'Observación Técnica' },
  ],
};

const ESTADOS_POR_CATEGORIA: Record<string, { value: string; label: string }[]> = {
  '': [
    { value: '', label: 'Todos los estados' },
    { value: 'creado', label: 'Creado' },
    { value: 'en_proceso', label: 'En Proceso' },
    { value: 'asignado', label: 'Asignado' },
    { value: 'prestado', label: 'Prestado' },
    { value: 'en_laboratorio', label: 'En Laboratorio' },
    { value: 'activo', label: 'Activo' },
    { value: 'devuelto', label: 'Devuelto' },
    { value: 'finalizado', label: 'Finalizado' },
    { value: 'entregado', label: 'Entregado' },
    { value: 'cancelado', label: 'Cancelado' },
  ],
  servicio: [
    { value: '', label: 'Todos los estados' },
    { value: 'creado', label: 'Creado' },
    { value: 'en_proceso', label: 'En Proceso' },
    { value: 'finalizado', label: 'Finalizado' },
    { value: 'entregado', label: 'Entregado' },
    { value: 'cancelado', label: 'Cancelado' },
  ],
  asignacion: [
    { value: '', label: 'Todos los estados' },
    { value: 'asignado', label: 'Asignado' },
    { value: 'devuelto', label: 'Devuelto a Almacén' },
  ],
  bitacora: [
    { value: '', label: 'Todos los estados' },
    { value: 'activo', label: 'Activo' },
    { value: 'en_laboratorio', label: 'En Laboratorio' },
    { value: 'prestado', label: 'Prestado' },
    { value: 'devuelto', label: 'Devuelto' },
    { value: 'finalizado', label: 'Finalizado' },
  ],
};

export function OrdenesFilters({
  search,
  onSearchChange,
  categoriaFilter,
  onCategoriaChange,
  subtipoFilter,
  onSubtipoChange,
  estadoFilter,
  onEstadoChange,
  onReset,
}: OrdenesFiltersProps) {
  const hasActiveFilters = Boolean(search || categoriaFilter || subtipoFilter || estadoFilter);
  const subtipoOptions = SUBTIPOS_POR_CATEGORIA[categoriaFilter] ?? SUBTIPOS_POR_CATEGORIA[''];
  const estadoOptions = ESTADOS_POR_CATEGORIA[categoriaFilter] ?? ESTADOS_POR_CATEGORIA[''];

  return (
    <search aria-label="Filtros de órdenes de servicio">
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center">
          {/* Búsqueda general */}
          <div className="lg:col-span-4">
            <Input
              id="search-ordenes"
              size="sm"
              placeholder="Buscar por código, equipo, funcionario o detalle..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
            />
          </div>

          {/* Filtro Operación / Categoría */}
          <div className="lg:col-span-3">
            <Select
              id="filter-categoria"
              size="sm"
              searchable={false}
              options={CATEGORIA_OPTIONS}
              value={categoriaFilter}
              onChange={(e) => {
                const nextCat = e.target.value as CategoriaOperacionOrden | '';
                onCategoriaChange(nextCat);
                onSubtipoChange('');
                onEstadoChange('');
              }}
            />
          </div>

          {/* Filtro Flujo / Subtipo */}
          <div className="lg:col-span-2">
            <Select
              id="filter-subtipo"
              size="sm"
              searchable={false}
              options={subtipoOptions}
              value={subtipoFilter}
              onChange={(e) => onSubtipoChange(String(e.target.value))}
            />
          </div>

          {/* Filtro Estado + Reset */}
          <div className="lg:col-span-3 flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <Select
                id="filter-estado"
                size="sm"
                searchable={false}
                options={estadoOptions}
                value={estadoFilter}
                onChange={(e) => onEstadoChange(String(e.target.value))}
              />
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onReset}
                title="Limpiar filtros"
                className="shrink-0 px-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </search>
  );
}
