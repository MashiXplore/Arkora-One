// src/frontend/components/modules/incidencias/IncidenciasPage.tsx
// Vista contenedora principal del módulo de Incidencias e Histórico 360° de Equipos TI
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { IncidenciasMetrics } from './IncidenciasMetrics';
import { IncidenciaFilters } from './IncidenciaFilters';
import { IncidenciasTable } from './IncidenciasTable';
import { IncidenciaCreateModal } from './IncidenciaCreateModal';
import { IncidenciaEditModal } from './IncidenciaEditModal';
import { EquipoHistorialView } from './EquipoHistorialView';
import {
  AlertTriangle,
  History,
  Plus,
  BarChart3,
  EyeOff,
} from 'lucide-react';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import type { IncidenciaWithRelations } from '@/types/incidencia.types';

export function IncidenciasPage() {
  const { canCreate } = useMyPermissions();
  const [activeTab, setActiveTab] = useState<'lista' | 'historial'>('lista');
  const [showMetrics, setShowMetrics] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingIncidencia, setEditingIncidencia] = useState<IncidenciaWithRelations | null>(null);
  const [selectedEquipoHistorialId, setSelectedEquipoHistorialId] = useState<number | null>(null);

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [severidadFilter, setSeveridadFilter] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_incidencias');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
      const params = new URLSearchParams(window.location.search);
      const eqParam = params.get('equipoId');
      if (eqParam && Number(eqParam) > 0) {
        setSelectedEquipoHistorialId(Number(eqParam));
        setActiveTab('historial');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_incidencias', String(next));
      }
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearch('');
    setEstadoFilter('');
    setSeveridadFilter('');
    setCategoriaFilter('');
  };

  const handleViewEquipoHistorial = (equipoId: number) => {
    setSelectedEquipoHistorialId(equipoId);
    setActiveTab('historial');
  };

  return (
    <div className="space-y-3">
      {/* Cabecera unificada: Breadcrumbs + Botones de Acción y Toggle Métricas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Soporte TI' },
            { label: 'Incidencias e Histórico' },
          ]}
        />

        <div className="flex items-center gap-2">
          {activeTab === 'lista' && (
            <Button
              id="btn-toggle-metrics-incidencias"
              variant="outline"
              size="sm"
              onClick={handleToggleMetrics}
              leftIcon={
                showMetrics ? (
                  <EyeOff className="w-4 h-4 text-slate-500" />
                ) : (
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                )
              }
            >
              {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
            </Button>
          )}

          {canCreate('incidents') && (
            <Button
              id="btn-nueva-incidencia"
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Nueva Incidencia
            </Button>
          )}
        </div>
      </div>

      {/* Pestañas principales */}
      <Tabs
        activeTab={activeTab}
        onChange={(tab) => setActiveTab(tab as 'lista' | 'historial')}
        tabs={[
          {
            id: 'lista',
            label: 'Registro de Incidencias',
            icon: <AlertTriangle className="w-3.5 h-3.5" />,
          },
          {
            id: 'historial',
            label: 'Histórico 360° de Equipos',
            icon: <History className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {/* Contenido según pestaña */}
      {activeTab === 'lista' ? (
        <div className="space-y-3">
          {showMetrics && <IncidenciasMetrics />}

          <IncidenciaFilters
            search={search}
            onSearchChange={setSearch}
            estadoFilter={estadoFilter}
            onEstadoChange={setEstadoFilter}
            severidadFilter={severidadFilter}
            onSeveridadChange={setSeveridadFilter}
            categoriaFilter={categoriaFilter}
            onCategoriaChange={setCategoriaFilter}
            onReset={handleResetFilters}
          />

          <IncidenciasTable
            search={search}
            estadoFilter={estadoFilter}
            severidadFilter={severidadFilter}
            categoriaFilter={categoriaFilter}
            onEdit={(inc) => setEditingIncidencia(inc)}
            onViewEquipoHistorial={handleViewEquipoHistorial}
          />
        </div>
      ) : (
        <EquipoHistorialView
          selectedEquipoId={selectedEquipoHistorialId}
          onSelectEquipo={setSelectedEquipoHistorialId}
        />
      )}

      {/* Modales */}
      <IncidenciaCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultEquipoId={selectedEquipoHistorialId ?? undefined}
      />

      <IncidenciaEditModal
        isOpen={Boolean(editingIncidencia)}
        incidencia={editingIncidencia}
        onClose={() => setEditingIncidencia(null)}
      />
    </div>
  );
}
