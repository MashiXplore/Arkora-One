// src/agente-arkora/frontend/components/AgenteArkoraPage.tsx
// Vista contenedora principal del módulo aislado "Agente Arkora"

'use client';

import { useState, useMemo, useEffect } from 'react';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import {
  Plus,
  EyeOff,
  BarChart3,
  Cpu,
  Network,
  Package,
  MonitorSmartphone,
  RefreshCw,
} from 'lucide-react';
import { useAgenteArkoraState } from '../hooks/useAgenteArkora';
import { agenteArkoraFrontendService } from '../services/agente-arkora.service';
import { AgenteArkoraMetrics } from './AgenteArkoraMetrics';
import { AgenteArkoraFilters } from './AgenteArkoraFilters';
import { AgenteArkoraTable } from './AgenteArkoraTable';
import { AgenteCreateModal } from './AgenteCreateModal';
import { AgenteEditModal } from './AgenteEditModal';
import { PuntosDistribucionTab } from './PuntosDistribucionTab';
import { PuntoDistribucionModal } from './PuntoDistribucionModal';
import { PaquetesDistribucionTab } from './PaquetesDistribucionTab';
import { PaqueteDistribucionModal } from './PaqueteDistribucionModal';
import { EquiposAuditadosTab } from './EquiposAuditadosTab';
import { PanelLocalPreviewModal } from './PanelLocalPreviewModal';
import type {
  AgentePerfilEntity,
  EquipoTelemetriaEntity,
  AgenteArkoraMetricsData,
} from '../../types/agente-arkora.types';

const DEFAULT_METRICS: AgenteArkoraMetricsData = {
  totalPerfiles: 0,
  perfilesActivos: 0,
  totalNodos: 0,
  nodosOnline: 0,
  totalPaquetes: 0,
  totalEquiposAuditados: 0,
  cumplimientoOptimo: 0,
  conAlertas: 0,
  ramPromedioAgenteMB: 0,
  ramPromedioNodoMB: 0,
  ahorroCargaServidorPct: 0,
  porNodo: [],
  estadoDiscos: { optimo: 0, advertencia: 0, critico: 0 },
};

