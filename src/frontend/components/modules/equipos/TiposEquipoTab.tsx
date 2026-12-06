// src/frontend/components/modules/equipos/TiposEquipoTab.tsx
// Panel integrado para la gestión de Tipos de Equipo dentro del módulo de Equipos (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  useTiposEquipo,
  useMarcas,
  useCreateTipoEquipo,
  useUpdateTipoEquipo,
  useDeleteTipoEquipo,
} from '@/frontend/hooks/useEquipos';
import { Table, Column, Badge, Button, Modal, Input, Select, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, Cpu, Layers, Laptop, ChevronLeft, ChevronRight, X, Send, Save } from 'lucide-react';
import type { TipoEquipo } from '@/types/equipo.types';

export interface TiposEquipoTabProps {
  isCreateOpen?: boolean;
  onResetCreate?: () => void;
}

export function TiposEquipoTab({ isCreateOpen = false, onResetCreate }: TiposEquipoTabProps = {}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTipo, setEditingTipo] = useState<TipoEquipo | null>(null);
  const [tipoToDelete, setTipoToDelete] = useState<TipoEquipo | null>(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [slug, setSlug] = useState('');
  const [selectedMarcaIds, setSelectedMarcaIds] = useState<number[]>([]);
  const [estado, setEstado] = useState(true);

  // Paginación con persistencia segura en localStorage
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_tipos_equipo');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const { data: tiposData, isLoading } = useTiposEquipo();
  const { data: marcasData } = useMarcas();

  const createMutation = useCreateTipoEquipo();
  const updateMutation = useUpdateTipoEquipo();
  const deleteMutation = useDeleteTipoEquipo();

  const tipos =
    tiposData && 'success' in tiposData && tiposData.success && Array.isArray(tiposData.data)
      ? tiposData.data
      : [];

  const marcas =
    marcasData && 'success' in marcasData && marcasData.success && Array.isArray(marcasData.data)
      ? marcasData.data
      : [];

  const totalRecords = tipos.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedTipos = useMemo(() => {
    const start = (page - 1) * pageSize;
    return tipos.slice(start, start + pageSize);
  }, [tipos, page, pageSize]);

  const handleOpenCreate = () => {
    setEditingTipo(null);
    setNombre('');
    setSlug('');
    setSelectedMarcaIds([]);
    setEstado(true);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isCreateOpen) {
      handleOpenCreate();
      onResetCreate?.();
    }
  }, [isCreateOpen, onResetCreate]);

  const handleOpenEdit = (tipo: TipoEquipo) => {
    setEditingTipo(tipo);
    setNombre(tipo.nombre);
    setSlug(tipo.slug ?? '');
    const associatedIds =
      tipo.marcas_asociadas && tipo.marcas_asociadas.length > 0
        ? tipo.marcas_asociadas.map((m) => m.marcaId)
        : tipo.marcaId
        ? [tipo.marcaId]
        : [];
    setSelectedMarcaIds(associatedIds);
    setEstado(tipo.estado);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      showToast.error('El nombre del tipo es obligatorio');
      return;
    }

    try {
      if (editingTipo) {
        const result = await updateMutation.mutateAsync({
          id: editingTipo.id,
          data: {
            nombre,
            slug: slug || undefined,
            marcaIds: selectedMarcaIds,
            marcaId: selectedMarcaIds.length === 1 ? selectedMarcaIds[0] : null,
            estado,
          },
        });
        if (result.success) {
          showToast.success('Tipo de equipo actualizado');
          setIsModalOpen(false);
        } else {
          showToast.error(result.error?.message ?? 'Error al actualizar');
        }
      } else {
        const result = await createMutation.mutateAsync({
          nombre,
          slug: slug || undefined,
          marcaIds: selectedMarcaIds,
          marcaId: selectedMarcaIds.length === 1 ? selectedMarcaIds[0] : undefined,
          estado,
        });
        if (result.success) {
          showToast.success('Tipo de equipo creado');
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
    if (!tipoToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(tipoToDelete.id);
      if (result.success) {
        showToast.success('Tipo de equipo eliminado');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión');
    } finally {
      setTipoToDelete(null);
    }
  };

  const columns: Column<TipoEquipo>[] = [
    {
      id: 'nombre',
      header: 'Tipo de Equipo',
      accessorKey: 'nombre',
      defaultWidth: 230,
      minWidth: 160,
      cell: (row: TipoEquipo) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.nombre}</span>
            {row.slug && <div className="text-[11px] text-slate-400">slug: {row.slug}</div>}
          </div>
        </div>
      ),
    },
    {
      id: 'marca',
      header: 'Marcas Asociadas',
      defaultWidth: 220,
      minWidth: 150,
      cell: (row: TipoEquipo) => {
        const marcasList =
          row.marcas_asociadas && row.marcas_asociadas.length > 0
            ? row.marcas_asociadas.map((m) => m.marca?.nombre).filter(Boolean)
            : row.marca?.nombre
            ? [row.marca.nombre]
            : [];

        if (marcasList.length === 0) {
          return (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              Todas las marcas
            </span>
          );
        }

        return (
          <div className="flex flex-wrap gap-1 max-w-[280px]">
            {marcasList.map((mName, idx) => (
              <span
                key={idx}
                className="inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
              >
                {mName}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      id: 'modelos',
      header: 'Modelos en Catálogo',
      defaultWidth: 160,
      minWidth: 110,
      cell: (row: TipoEquipo) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
          <Layers className="w-3 h-3" />
          {row._count?.modelos ?? 0} modelos
        </span>
      ),
    },
    {
      id: 'equipos',
      header: 'Equipos Registrados',
      defaultWidth: 160,
      minWidth: 110,
      cell: (row: TipoEquipo) => (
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
      cell: (row: TipoEquipo) => (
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
      cell: (row: TipoEquipo) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(row)} title="Editar tipo" className="h-7 w-7 p-1">
            <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setTipoToDelete(row)} title="Eliminar tipo" className="h-7 w-7 p-1">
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
          tableId="tipos_equipo"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedTipos}
          isLoading={isLoading}
          emptyMessage="No hay tipos de equipo registrados en el catálogo"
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
                  tipos
                </>
              ) : (
                '0 tipos registrados'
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
                    localStorage.setItem('arkora_page_size_tipos_equipo', String(newSize));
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
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingTipo ? 'Editar Tipo de Equipo' : 'Nuevo Tipo de Equipo'}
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
                  id="tipo-nombre"
                  label="Nombre del Tipo *"
                  size="sm"
                  autoComplete="off"
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    if (!editingTipo) {
                      setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    }
                  }}
                />

                <Input
                  id="tipo-slug"
                  label="Identificador Único (Slug)"
                  size="sm"
                  autoComplete="off"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Marcas Asociadas
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedMarcaIds.length === marcas.length) {
                        setSelectedMarcaIds([]);
                      } else {
                        setSelectedMarcaIds(marcas.map((m) => m.id));
                      }
                    }}
                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    {selectedMarcaIds.length === marcas.length ? 'Deseleccionar todas' : 'Seleccionar todas'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800 min-h-[42px] items-center">
                  {marcas.map((m) => {
                    const isSelected = selectedMarcaIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMarcaIds((prev) =>
                            isSelected ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                          );
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        {m.nombre}
                      </button>
                    );
                  })}
                </div>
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
                {estado ? 'Tipo activo' : 'Tipo inactivo'}
              </span>
            </button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              leftIcon={editingTipo ? <Save className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              isLoading={createMutation.isPending || updateMutation.isPending}
              className="rounded-xl px-4 h-8 text-xs font-bold"
            >
              {editingTipo ? 'Guardar Cambios' : 'Crear Tipo'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Diálogo Eliminar */}
      <ConfirmDialog
        isOpen={Boolean(tipoToDelete)}
        title="Eliminar Tipo de Equipo"
        message={`¿Estás seguro de que deseas eliminar el tipo "${tipoToDelete?.nombre}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setTipoToDelete(null)}
      />
    </div>
  );
}
