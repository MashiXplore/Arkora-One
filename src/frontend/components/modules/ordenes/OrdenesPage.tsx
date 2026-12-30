// src/frontend/components/modules/ordenes/OrdenesPage.tsx
// Vista contenedora única y unificada de Órdenes de Servicio (Servicio Técnico + Custodia + Bitácora)
// Skill: react-modernization, enterprise-ui-design

'use client';

import { useState, useSyncExternalStore } from 'react';
import { Breadcrumbs, Button } from '@/frontend/components/ui';
import { OrdenesMetrics } from './OrdenesMetrics';
import { OrdenesFilters } from './OrdenesFilters';
import { OrdenesTable } from './OrdenesTable';
import { OrdenCreateModal } from './OrdenCreateModal';
import { OrdenEditModal } from './OrdenEditModal';
import { OrdenDetailModal } from './OrdenDetailModal';
import { OrdenPrintModal } from './OrdenPrintModal';
import { AsignacionHistoryModal } from '@/frontend/components/modules/asignaciones/AsignacionHistoryModal';
import { InformeCreateModal } from '@/frontend/components/modules/informes/InformeCreateModal';
import { InformeDetailModal } from '@/frontend/components/modules/informes/InformeDetailModal';
import { InformePrintModal } from '@/frontend/components/modules/informes/InformePrintModal';
import { Plus, EyeOff, BarChart3 } from 'lucide-react';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import type {
  CategoriaOperacionOrden,
  InformeWithRelations,
  OrdenWithRelations,
  UnifiedOperacionItem,
} from '@/types/orden.types';
import type { EquipoWithRelations } from '@/types/equipo.types';

const METRICS_STORAGE_KEY = 'arkora_metrics_visible_ordenes';
const METRICS_STORAGE_EVENT = 'arkora-metrics-visible-ordenes-change';

function subscribeMetricsPref(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(METRICS_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(METRICS_STORAGE_EVENT, callback);
  };
}

function getMetricsPrefSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(METRICS_STORAGE_KEY) === 'true';
}

function getMetricsPrefServerSnapshot(): boolean {
  return false;
}

export interface OrdenesPageProps {
  initialCategoria?: CategoriaOperacionOrden | '';
}

