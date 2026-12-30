// src/frontend/components/modules/visitas/VisitasPage.tsx
// Vista contenedora principal del módulo Visitas a Agencias (Regla 2, 11 y 15 AGENTS.md)

'use client';

import { useState, useSyncExternalStore } from 'react';
import { Breadcrumbs, Button } from '@/frontend/components/ui';
import { VisitasMetrics } from './VisitasMetrics';
import { VisitasFilters } from './VisitasFilters';
import { VisitasTable } from './VisitasTable';
import { VisitaCreateModal } from './VisitaCreateModal';
import { VisitaEditModal } from './VisitaEditModal';
import { VisitaPrintModal } from './VisitaPrintModal';
import { VisitaCierreModal } from './VisitaCierreModal';
import { useVisitaById } from '@/frontend/hooks/useVisitas';
import { Plus, BarChart3, EyeOff } from 'lucide-react';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import type { VisitaAgenciaWithRelations } from '@/types/visita.types';

const METRICS_STORAGE_KEY = 'arkora_metrics_visible_visitas';
const METRICS_EVENT = 'arkora_visitas_metrics_toggle';

function subscribeMetricsPref(callback: () => void) {
  window.addEventListener(METRICS_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(METRICS_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getMetricsSnapshot(): boolean {
  return localStorage.getItem(METRICS_STORAGE_KEY) === 'true';
}

function getMetricsServerSnapshot(): boolean {
  return false;
}

export function VisitasPage() {
  const { canCreate } = useMyPermissions();
  const showMetrics = useSyncExternalStore(
    subscribeMetricsPref,
    getMetricsSnapshot,
    getMetricsServerSnapshot
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingVisita, setEditingVisita] = useState<VisitaAgenciaWithRelations | null>(null);
  const [printingVisita, setPrintingVisita] = useState<VisitaAgenciaWithRelations | null>(null);
  const [cerrandoVisita, setCerrandoVisita] = useState<VisitaAgenciaWithRelations | null>(null);
  const [previewHistorialId, setPreviewHistorialId] = useState<number | null>(null);

  const { data: historialVisitaRes } = useVisitaById(previewHistorialId);
  const historialVisita: VisitaAgenciaWithRelations | null =
    historialVisitaRes && 'data' in historialVisitaRes && historialVisitaRes.success
      ? historialVisitaRes.data
      : null;

  const [search, setSearch] = useState('');
  const [agenciaFilter, setAgenciaFilter] = useState('');
  const [tipoFilter, setTipoFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const handleToggleMetrics = () => {
    const next = !showMetrics;
    localStorage.setItem(METRICS_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(METRICS_EVENT));
  };

  const handleResetFilters = () => {
    setSearch('');
    setAgenciaFilter('');
    setTipoFilter('');
    setEstadoFilter('');
    setFechaDesde('');
    setFechaHasta('');
  };

  return (
    <div className="space-y-3">
      {/* Cabecera unificada: Breadcrumbs + Botón Métricas + Acción Principal */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Soporte TI' },
            { label: 'Visitas a Agencias' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-visitas"
            variant="outline"
            size="sm"
            onClick={handleToggleMetrics}
            leftIcon={
              showMetrics ? (
                <EyeOff className="w-4 h-4 text-[#605e5c]" />
              ) : (
                <BarChart3 className="w-4 h-4 text-[#107c10]" />
              )
            }
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          {canCreate('visitas') && (
            <Button
              id="btn-nueva-visita"
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Nueva Visita
            </Button>
          )}
        </div>
      </div>

      {showMetrics && <VisitasMetrics />}

      <VisitasFilters
        search={search}
        onSearchChange={setSearch}
        agenciaFilter={agenciaFilter}
        onAgenciaChange={setAgenciaFilter}
        tipoFilter={tipoFilter}
        onTipoChange={setTipoFilter}
        estadoFilter={estadoFilter}
        onEstadoChange={setEstadoFilter}
        fechaDesde={fechaDesde}
        onFechaDesdeChange={setFechaDesde}
        fechaHasta={fechaHasta}
        onFechaHastaChange={setFechaHasta}
        onReset={handleResetFilters}
      />

      <VisitasTable
        search={search}
        agenciaFilter={agenciaFilter}
        tipoFilter={tipoFilter}
        estadoFilter={estadoFilter}
        fechaDesde={fechaDesde}
        fechaHasta={fechaHasta}
        onEdit={(v) => setEditingVisita(v)}
        onPrint={(v) => setPrintingVisita(v)}
        onCerrarConPdf={(v) => setCerrandoVisita(v)}
      />

      <VisitaCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(created) => setEditingVisita(created)}
        onViewHistorialPdf={(id) => setPreviewHistorialId(id)}
      />

      <VisitaEditModal
        isOpen={Boolean(editingVisita)}
        visita={editingVisita}
        onClose={() => setEditingVisita(null)}
      />

      <VisitaPrintModal
        isOpen={Boolean(printingVisita)}
        visita={printingVisita}
        onClose={() => setPrintingVisita(null)}
      />

      <VisitaPrintModal
        isOpen={Boolean(previewHistorialId && historialVisita)}
        visita={historialVisita}
        onClose={() => setPreviewHistorialId(null)}
      />

      <VisitaCierreModal
        isOpen={Boolean(cerrandoVisita)}
        visita={cerrandoVisita}
        onClose={() => setCerrandoVisita(null)}
      />
    </div>
  );
}
