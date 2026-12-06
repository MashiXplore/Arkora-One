// src/frontend/components/modules/dashboard/DashboardMasterView.tsx
// Vista Maestra del Dashboard de Arkora TI con Selector de Módulo y Filtro Temporal
// Cumple con la Regla 11 de AGENTS.md: Sin h1, navegación compacta en UNA sola fila, space-y-3, datos en tiempo real
// Skill: react-modernization, modern-web-guidance

'use client';

import React, { useState } from 'react';
import { Breadcrumbs } from '@/frontend/components/ui';
import { useDashboardMetrics } from '@/frontend/hooks/useDashboard';
import type { TimeRange, DashboardModule } from '@/types/dashboard.types';

// Controles de Filtrado en Una Sola Fila
import { ModuleSelector, MODULE_OPTIONS } from './charts/ModuleSelector';
import { TimeRangeSelector } from './charts/TimeRangeSelector';

// Vistas Especializadas por Módulo
import { GeneralDashboardView } from './views/GeneralDashboardView';
import { EquiposDashboardView } from './views/EquiposDashboardView';
import { AgenteArkoraDashboardView } from './views/AgenteArkoraDashboardView';
import { OrdenesDashboardView } from './views/OrdenesDashboardView';
import { FuncionariosDashboardView } from './views/FuncionariosDashboardView';
import { AsignacionesDashboardView } from './views/AsignacionesDashboardView';
import { IncidenciasDashboardView } from './views/IncidenciasDashboardView';
import { InformesDashboardView } from './views/InformesDashboardView';
import { VisitasDashboardView } from './views/VisitasDashboardView';
import { BitacoraDashboardView } from './views/BitacoraDashboardView';
import { AppMovilDashboardView } from './views/AppMovilDashboardView';
import { AgenciasDashboardView } from './views/AgenciasDashboardView';
import { UsuariosDashboardView } from './views/UsuariosDashboardView';

export function DashboardMasterView() {
  const [activeModule, setActiveModule] = useState<DashboardModule>('general');
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [customFrom, setCustomFrom] = useState<string | undefined>();
  const [customTo, setCustomTo] = useState<string | undefined>();

  const { data, isLoading, refetch } = useDashboardMetrics(timeRange, customFrom, customTo, activeModule);

  const metrics = data && 'success' in data && data.success ? data.data : null;

  const handleRangeChange = (range: TimeRange, from?: string, to?: string) => {
    setTimeRange(range);
    setCustomFrom(from);
    setCustomTo(to);
  };

  const currentModuleLabel = MODULE_OPTIONS.find((m) => m.id === activeModule)?.label || 'General';

  return (
    <div className="space-y-3">
      {/* ─────────────────────────────────────────────────────────────
          FILA SUPERIOR ÚNICA: BREADCRUMBS + CONTROLES EN UNA SOLA FILA
          (Cumple estrictamente la Regla 11 de AGENTS.md: Sin h1 ni párrafos)
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <Breadcrumbs
          items={[
            { label: 'Dashboard General', href: '/dashboard' },
            ...(activeModule !== 'general' ? [{ label: currentModuleLabel }] : []),
          ]}
        />

        {/* Controles de Módulo y Tiempo en UNA SOLA FILA COMPACTA */}
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0 overflow-x-auto scrollbar-none">
          <ModuleSelector activeModule={activeModule} onChange={setActiveModule} />
          <TimeRangeSelector
            currentRange={timeRange}
            onChangeRange={handleRangeChange}
            isLoading={isLoading}
            onRefresh={() => refetch()}
          />
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          RENDERIZADO DINÁMICO SEGÚN EL MÓDULO SELECCIONADO
         ───────────────────────────────────────────────────────────── */}
      {metrics ? (
        <>
          {activeModule === 'general' && (
            <GeneralDashboardView
              metrics={metrics}
              isLoading={isLoading}
              onSelectModule={setActiveModule}
            />
          )}
          {activeModule === 'equipos' && <EquiposDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'agente_arkora' && <AgenteArkoraDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'ordenes' && <OrdenesDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'funcionarios' && <FuncionariosDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'asignaciones' && <AsignacionesDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'incidencias' && <IncidenciasDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'informes' && <InformesDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'visitas' && <VisitasDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'bitacora' && <BitacoraDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'app_movil' && <AppMovilDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'agencias' && <AgenciasDashboardView metrics={metrics} isLoading={isLoading} />}
          {activeModule === 'usuarios' && <UsuariosDashboardView metrics={metrics} isLoading={isLoading} />}
        </>
      ) : (
        /* Estado de Carga Elegante */
        <div className="p-12 text-center text-slate-400 font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse">
          Cargando métricas especializadas de {currentModuleLabel}...
        </div>
      )}
    </div>
  );
}
