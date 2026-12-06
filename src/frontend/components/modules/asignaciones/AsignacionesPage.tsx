// src/frontend/components/modules/asignaciones/AsignacionesPage.tsx
// Módulo independiente de Custodia, Asignaciones y Trazabilidad de Equipos TI
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { Breadcrumbs, Button } from '@/frontend/components/ui';
import { AsignacionesMetrics } from './AsignacionesMetrics';
import { AsignacionesFilters } from './AsignacionesFilters';
import { AsignacionesTable } from './AsignacionesTable';
import { AsignacionCreateModal } from './AsignacionCreateModal';
import { AsignacionEditModal } from './AsignacionEditModal';
import { AsignacionHistoryModal } from './AsignacionHistoryModal';
import { AsignacionPrintModal } from './AsignacionPrintModal';
import { ArrowRightLeft, EyeOff, BarChart3 } from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';

export function AsignacionesPage() {
  const [search, setSearch] = useState('');
  const [custodiaFilter, setCustodiaFilter] = useState('');
  const [agenciaFilter, setAgenciaFilter] = useState('');
  const [tipoEquipoFilter, setTipoEquipoFilter] = useState('');

  const [showMetrics, setShowMetrics] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_asignaciones');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_asignaciones', String(next));
      }
      return next;
    });
  };

  // Modales (Create, Edit, History, Print)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEquipoForEdit, setSelectedEquipoForEdit] = useState<EquipoWithRelations | null>(null);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedEquipoForHistory, setSelectedEquipoForHistory] = useState<EquipoWithRelations | null>(null);

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedEquipoForPrint, setSelectedEquipoForPrint] = useState<EquipoWithRelations | null>(null);

  const handleResetFilters = () => {
    setSearch('');
    setCustodiaFilter('');
    setAgenciaFilter('');
    setTipoEquipoFilter('');
  };

  return (
    <div className="space-y-2">
      {/* Fila superior compacta: Breadcrumbs + Botón de Acción Principal y Toggle Métricas */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs
          items={[
            { label: 'Control de Activos TI' },
            { label: 'Asignaciones y Custodia' },
          ]}
        />

        <div className="flex items-center gap-2">
          {/* Botón para Ocultar / Mostrar Métricas */}
          <Button
            id="btn-toggle-metrics-asignaciones"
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

          <Button
            id="btn-new-asignacion"
            variant="primary"
            size="sm"
            leftIcon={<ArrowRightLeft className="w-4 h-4" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            Nueva Asignación / Mover
          </Button>
        </div>
      </div>

      {/* Métricas con diseño adaptativo y gráficos de progreso (condicional) */}
      {showMetrics && <AsignacionesMetrics />}

      {/* Barra de Filtros */}
      <AsignacionesFilters
        search={search}
        onSearchChange={setSearch}
        custodiaFilter={custodiaFilter}
        onCustodiaChange={setCustodiaFilter}
        agenciaFilter={agenciaFilter}
        onAgenciaChange={setAgenciaFilter}
        tipoEquipoFilter={tipoEquipoFilter}
        onTipoEquipoChange={setTipoEquipoFilter}
        onReset={handleResetFilters}
      />

      {/* Tabla de Activos y Asignaciones */}
      <AsignacionesTable
        search={search}
        custodiaFilter={custodiaFilter}
        agenciaFilter={agenciaFilter}
        tipoEquipoFilter={tipoEquipoFilter}
        onAssignOrReassign={(equipo) => {
          setSelectedEquipoForEdit(equipo);
          setIsEditModalOpen(true);
        }}
        onViewHistory={(equipo) => {
          setSelectedEquipoForHistory(equipo);
          setIsHistoryModalOpen(true);
        }}
        onPrintActa={(equipo) => {
          setSelectedEquipoForPrint(equipo);
          setIsPrintModalOpen(true);
        }}
      />

      {/* Modal para Nueva Asignación */}
      <AsignacionCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* Modal para Editar / Reasignar / Devolver */}
      <AsignacionEditModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEquipoForEdit(null);
        }}
        equipo={selectedEquipoForEdit}
      />

      {/* Modal de Historial y Trazabilidad */}
      <AsignacionHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => {
          setIsHistoryModalOpen(false);
          setSelectedEquipoForHistory(null);
        }}
        equipo={selectedEquipoForHistory}
      />

      {/* Modal de Impresión de Acta de Entrega */}
      <AsignacionPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setSelectedEquipoForPrint(null);
        }}
        equipo={selectedEquipoForPrint}
      />
    </div>
  );
}