export function AgenteArkoraPage() {
  // Tab 1 por defecto: Equipos Recolectados (Telemetría enviada por los agentes instalados)
  const [activeTab, setActiveTab] = useState('equipos');
  const [showMetrics, setShowMetrics] = useState<boolean>(false);
  const { canCreate } = useMyPermissions();
  const canCreateAgente = canCreate('agente-arkora');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_agente_arkora');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
      // Sincronizar el Logo del Sistema para que el icono .exe y el instalador siempre lleven la identidad visual configurada
      void agenteArkoraFrontendService.syncSystemBranding();
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_agente_arkora', String(next));
      }
      return next;
    });
  };

  // Filtros
  const [search, setSearch] = useState('');
  const [nodoFilter, setNodoFilter] = useState('');

  // Modales
  const [isCreateAgentOpen, setIsCreateAgentOpen] = useState(false);
  const [editingPerfil, setEditingPerfil] = useState<AgentePerfilEntity | null>(null);
  const [isCreateNodoOpen, setIsCreateNodoOpen] = useState(false);
  const [isCreatePaqueteOpen, setIsCreatePaqueteOpen] = useState(false);
  const [selectedTelemetriaPanel, setSelectedTelemetriaPanel] =
    useState<EquipoTelemetriaEntity | null>(null);

  const { data, isLoading, isFetching, refetch } = useAgenteArkoraState(search);

  const perfiles = data?.data?.perfiles ?? [];
  const nodos = data?.data?.nodos ?? [];
  const paquetes = data?.data?.paquetes ?? [];
  const telemetrias = data?.data?.telemetrias ?? [];
  const metrics = data?.data?.metrics ?? DEFAULT_METRICS;

  const filteredPerfiles = useMemo(() => {
    if (!nodoFilter) return perfiles;
    return perfiles.filter((p) => String(p.punto_distribucion_id) === nodoFilter);
  }, [perfiles, nodoFilter]);

  const tabs = [
    {
      id: 'equipos',
      label: 'Equipos Recolectados',
      icon: <MonitorSmartphone className="w-4 h-4" />,
      badge: telemetrias.length,
    },
    {
      id: 'perfiles',
      label: 'Agentes',
      icon: <Cpu className="w-4 h-4" />,
      badge: perfiles.length,
    },
    {
      id: 'nodos',
      label: 'Puntos de Distribución',
      icon: <Network className="w-4 h-4" />,
      badge: nodos.length,
    },
    {
      id: 'paquetes',
      label: 'Paquetes',
      icon: <Package className="w-4 h-4" />,
      badge: paquetes.length,
    },
  ];

  return (
    <div className="space-y-2">
      {/* Cabecera compacta: Breadcrumbs + Toggle Métricas + Acción Principal */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs items={[{ label: 'Agente Arkora' }]} />

        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-agente-arkora"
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
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          {activeTab === 'equipos' && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isFetching}
              leftIcon={<RefreshCw className="w-4 h-4 text-blue-600" />}
              onClick={() => refetch()}
            >
              Actualizar
            </Button>
          )}

          {canCreateAgente && activeTab === 'perfiles' && (
            <Button
              id="btn-new-agente-perfil"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateAgentOpen(true)}
            >
              Nuevo Agente
            </Button>
          )}

          {canCreateAgente && activeTab === 'nodos' && (
            <Button
              id="btn-new-punto-distribucion"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateNodoOpen(true)}
            >
              Nuevo Punto de Distribución
            </Button>
          )}

          {canCreateAgente && activeTab === 'paquetes' && (
            <Button
              id="btn-new-paquete-distribucion"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreatePaqueteOpen(true)}
            >
              Agregar Paquete
            </Button>
          )}
        </div>
      </div>

      {/* Métricas visuales con toggle */}
      {showMetrics && <AgenteArkoraMetrics metrics={metrics} isLoading={isLoading} />}

      {/* Navegación por pestañas */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Pestaña 1: Equipos Recolectados y Panel del Agente */}
      {activeTab === 'equipos' && (
        <EquiposAuditadosTab
          telemetrias={telemetrias}
          nodos={nodos}
          onOpenAgentPanel={(tel) => setSelectedTelemetriaPanel(tel)}
        />
      )}

      {/* Pestaña 2: Perfiles de Agente y Descarga */}
      {activeTab === 'perfiles' && (
        <div className="space-y-2">
          <AgenteArkoraFilters
            search={search}
            onSearchChange={setSearch}
            nodoFilter={nodoFilter}
            onNodoFilterChange={setNodoFilter}
            nodos={nodos}
            onReset={() => {
              setSearch('');
              setNodoFilter('');
            }}
          />

          <AgenteArkoraTable
            perfiles={filteredPerfiles}
            onEdit={(perfil) => setEditingPerfil(perfil)}
            onRefresh={() => refetch()}
          />
        </div>
      )}

      {/* Pestaña 3: Puntos de Distribución (Nodos) */}
      {activeTab === 'nodos' && (
        <PuntosDistribucionTab nodos={nodos} onRefresh={() => refetch()} />
      )}

      {/* Pestaña 4: Paquetes e Instaladores del Distribuidor */}
      {activeTab === 'paquetes' && <PaquetesDistribucionTab paquetes={paquetes} />}

      {/* Modales Compactos Cero Scroll (Sin subtítulos ni descripciones) */}
      <AgenteCreateModal
        isOpen={isCreateAgentOpen}
        onClose={() => setIsCreateAgentOpen(false)}
        nodos={nodos}
      />

      <AgenteEditModal
        isOpen={Boolean(editingPerfil)}
        perfil={editingPerfil}
        onClose={() => setEditingPerfil(null)}
        nodos={nodos}
      />

      <PuntoDistribucionModal
        isOpen={isCreateNodoOpen}
        onClose={() => setIsCreateNodoOpen(false)}
      />

      <PaqueteDistribucionModal
        isOpen={isCreatePaqueteOpen}
        onClose={() => setIsCreatePaqueteOpen(false)}
        nodos={nodos}
      />

      <PanelLocalPreviewModal
        isOpen={Boolean(selectedTelemetriaPanel)}
        telemetria={selectedTelemetriaPanel}
        paquetes={paquetes}
        onClose={() => setSelectedTelemetriaPanel(null)}
        onRefresh={() => refetch()}
      />
    </div>
  );
}
