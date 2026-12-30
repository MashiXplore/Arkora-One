// src/frontend/components/modules/informes/InformesPage.tsx
// Módulo independiente de Informes Técnicos y Dictámenes Oficiales
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { Breadcrumbs, Button } from '@/frontend/components/ui';
import { InformesMetrics } from './InformesMetrics';
import { InformesFilters } from './InformesFilters';
import { InformesTable } from './InformesTable';
import { InformeCreateModal } from './InformeCreateModal';
import { InformeEditModal } from './InformeEditModal';
import { InformeDetailModal } from './InformeDetailModal';
import { InformePrintModal } from './InformePrintModal';
import { Plus, EyeOff, BarChart3 } from 'lucide-react';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import type { InformeWithRelations } from '@/types/orden.types';

export function InformesPage() {
  const { canCreate } = useMyPermissions();
  const [showMetrics, setShowMetrics] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_informes');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_informes', String(next));
      }
      return next;
    });
  };

  const [search, setSearch] = useState('');
  const [tipoFilter, setTipoFilter] = useState('');
  const [agenciaFilter, setAgenciaFilter] = useState('');

  // Modales
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingInforme, setEditingInforme] = useState<InformeWithRelations | null>(null);
  const [detailInformeId, setDetailInformeId] = useState<number | null>(null);
  const [printInforme, setPrintInforme] = useState<InformeWithRelations | null>(null);

  const handleResetFilters = () => {
    setSearch('');
    setTipoFilter('');
    setAgenciaFilter('');
  };

  return (
    <div className="space-y-2">
      {/* Fila superior compacta: Breadcrumbs + Botones de Acción y Toggle Métricas */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs
          items={[
            { label: 'Servicio Técnico TI' },
            { label: 'Informes Técnicos' },
          ]}
        />

        <div className="flex items-center gap-2">
          {/* Botón para Ocultar / Mostrar Métricas */}
          <Button
            id="btn-toggle-metrics-informes"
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

          {canCreate('informes') && (
            <Button
              id="btn-new-informe"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nuevo Informe
            </Button>
          )}
        </div>
      </div>

      {/* Métricas con gráficos adaptativos (condicional) */}
      {showMetrics && <InformesMetrics />}

      {/* Barra de Filtros */}
      <InformesFilters
        search={search}
        onSearchChange={setSearch}
        tipoFilter={tipoFilter}
        onTipoChange={setTipoFilter}
        agenciaFilter={agenciaFilter}
        onAgenciaChange={setAgenciaFilter}
        onReset={handleResetFilters}
      />

      {/* Tabla de Informes */}
      <InformesTable
        search={search}
        tipoFilter={tipoFilter}
        agenciaFilter={agenciaFilter}
        onViewDetail={(id) => setDetailInformeId(id)}
        onEdit={(inf) => setEditingInforme(inf)}
        onPrint={(inf) => setPrintInforme(inf)}
      />

      {/* Modal Crear Informe */}
      <InformeCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {/* Modal Editar Informe */}
      <InformeEditModal
        isOpen={Boolean(editingInforme)}
        onClose={() => setEditingInforme(null)}
        informe={editingInforme}
      />

      {/* Modal Detalle */}
      <InformeDetailModal
        isOpen={Boolean(detailInformeId)}
        onClose={() => setDetailInformeId(null)}
        informeId={detailInformeId}
        onPrint={(inf) => {
          setDetailInformeId(null);
          setPrintInforme(inf);
        }}
      />

      {/* Modal Impresión Oficial */}
      <InformePrintModal
        isOpen={Boolean(printInforme)}
        onClose={() => setPrintInforme(null)}
        informe={printInforme}
      />
    </div>
  );
}
