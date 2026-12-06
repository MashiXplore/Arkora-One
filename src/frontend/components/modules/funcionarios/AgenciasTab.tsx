// src/frontend/components/modules/funcionarios/AgenciasTab.tsx
// Panel integrado para la gestión de Agencias dentro del módulo de Funcionarios
// Cumple con la Regla 15: Redimensión, cero textos de ayuda, persistencia y paginación.

'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  useAgencias,
  useSucursales,
  useCreateAgencia,
  useUpdateAgencia,
  useDeleteAgencia,
} from '@/frontend/hooks/useFuncionarios';
import { Table, Column, Badge, Button, Modal, Input, Select, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, Building, MapPin, Phone, Users, ChevronLeft, ChevronRight, X, Plus, Save } from 'lucide-react';
import type { Agencia } from '@/types/funcionario.types';

export interface AgenciasTabProps {
  isCreateOpen?: boolean;
  onResetCreate?: () => void;
}

export function AgenciasTab({ isCreateOpen = false, onResetCreate }: AgenciasTabProps = {}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgencia, setEditingAgencia] = useState<Agencia | null>(null);
  const [agenciaToDelete, setAgenciaToDelete] = useState<Agencia | null>(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [sucursalId, setSucursalId] = useState<string>('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [estado, setEstado] = useState(true);

  // Paginación con persistencia segura en localStorage
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_agencias');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const { data: agenciasData, isLoading } = useAgencias();
  const { data: sucursalesData } = useSucursales();

  const createMutation = useCreateAgencia();
  const updateMutation = useUpdateAgencia();
  const deleteMutation = useDeleteAgencia();

  const agencias =
    agenciasData && 'success' in agenciasData && agenciasData.success && Array.isArray(agenciasData.data)
      ? agenciasData.data
      : [];

  const sucursales =
    sucursalesData && 'success' in sucursalesData && sucursalesData.success && Array.isArray(sucursalesData.data)
      ? sucursalesData.data
      : [];

  const totalRecords = agencias.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedAgencias = useMemo(() => {
    const start = (page - 1) * pageSize;
    return agencias.slice(start, start + pageSize);
  }, [agencias, page, pageSize]);

  const handleOpenCreate = () => {
    setEditingAgencia(null);
    setNombre('');
    setSucursalId('');
    setDireccion('');
    setTelefono('');
    setEstado(true);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isCreateOpen) {
      handleOpenCreate();
      onResetCreate?.();
    }
  }, [isCreateOpen, onResetCreate]);

  const handleOpenEdit = (agencia: Agencia) => {
    setEditingAgencia(agencia);
    setNombre(agencia.nombre);
    setSucursalId(String(agencia.sucursalId));
    setDireccion(agencia.direccion ?? '');
    setTelefono(agencia.telefono ?? '');
    setEstado(agencia.estado);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      showToast.error('El nombre de la agencia es obligatorio');
      return;
    }
    if (!sucursalId) {
      showToast.error('Debes seleccionar una sucursal');
      return;
    }

    try {
      if (editingAgencia) {
        const result = await updateMutation.mutateAsync({
          id: editingAgencia.id,
          data: {
            nombre,
            sucursalId: Number(sucursalId),
            direccion: direccion || null,
            telefono: telefono || null,
            estado,
          },
        });
        if (result.success) {
          showToast.success('Agencia actualizada correctamente');
          setIsModalOpen(false);
        } else {
          showToast.error(result.error?.message ?? 'Error al actualizar');
        }
      } else {
        const result = await createMutation.mutateAsync({
          nombre,
          sucursalId: Number(sucursalId),
          direccion: direccion || undefined,
          telefono: telefono || undefined,
          estado,
        });
        if (result.success) {
          showToast.success('Agencia creada correctamente');
          setIsModalOpen(false);
        } else {
          showToast.error(result.error?.message ?? 'Error al crear');
        }
      }
    } catch {
      showToast.error('Error de conexión');
    }
  };

  const handleDelete = async () => {
    if (!agenciaToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(agenciaToDelete.id);
      if (result.success) {
        showToast.success('Agencia eliminada correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión');
    } finally {
      setAgenciaToDelete(null);
    }
  };

  const columns: Column<Agencia>[] = [
    {
      id: 'nombre',
      header: 'Agencia',
      accessorKey: 'nombre',
      defaultWidth: 220,
      minWidth: 150,
      cell: (row: Agencia) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
            <Building className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.nombre}</span>
        </div>
      ),
    },
    {
      id: 'sucursal',
      header: 'Sucursal Perteneciente',
      accessorKey: 'sucursal',
      defaultWidth: 190,
      minWidth: 130,
      cell: (row: Agencia) => (
        <span className="font-semibold text-xs text-indigo-600 dark:text-indigo-400">
          {row.sucursal?.nombre}
        </span>
      ),
    },
    {
      id: 'contacto',
      header: 'Contacto y Ubicación',
      accessorKey: 'direccion',
      defaultWidth: 200,
      minWidth: 130,
      cell: (row: Agencia) => (
        <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
          {row.direccion && (
            <div className="flex items-center gap-1 text-[11px]">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate max-w-[180px]">{row.direccion}</span>
            </div>
          )}
          {row.telefono && (
            <div className="flex items-center gap-1 text-slate-500 text-[11px]">
              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{row.telefono}</span>
            </div>
          )}
          {!row.direccion && !row.telefono && <span className="text-slate-400 text-[11px]">Sin datos</span>}
        </div>
      ),
    },
    {
      id: 'funcionarios',
      header: 'Personal Asignado',
      defaultWidth: 150,
      minWidth: 110,
      cell: (row: Agencia) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
          <Users className="w-3 h-3" />
          {row._count?.funcionarios ?? 0} funcionarios
        </span>
      ),
    },
    {
      id: 'estado',
      header: 'Estado',
      accessorKey: 'estado',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: Agencia) => (
        <Badge variant={row.estado ? 'success' : 'danger'} className="text-[10px] py-0.5 px-1.5">
          {row.estado ? 'Activa' : 'Inactiva'}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: Agencia) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(row)} title="Editar agencia" className="h-7 w-7 p-1">
            <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAgenciaToDelete(row)} title="Eliminar agencia" className="h-7 w-7 p-1">
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <Table
          tableId="agencias"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedAgencias}
          isLoading={isLoading}
          emptyMessage="No hay agencias registradas"
        />

        {/* Paginación */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 text-xs gap-2 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3 text-slate-500 text-[11px]">
            <span>
              {totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {Math.min(page * pageSize, totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {totalRecords}
                  </strong>{' '}
                  agencias
                </>
              ) : (
                '0 agencias registradas'
              )}
            </span>

            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 hidden sm:inline">Mostrar:</span>
              <select
                suppressHydrationWarning
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  setPage(1);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('arkora_page_size_agencias', String(newSize));
                  }
                }}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value={10}>10 filas</option>
                <option value={20}>20 filas</option>
                <option value={50}>50 filas</option>
                <option value={100}>100 filas</option>
              </select>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>

              <span className="px-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Pág. {page} de {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-md"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Crear / Editar en 2 Columnas y Cero Scroll */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAgencia ? 'Editar Agencia' : 'Nueva Agencia'}
        size="xl"
        hideHeader={true}
      >
        <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/20">
              <Building className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
              {editingAgencia ? `Editar Agencia · ${editingAgencia.nombre}` : 'Nueva Agencia'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3" noValidate>
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-3 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="agencia-nombre"
                label="Nombre de la Agencia *"
                size="sm"
                autoComplete="off"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
              <Select
                id="agencia-sucursal"
                label="Sucursal Regional *"
                size="sm"
                searchable
                value={sucursalId}
                onChange={(e) => setSucursalId(e.target.value)}
                options={sucursales.map((s) => ({ value: String(s.id), label: s.nombre }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="agencia-telefono"
                label="Teléfono de Contacto"
                size="sm"
                type="text"
                inputMode="tel"
                autoComplete="off"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
              />
              <Input
                id="agencia-direccion"
                label="Dirección Física"
                size="sm"
                autoComplete="off"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={estado}
                onClick={() => setEstado(!estado)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  estado ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                    estado ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Agencia activa
              </span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={createMutation.isPending || updateMutation.isPending}
              leftIcon={editingAgencia ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            >
              {editingAgencia ? 'Guardar Cambios' : 'Crear Agencia'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Diálogo Eliminar */}
      <ConfirmDialog
        isOpen={Boolean(agenciaToDelete)}
        title="Eliminar Agencia"
        message={`¿Estás seguro de que deseas eliminar la agencia "${agenciaToDelete?.nombre}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setAgenciaToDelete(null)}
      />
    </div>
  );
}
