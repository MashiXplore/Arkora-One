// src/frontend/components/modules/equipos/EquiposPage.tsx
// Vista contenedora principal del módulo de Equipos e Inventario TI
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { EquiposMetrics } from './EquiposMetrics';
import { EquiposFilters } from './EquiposFilters';
import { EquiposTable } from './EquiposTable';
import { EquipoCreateModal } from './EquipoCreateModal';
import { EquipoEditModal } from './EquipoEditModal';
import { MarcasTab } from './MarcasTab';
import { TiposEquipoTab } from './TiposEquipoTab';
import { ModelosTab } from './ModelosTab';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { Plus, Laptop, Layers, Cpu, EyeOff, BarChart3 } from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';

export function EquiposPage() {
  const [activeTab, setActiveTab] = useState('equipos');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateMarcaOpen, setIsCreateMarcaOpen] = useState(false);
  const [isCreateTipoOpen, setIsCreateTipoOpen] = useState(false);
  const [isCreateModeloOpen, setIsCreateModeloOpen] = useState(false);
  const [editingEquipo, setEditingEquipo] = useState<EquipoWithRelations | null>(null);
  const [showMetrics, setShowMetrics] = useState<boolean>(false);

  // Sincronizar estado inicial persistente de métricas desde localStorage (Skill: persistent-table-state)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_equipos');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_equipos', String(next));
      }
      return next;
    });
  };

  // Filtros de Equipos
  const [search, setSearch] = useState('');
  const [marcaFilter, setMarcaFilter] = useState('');
  const [tipoFilter, setTipoFilter] = useState('');
  const [modeloFilter, setModeloFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');

  const handleResetFilters = () => {
    setSearch('');
    setMarcaFilter('');
    setTipoFilter('');
    setModeloFilter('');
    setEstadoFilter('');
  };

  const tabs = [
    { id: 'equipos', label: 'Equipos', icon: <Laptop className="w-4 h-4" /> },
    { id: 'marcas', label: 'Marcas', icon: <Layers className="w-4 h-4" /> },
    { id: 'tipos', label: 'Tipos de Equipo', icon: <Cpu className="w-4 h-4" /> },
    { id: 'modelos', label: 'Modelos', icon: <Layers className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-2">
      {/* Fila superior compacta: Breadcrumbs + Botones de Acción y Toggle Métricas */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs items={[{ label: 'Equipos' }]} />

        <div className="flex items-center gap-2">
          {/* Botón para Ocultar / Mostrar Métricas */}
          <Button
            id="btn-toggle-metrics-equipos"
            variant="outline"
            size="sm"
            leftIcon={
              showMetrics ? (
                <EyeOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              ) : (
                <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )
            }
            onClick={handleToggleMetrics}
            className="transition-all"
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          {activeTab === 'equipos' && (
            <Button
              id="btn-new-equipo"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nuevo Equipo
            </Button>
          )}

          {activeTab === 'marcas' && (
            <Button
              id="btn-new-marca"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateMarcaOpen(true)}
            >
              Nueva Marca
            </Button>
          )}

          {activeTab === 'tipos' && (
            <Button
              id="btn-new-tipo"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateTipoOpen(true)}
            >
              Nuevo Tipo
            </Button>
          )}

          {activeTab === 'modelos' && (
            <Button
              id="btn-new-modelo"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateModeloOpen(true)}
            >
              Nuevo Modelo
            </Button>
          )}
        </div>
      </div>

      {/* Métricas del módulo con gráficos visuales (condicional) */}
      {showMetrics && <EquiposMetrics />}

      {/* Navegación por pestañas dentro del panel del módulo */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Pestaña 1: Equipos */}
      {activeTab === 'equipos' && (
        <div className="space-y-2">
          <EquiposFilters
            search={search}
            onSearchChange={setSearch}
            marcaFilter={marcaFilter}
            onMarcaChange={setMarcaFilter}
            tipoFilter={tipoFilter}
            onTipoChange={setTipoFilter}
            modeloFilter={modeloFilter}
            onModeloChange={setModeloFilter}
            estadoFilter={estadoFilter}
            onEstadoChange={setEstadoFilter}
            onReset={handleResetFilters}
          />
          <EquiposTable
            search={search}
            marcaFilter={marcaFilter}
            tipoFilter={tipoFilter}
            modeloFilter={modeloFilter}
            estadoFilter={estadoFilter}
            onEdit={(eq) => setEditingEquipo(eq)}
          />
        </div>
      )}

      {/* Pestaña 2: Marcas */}
      {activeTab === 'marcas' && (
        <MarcasTab
          isCreateOpen={isCreateMarcaOpen}
          onResetCreate={() => setIsCreateMarcaOpen(false)}
        />
      )}

      {/* Pestaña 3: Tipos de Equipo */}
      {activeTab === 'tipos' && (
        <TiposEquipoTab
          isCreateOpen={isCreateTipoOpen}
          onResetCreate={() => setIsCreateTipoOpen(false)}
        />
      )}

      {/* Pestaña 4: Modelos */}
      {activeTab === 'modelos' && (
        <ModelosTab
          isCreateOpen={isCreateModeloOpen}
          onResetCreate={() => setIsCreateModeloOpen(false)}
        />
      )}

      {/* Modal de Creación */}
      <EquipoCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {/* Modal de Edición */}
      <EquipoEditModal
        isOpen={Boolean(editingEquipo)}
        equipo={editingEquipo}
        onClose={() => setEditingEquipo(null)}
      />
    </div>
  );
}
