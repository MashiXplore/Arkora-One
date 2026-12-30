// src/frontend/components/modules/bitacora/BitacoraPage.tsx
// Vista contenedora principal del módulo de Bitácora Técnica y Movimientos Internos
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { BitacoraMetrics } from './BitacoraMetrics';
import { BitacoraFilters } from './BitacoraFilters';
import { BitacoraTable } from './BitacoraTable';
import { BitacoraCreateModal } from './BitacoraCreateModal';
import { BitacoraEditModal } from './BitacoraEditModal';
import { BitacoraPrintModal } from './BitacoraPrintModal';
import {
  BookOpen,
  HandHelping,
  FlaskConical,
  ArrowLeftRight,
  Plus,
  BarChart3,
  EyeOff,
} from 'lucide-react';
import type { BitacoraEventoWithRelations } from '@/types/bitacora.types';

type BitacoraTab = 'general' | 'prestamos' | 'laboratorio' | 'trasvases';

export function BitacoraPage() {
  const [activeTab, setActiveTab] = useState<BitacoraTab>('general');
  const [showMetrics, setShowMetrics] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEvento, setEditingEvento] = useState<BitacoraEventoWithRelations | null>(null);
  const [printingEvento, setPrintingEvento] = useState<BitacoraEventoWithRelations | null>(null);

  const [search, setSearch] = useState('');
  const [tipoFilter, setTipoFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_bitacora');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_bitacora', String(next));
      }
      return next;
    });
  };

  const handleTabChange = (tabId: string) => {
    const next = tabId as BitacoraTab;
    setActiveTab(next);
    if (next === 'general') {
      setTipoFilter('');
      setEstadoFilter('');
    } else if (next === 'prestamos') {
      setTipoFilter('prestamo');
      setEstadoFilter('prestado');
    } else if (next === 'laboratorio') {
      setTipoFilter('');
      setEstadoFilter('en_laboratorio');
    } else if (next === 'trasvases') {
      setTipoFilter('trasvase_pieza');
      setEstadoFilter('');
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setTipoFilter('');
    setEstadoFilter('');
    setActiveTab('general');
  };

  return (
    <div className="space-y-3">
      {/* Cabecera unificada: Breadcrumbs + Botones de Acción y Toggle Métricas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Soporte TI' },
            { label: 'Bitácora Técnica' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-bitacora"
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

          <Button
            id="btn-nuevo-evento-bitacora"
            variant="primary"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Registrar Evento
          </Button>
        </div>
      </div>

      {/* Pestañas rápidas de flujo */}
      <Tabs
        activeTab={activeTab}
        onChange={handleTabChange}
        tabs={[
          {
            id: 'general',
            label: 'Bitácora General',
            icon: <BookOpen className="w-3.5 h-3.5" />,
          },
          {
            id: 'prestamos',
            label: 'Préstamos Activos',
            icon: <HandHelping className="w-3.5 h-3.5" />,
          },
          {
            id: 'laboratorio',
            label: 'En Laboratorio',
            icon: <FlaskConical className="w-3.5 h-3.5" />,
          },
          {
            id: 'trasvases',
            label: 'Trasvases de Piezas',
            icon: <ArrowLeftRight className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {showMetrics && <BitacoraMetrics />}

      <BitacoraFilters
        search={search}
        onSearchChange={setSearch}
        tipoFilter={tipoFilter}
        onTipoChange={setTipoFilter}
        estadoFilter={estadoFilter}
        onEstadoChange={setEstadoFilter}
        onReset={handleResetFilters}
      />

      <BitacoraTable
        search={search}
        tipoFilter={tipoFilter}
        estadoFilter={estadoFilter}
        onEdit={(ev) => setEditingEvento(ev)}
        onPrint={(ev) => setPrintingEvento(ev)}
      />

      <BitacoraCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      <BitacoraEditModal
        isOpen={Boolean(editingEvento)}
        evento={editingEvento}
        onClose={() => setEditingEvento(null)}
      />

      <BitacoraPrintModal
        isOpen={Boolean(printingEvento)}
        evento={printingEvento}
        onClose={() => setPrintingEvento(null)}
      />
    </div>
  );
}
