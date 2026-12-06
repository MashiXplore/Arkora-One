// src/frontend/components/modules/equipos/MarcasTab.tsx
// Panel integrado para la gestión de Marcas dentro del módulo de Equipos (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createMarcaSchema, type CreateMarcaInput } from '@/backend/validators/equipo.validator';
import { useMarcas, useCreateMarca, useUpdateMarca, useDeleteMarca } from '@/frontend/hooks/useEquipos';
import { Table, Column, Badge, Button, Modal, Input, ConfirmDialog, showToast } from '@/frontend/components/ui';
import { Edit2, Trash2, Layers, Laptop, ChevronLeft, ChevronRight, X, Send, Save, Tag } from 'lucide-react';
import type { Marca } from '@/types/equipo.types';

export interface MarcasTabProps {
  isCreateOpen?: boolean;
  onResetCreate?: () => void;
}

export function MarcasTab({ isCreateOpen = false, onResetCreate }: MarcasTabProps = {}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMarca, setEditingMarca] = useState<Marca | null>(null);
  const [marcaToDelete, setMarcaToDelete] = useState<Marca | null>(null);

  // Paginación con persistencia segura en localStorage
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_marcas');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const { data, isLoading } = useMarcas();
  const createMutation = useCreateMarca();
  const updateMutation = useUpdateMarca();
  const deleteMutation = useDeleteMarca();

  const marcas =
    data && 'success' in data && data.success && Array.isArray(data.data) ? data.data : [];

  const totalRecords = marcas.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedMarcas = useMemo(() => {
    const start = (page - 1) * pageSize;
    return marcas.slice(start, start + pageSize);
  }, [marcas, page, pageSize]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateMarcaInput>({
    resolver: zodResolver(createMarcaSchema),
    mode: 'onBlur',
    defaultValues: {
      nombre: '',
      slug: '',
      estado: true,
    },
  });

  const estado = watch('estado');

  const handleOpenCreate = () => {
    setEditingMarca(null);
    reset({
      nombre: '',
      slug: '',
      estado: true,
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isCreateOpen) {
      handleOpenCreate();
      onResetCreate?.();
    }
  }, [isCreateOpen, onResetCreate]);

  const handleOpenEdit = (marca: Marca) => {
    setEditingMarca(marca);
    reset({
      nombre: marca.nombre,
      slug: marca.slug,
      estado: marca.estado,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (values: CreateMarcaInput) => {
    try {
      if (editingMarca) {
        const result = await updateMutation.mutateAsync({
          id: editingMarca.id,
          data: values,
        });
        if (result.success) {
          showToast.success('Marca actualizada correctamente');
          setIsModalOpen(false);
        } else {
          showToast.error(result.error?.message ?? 'Error al actualizar');
        }
      } else {
        const result = await createMutation.mutateAsync(values);
        if (result.success) {
          showToast.success('Marca creada correctamente');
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
    if (!marcaToDelete) return;
    try {
      const result = await deleteMutation.mutateAsync(marcaToDelete.id);
      if (result.success) {
        showToast.success('Marca eliminada correctamente');
      } else {
        showToast.error(result.error?.message ?? 'Error al eliminar');
      }
    } catch {
      showToast.error('Error de conexión');
    } finally {
      setMarcaToDelete(null);
    }
  };

  const columns: Column<Marca>[] = [
    {
      id: 'nombre',
      header: 'Marca Fabricante',
      accessorKey: 'nombre',
      defaultWidth: 240,
      minWidth: 160,
      cell: (row: Marca) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs shrink-0">
            {row.nombre.charAt(0).toUpperCase()}
          </div>
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{row.nombre}</span>
            <div className="text-[11px] text-slate-400">slug: {row.slug}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'modelos',
      header: 'Modelos Registrados',
      defaultWidth: 170,
      minWidth: 120,
      cell: (row: Marca) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
          <Layers className="w-3 h-3" />
          {row._count?.modelos ?? 0} modelos
        </span>
      ),
    },
    {
      id: 'equipos',
      header: 'Equipos Asociados',
      defaultWidth: 170,
      minWidth: 120,
      cell: (row: Marca) => (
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
      defaultWidth: 110,
      minWidth: 80,
      cell: (row: Marca) => (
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
      cell: (row: Marca) => (
        <div className="flex items-center gap-0.5 justify-end">
          <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(row)} title="Editar marca" className="h-7 w-7 p-1">
            <Edit2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMarcaToDelete(row)} title="Eliminar marca" className="h-7 w-7 p-1">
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
          tableId="marcas"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedMarcas}
          isLoading={isLoading}
          emptyMessage="No hay marcas registradas en el catálogo"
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
                  marcas
                </>
              ) : (
                '0 marcas registradas'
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
                    localStorage.setItem('arkora_page_size_marcas', String(newSize));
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
        <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="flex flex-col text-xs" noValidate>
          <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/70 border border-purple-200/80 dark:border-purple-800/60 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
                <Tag className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingMarca ? 'Editar Marca' : 'Nueva Marca'}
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
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="marca-nombre"
                label="Nombre de la Marca *"
                size="sm"
                autoComplete="off"
                error={errors.nombre?.message}
                {...register('nombre', {
                  onChange: (e) => {
                    if (!editingMarca) {
                      setValue('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    }
                  },
                })}
              />
              <Input
                id="marca-slug"
                label="Identificador Único (Slug)"
                size="sm"
                autoComplete="off"
                error={errors.slug?.message}
                {...register('slug')}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 px-5 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={estado}
              onClick={() => setValue('estado', !estado)}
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
                {estado ? 'Marca activa' : 'Marca inactiva'}
              </span>
            </button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              leftIcon={editingMarca ? <Save className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              isLoading={isSubmitting}
              className="rounded-xl px-4 h-8 text-xs font-bold"
            >
              {editingMarca ? 'Guardar Cambios' : 'Crear Marca'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Diálogo Eliminar */}
      <ConfirmDialog
        isOpen={Boolean(marcaToDelete)}
        title="Eliminar Marca"
        message={`¿Estás seguro de que deseas eliminar la marca "${marcaToDelete?.nombre}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setMarcaToDelete(null)}
      />
    </div>
  );
}
