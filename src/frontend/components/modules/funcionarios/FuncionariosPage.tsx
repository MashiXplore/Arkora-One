// src/frontend/components/modules/funcionarios/FuncionariosPage.tsx
// Vista contenedora principal del módulo de Funcionarios y Estructura Organizacional
// Cumple con la Regla 15: Métricas persistentes, cabecera unificada con breadcrumbs y acciones por pestaña.

'use client';

import { useState, useEffect } from 'react';
import { FuncionariosMetrics } from './FuncionariosMetrics';
import { FuncionariosFilters } from './FuncionariosFilters';
import { FuncionariosTable } from './FuncionariosTable';
import { FuncionarioCreateModal } from './FuncionarioCreateModal';
import { FuncionarioEditModal } from './FuncionarioEditModal';
import { SucursalesTab } from './SucursalesTab';
import { AgenciasTab } from './AgenciasTab';
import { CargosTab } from './CargosTab';
import { Breadcrumbs, Button, Tabs } from '@/frontend/components/ui';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { UserPlus, Users, Building2, Building, Briefcase, EyeOff, BarChart3, Plus } from 'lucide-react';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';

export function FuncionariosPage() {
  const { canCreate } = useMyPermissions();
  const canCreateFunc = canCreate('funcionarios');
  const [activeTab, setActiveTab] = useState('funcionarios');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateSucursalOpen, setIsCreateSucursalOpen] = useState(false);
  const [isCreateAgenciaOpen, setIsCreateAgenciaOpen] = useState(false);
  const [isCreateCargoOpen, setIsCreateCargoOpen] = useState(false);
  const [editingFuncionario, setEditingFuncionario] = useState<FuncionarioWithRelations | null>(null);

  // Persistencia de visibilidad de métricas en localStorage (por defecto ocultas en primera visita)
  const [showMetrics, setShowMetrics] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_funcionarios');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_funcionarios', String(next));
      }
      return next;
    });
  };

  // Filtros de Funcionarios
  const [search, setSearch] = useState('');
  const [sucursalFilter, setSucursalFilter] = useState('');
  const [agenciaFilter, setAgenciaFilter] = useState('');
  const [cargoFilter, setCargoFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');

  const handleResetFilters = () => {
    setSearch('');
    setSucursalFilter('');
    setAgenciaFilter('');
    setCargoFilter('');
    setEstadoFilter('');
  };

  const tabs = [
    { id: 'funcionarios', label: 'Funcionarios', icon: <Users className="w-4 h-4" /> },
    { id: 'sucursales', label: 'Sucursales', icon: <Building2 className="w-4 h-4" /> },
    { id: 'agencias', label: 'Agencias', icon: <Building className="w-4 h-4" /> },
    { id: 'cargos', label: 'Cargos y Puestos', icon: <Briefcase className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-2">
      {/* Fila superior unificada: Breadcrumbs + Toggle Métricas + Botón de Acción según Pestaña */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs items={[{ label: 'Funcionarios' }]} />

        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-funcionarios"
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

          {canCreateFunc && activeTab === 'funcionarios' && (
            <Button
              id="btn-new-funcionario"
              variant="primary"
              size="sm"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Nuevo Funcionario
            </Button>
          )}

          {canCreateFunc && activeTab === 'sucursales' && (
            <Button
              id="btn-new-sucursal"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateSucursalOpen(true)}
            >
              Nueva Sucursal
            </Button>
          )}

          {canCreateFunc && activeTab === 'agencias' && (
            <Button
              id="btn-new-agencia"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateAgenciaOpen(true)}
            >
              Nueva Agencia
            </Button>
          )}

          {canCreateFunc && activeTab === 'cargos' && (
            <Button
              id="btn-new-cargo"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateCargoOpen(true)}
            >
              Nuevo Cargo
            </Button>
          )}
        </div>
      </div>

      {/* Métricas visuales del módulo (condicional) */}
      {showMetrics && <FuncionariosMetrics />}

      {/* Navegación por pestañas dentro del panel del módulo */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Pestaña 1: Funcionarios */}
      {activeTab === 'funcionarios' && (
        <div className="space-y-1.5">
          <FuncionariosFilters
            search={search}
            onSearchChange={setSearch}
            sucursalFilter={sucursalFilter}
            onSucursalChange={setSucursalFilter}
            agenciaFilter={agenciaFilter}
            onAgenciaChange={setAgenciaFilter}
            cargoFilter={cargoFilter}
            onCargoChange={setCargoFilter}
            estadoFilter={estadoFilter}
            onEstadoChange={setEstadoFilter}
            onReset={handleResetFilters}
          />
          <FuncionariosTable
            search={search}
            sucursalFilter={sucursalFilter}
            agenciaFilter={agenciaFilter}
            cargoFilter={cargoFilter}
            estadoFilter={estadoFilter}
            onEdit={(func) => setEditingFuncionario(func)}
          />
        </div>
      )}

      {/* Pestaña 2: Sucursales */}
      {activeTab === 'sucursales' && (
        <SucursalesTab
          isCreateOpen={isCreateSucursalOpen}
          onResetCreate={() => setIsCreateSucursalOpen(false)}
        />
      )}

      {/* Pestaña 3: Agencias */}
      {activeTab === 'agencias' && (
        <AgenciasTab
          isCreateOpen={isCreateAgenciaOpen}
          onResetCreate={() => setIsCreateAgenciaOpen(false)}
        />
      )}

      {/* Pestaña 4: Cargos */}
      {activeTab === 'cargos' && (
        <CargosTab
          isCreateOpen={isCreateCargoOpen}
          onResetCreate={() => setIsCreateCargoOpen(false)}
        />
      )}

      {/* Modal de Creación */}
      <FuncionarioCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {/* Modal de Edición */}
      <FuncionarioEditModal
        isOpen={Boolean(editingFuncionario)}
        funcionario={editingFuncionario}
        onClose={() => setEditingFuncionario(null)}
      />
    </div>
  );
}
