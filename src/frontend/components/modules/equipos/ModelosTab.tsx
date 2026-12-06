// src/frontend/components/modules/equipos/ModelosTab.tsx
// Panel integrado para la gestión de Modelos dentro del módulo de Equipos (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  useModelos,
  useMarcas,
  useTiposEquipo,
  useCreateModelo,
  useUpdateModelo,
  useDeleteModelo,
} from '@/frontend/hooks/useEquipos';
import { Table, Column, Badge, Button, Modal, Input, Select, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, Layers, Laptop, ChevronLeft, ChevronRight, X, Send, Save } from 'lucide-react';
import type { Modelo } from '@/types/equipo.types';

export interface ModelosTabProps {
  isCreateOpen?: boolean;
  onResetCreate?: () => void;
}

export function ModelosTab({ isCreateOpen = false, onResetCreate }: ModelosTabProps = {}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModelo, setEditingModelo] = useState<Modelo | null>(null);
  const [modeloToDelete, setModeloToDelete] = useState<Modelo | null>(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [slug, setSlug] = useState('');
  const [marcaId, setMarcaId] = useState<string>('');
  const [tipoEquipoId, setTipoEquipoId] = useState<string>('');
  const [estado, setEstado] = useState(true);

  // Paginación con persistencia segura en localStorage
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_modelos');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const { data: modelosData, isLoading } = useModelos();
  const { data: marcasData } = useMarcas();
  const { data: tiposData } = useTiposEquipo(marcaId ? Number(marcaId) : undefined);

  const createMutation = useCreateModelo();
  const updateMutation = useUpdateModelo();
  const deleteMutation = useDeleteModelo();

  const modelos =
    modelosData && 'success' in modelosData && modelosData.success && Array.isArray(modelosData.data)
      ? modelosData.data
      : [];

  const marcas =
    marcasData && 'success' in marcasData && marcasData.success && Array.isArray(marcasData.data)
      ? marcasData.data
      : [];

  const tipos =
    tiposData && 'success' in tiposData && tiposData.success && Array.isArray(tiposData.data)
      ? tiposData.data
      : [];

  const totalRecords = modelos.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedModelos = useMemo(() => {
    const start = (page - 1) * pageSize;
    return modelos.slice(start, start + pageSize);
  }, [modelos, page, pageSize]);

  const handleOpenCreate = () => {
    setEditingModelo(null);
    setNombre('');
    setSlug('');
    setMarcaId('');
    setTipoEquipoId('');
    setEstado(true);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isCreateOpen) {
      handleOpenCreate();
      onResetCreate?.();
    }
  }, [isCreateOpen, onResetCreate]);

  const handleOpenEdit = (modelo: Modelo) => {
    setEditingModelo(modelo);
    setNombre(modelo.nombre);
    setSlug(modelo.slug ?? '');
    setMarcaId(String(modelo.marcaId));
    setTipoEquipoId(modelo.tipo_equipo_id ? String(modelo.tipo_equipo_id) : '');
    setEstado(modelo.estado);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      showToast.error('El nombre del modelo es obligatorio');
      return;
    }
    if (!marcaId) {
      showToast.error('Debes seleccionar una marca');
      return;
    }

    try {
      if (editingModelo) {
        const result = await updateMutation.mutateAsync({
          id: editingModelo.id,
          data: {
            nombre,
            slug: slug || undefined,
            marcaId: Number(marcaId),
            tipo_equipo_id: tipoEquipoId ? Number(tipoEquipoId) : null,
            estado,
          },
        });
        if (result.success) {
          showToast.success('Modelo actualizado correctamente');
          setIsModalOpen(false);
        } else {
          showToast.error(result.error?.message ?? 'Error al actualizar');
        }
      } else {
        const result = await createMutation.mutateAsync({
          nombre,
          slug: slug || undefined,
          marcaId: Number(marcaId),
          tipo_equipo_id: tipoEquipoId ? Number(tipoEquipoId) : undefined,
          estado,
        });
        if (result.success) {
          showToast.success('Modelo creado correctamente');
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
    if (!modeloToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(modeloToDelete.id);
      if (result.success) {
        showToast.success('Modelo eliminado correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión');
    } finally {
      setModeloToDelete(null);
    }
  };

  const columns: Column<Modelo>[] = [
    {
      id: 'nombre',
      header: 'Modelo',
      accessorKey: 'nombre',
      defaultWidth: 230,
      minWidth: 160,
      cell: (row: Modelo) => (
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-purple-600 shrink-0" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.nombre}</span>
            {row.slug && <div className="text-[11px] text-slate-400">slug: {row.slug}</div>}
          </div>
        </div>
      ),
    },
    {
      id: 'marca',
      header: 'Marca Fabricante',
      accessorKey: 'marca',
      defaultWidth: 180,
      minWidth: 120,
      cell: (row: Modelo) => (
        <span className="font-semibold text-xs text-purple-600 dark:text-purple-400">
          {row.marca?.nombre}
        </span>
      ),
    },
    {
      id: 'tipo_equipo',
      header: 'Tipo de Equipo',
      accessorKey: 'tipo_equipo',
      defaultWidth: 180,
      minWidth: 120,
      cell: (row: Modelo) => (
        <span className="text-xs text-slate-700 dark:text-slate-300">
          {row.tipo_equipo?.nombre || 'General'}
        </span>
      ),
    },
    {
      id: 'unidades',
      header: 'Unidades Activas',
      defaultWidth: 150,
      minWidth: 110,
      cell: (row: Modelo) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
          <Laptop className="w-3 h-3" />
          {row._count?.equipos ?? 0} unidades
        </span>
      ),
    },
    {
      id: 'estado',
      header: 'Estado',
      accessorKey: 'estado',
      defaultWidth: 100,
      minWidth: 80,
      cell: (row: Modelo) => (
        <Badge variant={row.estado ? 'success' : 'danger'} className="text-[10px] py-0.5 px-1.5">
          {row.estado ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 85,
      minWidth: 70,
      cell: (row: Modelo) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(row)} title="Editar modelo" className="h-7 w-7 p-1">
            <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setModeloToDelete(row)} title="Eliminar modelo" className="h-7 w-7 p-1">
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <Table
          tableId="modelos"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedModelos}
          isLoading={isLoading}
          emptyMessage="No hay modelos registrados en el catálogo"
        />

        {/* Paginación Fluent UI v9 */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-2 border-t border-[#edebe9] dark:border-[#2f3130] text-xs gap-2 bg-[#faf9f8] dark:bg-[#252726]">
          <div className="flex items-center gap-3 text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
            <span>
              {totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {Math.min(page * pageSize, totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {totalRecords}
                  </strong>{' '}
                  modelos
                </>
              ) : (
                '0 modelos registrados'
              )}
            </span>

            <div className="flex items-center gap-1.5 pl-2 border-l border-[#edebe9] dark:border-[#2f3130]">
              <span className="text-[11px] text-[#8a8886] hidden sm:inline">Mostrar:</span>
              <select
                suppressHydrationWarning
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  setPage(1);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('arkora_page_size_modelos', String(newSize));
                  }
                }}
                className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] cursor-pointer"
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
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] font-medium flex items-center gap-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <span className="px-2 text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                Pág. {page} de {totalPages}
              </span>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2 py-0.5 h-6 text-[11px] font-medium flex items-center gap-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Crear / Editar con Cabecera Directa y Cero Scroll */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        size="xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col text-xs" noValidate>
          <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/70 border border-purple-200/80 dark:border-purple-800/60 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingModelo ? 'Editar Modelo' : 'Nuevo Modelo'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-slate-100/70 dark:bg-slate-950 p-3.5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="modelo-nombre"
                  label="Nombre del Modelo *"
                  size="sm"
                  autoComplete="off"
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    if (!editingModelo) {
                      setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    }
                  }}
                />

                <Input
                  id="modelo-slug"
                  label="Identificador Único (Slug)"
                  size="sm"
                  autoComplete="off"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  id="modelo-marca"
                  label="Marca Fabricante *"
                  size="sm"
                  searchable
                  value={marcaId}
                  onChange={(e) => setMarcaId(e.target.value)}
                  options={[
                    { value: '', label: 'Seleccionar...' },
                    ...marcas.map((m) => ({ value: String(m.id), label: m.nombre })),
                  ]}
                />

                <Select
                  id="modelo-tipo"
                  label="Tipo de Equipo"
                  size="sm"
                  searchable
                  value={tipoEquipoId}
                  onChange={(e) => setTipoEquipoId(e.target.value)}
                  options={[
                    { value: '', label: 'General' },
                    ...tipos.map((t) => ({ value: String(t.id), label: t.nombre })),
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 px-5 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={estado}
              onClick={() => setEstado(!estado)}
              className="flex items-center gap-2.5 focus:outline-none"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  estado ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    estado ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {estado ? 'Modelo activo' : 'Modelo inactivo'}
              </span>
            </button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              leftIcon={editingModelo ? <Save className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              isLoading={createMutation.isPending || updateMutation.isPending}
              className="rounded-xl px-4 h-8 text-xs font-bold"
            >
              {editingModelo ? 'Guardar Cambios' : 'Crear Modelo'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Diálogo Eliminar */}
      <ConfirmDialog
        isOpen={Boolean(modeloToDelete)}
        title="Eliminar Modelo"
        message={`¿Estás seguro de que deseas eliminar el modelo "${modeloToDelete?.nombre}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setModeloToDelete(null)}
      />
    </div>
  );
}