export function OrdenesPage({ initialCategoria = '' }: OrdenesPageProps) {
  const { canCreate } = useMyPermissions();
  const showMetrics = useSyncExternalStore(
    subscribeMetricsPref,
    getMetricsPrefSnapshot,
    getMetricsPrefServerSnapshot
  );

  // Filtros únicos unificados
  const [search, setSearch] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState<CategoriaOperacionOrden | ''>(
    initialCategoria
  );
  const [subtipoFilter, setSubtipoFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');

  // Modales unificados
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UnifiedOperacionItem | null>(null);
  const [detailItem, setDetailItem] = useState<UnifiedOperacionItem | null>(null);

  // Visor PDF unificado (Servicio, Asignación y Bitácora comparten exactamente el mismo formato)
  const [printOrden, setPrintOrden] = useState<OrdenWithRelations | null>(null);
  const [printItem, setPrintItem] = useState<UnifiedOperacionItem | null>(null);
  const [historyEquipo, setHistoryEquipo] = useState<EquipoWithRelations | null>(null);

  // Informes técnicos vinculados a órdenes de servicio
  const [isCreateInformeOpen, setIsCreateInformeOpen] = useState(false);
  const [informeDefaultOrden, setInformeDefaultOrden] = useState<OrdenWithRelations | null>(null);
  const [detailInformeId, setDetailInformeId] = useState<number | null>(null);
  const [printInforme, setPrintInforme] = useState<InformeWithRelations | null>(null);

  const toAsignacionPrintItem = (eq: EquipoWithRelations): UnifiedOperacionItem => ({
    id: String(eq.id),
    uid: `asig-${eq.id}`,
    categoria: 'asignacion',
    codigo: eq.numero_etiqueta,
    fecha: String(eq.updatedAt || eq.createdAt),
    subtipo: 'asignacion',
    subtipoLabel: 'Asignación / Custodia de Activo',
    estado: eq.estado_operativo,
    titulo: `Asignación ${eq.numero_etiqueta}`,
    detalle: eq.observaciones || 'Custodia institucional de activo TI',
    observaciones: eq.observaciones || null,
    equipo: {
      id: eq.id,
      numero_etiqueta: eq.numero_etiqueta,
      numero_serie: eq.numero_serie,
      imagen: eq.imagen,
      estado_operativo: eq.estado_operativo,
      marca: eq.marca,
      modelo: eq.modelo,
      tipo_equipo: eq.tipo_equipo,
    },
    funcionario: eq.funcionario
      ? {
          id: eq.funcionario.id,
          nombre: eq.funcionario.nombre,
          cargo: eq.funcionario.cargo?.nombre || null,
          departamento_area: eq.funcionario.departamento_area || null,
          agencia: eq.funcionario.agencia?.nombre || null,
        }
      : null,
    equipoOriginal: eq,
  });

  const handleToggleMetrics = () => {
    if (typeof window !== 'undefined') {
      const next = !showMetrics;
      localStorage.setItem(METRICS_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(METRICS_STORAGE_EVENT));
    }
  };

  const handleCategoriaChange = (next: CategoriaOperacionOrden | '') => {
    setCategoriaFilter(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next) {
        url.searchParams.set('categoria', next);
      } else {
        url.searchParams.delete('categoria');
      }
      url.searchParams.delete('tab');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    handleCategoriaChange('');
    setSubtipoFilter('');
    setEstadoFilter('');
  };

  return (
    <div className="space-y-2.5">
      {/* Cabecera compacta: Breadcrumbs + Toggle Métricas + Acción Principal Única */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Servicio Técnico TI' },
            { label: 'Órdenes de Servicio' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-ordenes"
            variant="outline"
            size="sm"
            leftIcon={
              showMetrics ? (
                <EyeOff className="w-3.5 h-3.5 text-[#605e5c] dark:text-[#a19f9d]" />
              ) : (
                <BarChart3 className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff]" />
              )
            }
            onClick={handleToggleMetrics}
          >
            {showMetrics ? 'Ocultar Métricas' : 'Mostrar Métricas'}
          </Button>

          {canCreate('work-orders') && (
            <Button
              id="btn-new-orden"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nueva Orden
            </Button>
          )}
        </div>
      </div>

      {/* Métricas consolidadas (condicional) */}
      {showMetrics && <OrdenesMetrics />}

      {/* Barra única de filtros dinámicos */}
      <OrdenesFilters
        search={search}
        onSearchChange={setSearch}
        categoriaFilter={categoriaFilter}
        onCategoriaChange={handleCategoriaChange}
        subtipoFilter={subtipoFilter}
        onSubtipoChange={setSubtipoFilter}
        estadoFilter={estadoFilter}
        onEstadoChange={setEstadoFilter}
        onReset={handleResetFilters}
      />

      {/* Tabla única unificada */}
      <OrdenesTable
        search={search}
        categoriaFilter={categoriaFilter}
        subtipoFilter={subtipoFilter}
        estadoFilter={estadoFilter}
        onViewDetail={(item) => setDetailItem(item)}
        onEdit={(item) => setEditingItem(item)}
        onPrintOrden={(ord) => {
          setPrintItem(null);
          setPrintOrden(ord);
        }}
        onPrintActa={(eq) => {
          setPrintOrden(null);
          setPrintItem(toAsignacionPrintItem(eq));
        }}
        onPrintItem={(item) => {
          setPrintOrden(item.categoria === 'servicio' ? item.ordenOriginal ?? null : null);
          setPrintItem(item);
        }}
        onViewCustodiaHistory={(eq) => setHistoryEquipo(eq)}
        onCreateInforme={(ord) => {
          setInformeDefaultOrden(ord);
          setIsCreateInformeOpen(true);
        }}
        onViewInforme={(infId) => setDetailInformeId(infId)}
      />

      {/* Modal único dinámico de creación (Servicio / Asignación / Bitácora) */}
      <OrdenCreateModal
        key={`create-${categoriaFilter || 'servicio'}`}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultCategoria={categoriaFilter || 'servicio'}
      />

      {/* Modal único dinámico de edición */}
      <OrdenEditModal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        item={editingItem}
      />

      {/* Modal único de detalle */}
      <OrdenDetailModal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        item={detailItem}
        onEdit={(item) => setEditingItem(item)}
        onPrintOrden={(ord) => {
          setPrintItem(null);
          setPrintOrden(ord);
        }}
        onPrintActa={(eq) => {
          setPrintOrden(null);
          setPrintItem(toAsignacionPrintItem(eq));
        }}
        onViewCustodiaHistory={(eq) => setHistoryEquipo(eq)}
        onCreateInforme={(ord) => {
          setDetailItem(null);
          setInformeDefaultOrden(ord);
          setIsCreateInformeOpen(true);
        }}
        onViewInforme={(infId) => {
          setDetailItem(null);
          setDetailInformeId(infId);
        }}
      />

      {/* Visor PDF Único Unificado (Servicio / Asignación / Bitácora) */}
      <OrdenPrintModal
        isOpen={Boolean(printOrden || printItem)}
        onClose={() => {
          setPrintOrden(null);
          setPrintItem(null);
        }}
        orden={printOrden}
        item={printItem}
      />

      {/* Historial de Custodia de Equipo */}
      <AsignacionHistoryModal
        isOpen={Boolean(historyEquipo)}
        onClose={() => setHistoryEquipo(null)}
        equipo={historyEquipo}
      />

      {/* Modales de Informes Técnicos vinculados */}
      <InformeCreateModal
        isOpen={isCreateInformeOpen}
        onClose={() => {
          setIsCreateInformeOpen(false);
          setInformeDefaultOrden(null);
        }}
        defaultOrden={informeDefaultOrden}
      />

      <InformeDetailModal
        isOpen={Boolean(detailInformeId)}
        onClose={() => setDetailInformeId(null)}
        informeId={detailInformeId}
        onPrint={(inf) => {
          setDetailInformeId(null);
          setPrintInforme(inf);
        }}
      />

      <InformePrintModal
        isOpen={Boolean(printInforme)}
        onClose={() => setPrintInforme(null)}
        informe={printInforme}
      />
    </div>
  );
}
