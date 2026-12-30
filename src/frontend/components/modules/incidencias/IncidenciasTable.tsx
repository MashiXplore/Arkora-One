// src/frontend/components/modules/incidencias/IncidenciasTable.tsx
// Tabla de Incidencias con redimensión interactiva, paginación en servidor y acciones rápidas (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect } from 'react';
import {
  useIncidencias,
  useDeleteIncidencia,
  useEscalarIncidencia,
} from '@/frontend/hooks/useIncidencias';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  History,
  ArrowUpRight,
  Laptop,
  User,
} from 'lucide-react';
import type {
  IncidenciaWithRelations,
  EstadoIncidencia,
  SeveridadIncidencia,
  CategoriaIncidencia,
} from '@/types/incidencia.types';

export interface IncidenciasTableProps {
  search: string;
  estadoFilter: string;
  severidadFilter: string;
  categoriaFilter: string;
  onEdit: (incidencia: IncidenciaWithRelations) => void;
  onViewEquipoHistorial: (equipoId: number) => void;
}

export function IncidenciasTable({
  search,
  estadoFilter,
  severidadFilter,
  categoriaFilter,
  onEdit,
  onViewEquipoHistorial,
}: IncidenciasTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [itemToDelete, setItemToDelete] = useState<IncidenciaWithRelations | null>(null);
  const [itemToEscalate, setItemToEscalate] = useState<IncidenciaWithRelations | null>(null);
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditIncidencia = canUpdate('incidents');
  const canDeleteIncidencia = canDelete('incidents');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_incidencias');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, estadoFilter, severidadFilter, categoriaFilter]);

  const { data, isLoading } = useIncidencias({
    page,
    pageSize,
    search: search || undefined,
    estado: (estadoFilter as EstadoIncidencia) || undefined,
    severidad: (severidadFilter as SeveridadIncidencia) || undefined,
    categoria: (categoriaFilter as CategoriaIncidencia) || undefined,
  });

  const deleteMutation = useDeleteIncidencia();
  const escalarMutation = useEscalarIncidencia();

  const incidencias =
    data && 'data' in data && Array.isArray(data.data)
      ? (data.data as IncidenciaWithRelations[])
      : [];
  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const res = await deleteMutation.mutateAsync(itemToDelete.id);
      if (res.success) {
        showToast.success('Incidencia eliminada correctamente');
      } else {
        showToast.error(res.error?.message ?? 'No se pudo eliminar');
      }
    } catch {
      showToast.error('Error al eliminar la incidencia');
    } finally {
      setItemToDelete(null);
    }
  };

  const handleEscalar = async () => {
    if (!itemToEscalate) return;
    try {
      const res = await escalarMutation.mutateAsync({
        id: itemToEscalate.id,
        payload: { tipo_servicio: 'reparacion' },
      });
      if (res.success && res.data) {
        showToast.success(`Escalada a Orden ${res.data.orden.numero_orden}`);
      } else if (!res.success) {
        showToast.error(res.error?.message ?? 'No se pudo escalar');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al escalar a orden');
    } finally {
      setItemToEscalate(null);
    }
  };

  const getSeveridadBadge = (sev: SeveridadIncidencia) => {
    switch (sev) {
      case 'critica':
        return <Badge variant="danger">Crítica</Badge>;
      case 'alta':
        return <Badge variant="warning">Alta</Badge>;
      case 'media':
        return <Badge variant="info">Media</Badge>;
      case 'baja':
        return <Badge variant="success">Baja</Badge>;
    }
  };

  const getEstadoBadge = (est: EstadoIncidencia) => {
    switch (est) {
      case 'abierta':
        return <Badge variant="danger">Abierta</Badge>;
      case 'en_analisis':
        return <Badge variant="warning">En Análisis</Badge>;
      case 'escalada_orden':
        return <Badge variant="info">Escalada a Orden</Badge>;
      case 'resuelta':
        return <Badge variant="success">Resuelta</Badge>;
      case 'cerrada':
        return <Badge variant="neutral">Cerrada</Badge>;
    }
  };

  const formatCategoria = (cat: CategoriaIncidencia) => {
    const map: Record<CategoriaIncidencia, string> = {
      hardware: 'Hardware',
      software: 'Software',
      red: 'Red / Enlace',
      periferico: 'Periférico',
      usuario: 'Acceso / Usuario',
      otro: 'Otro',
    };
    return map[cat] ?? cat;
  };

  const columns: Column<IncidenciaWithRelations>[] = [
    {
      id: 'codigo',
      header: 'Código',
      defaultWidth: 110,
      cell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
            {row.codigo}
          </span>
          <div className="text-[10px] text-slate-400">
            {new Date(row.fecha_reporte).toLocaleDateString('es-BO')}
          </div>
        </div>
      ),
    },
    {
      id: 'incidencia',
      header: 'Incidencia / Falla',
      defaultWidth: 250,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug">
          <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
            {row.titulo}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {formatCategoria(row.categoria)}
          </div>
        </div>
      ),
    },
    {
      id: 'equipo',
      header: 'Equipo TI',
      defaultWidth: 185,
      cell: (row) => (
        <button
          type="button"
          onClick={() => onViewEquipoHistorial(row.equipo_id)}
          className="text-left group space-y-0.5 hover:opacity-90"
          title="Ver histórico 360° de este equipo"
        >
          <div className="flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 underline decoration-dotted">
              {row.equipo.numero_etiqueta}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words leading-snug">
            {row.equipo.marca.nombre} {row.equipo.modelo.nombre}
          </div>
        </button>
      ),
    },
    {
      id: 'responsables',
      header: 'Reportante / Técnico',
      defaultWidth: 175,
      cell: (row) => (
        <div className="space-y-0.5 text-[11px] break-words leading-snug">
          <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
            <User className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{row.funcionario?.nombre ?? row.reportado_por.name}</span>
          </div>
          <div className="text-slate-400">
            Téc: {row.tecnico?.name ?? 'Sin asignar'}
          </div>
        </div>
      ),
    },
    {
      id: 'severidad',
      header: 'Severidad',
      defaultWidth: 100,
      cell: (row) => getSeveridadBadge(row.severidad),
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 140,
      cell: (row) => (
        <div className="space-y-1">
          {getEstadoBadge(row.estado)}
          {row.orden && (
            <div className="font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              {row.orden.numero_orden}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 140,
      cell: (row) => {
        const canEscalate =
          !row.orden_id && row.estado !== 'resuelta' && row.estado !== 'cerrada';
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60"
              onClick={() => onViewEquipoHistorial(row.equipo_id)}
              title="Histórico 360° del equipo"
            >
              <History className="w-3.5 h-3.5" />
            </Button>
            {canEscalate && canEditIncidencia && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60"
                onClick={() => setItemToEscalate(row)}
                title="Escalar a Orden de Servicio"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            )}
            {canEditIncidencia && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-slate-600 dark:text-slate-300"
                onClick={() => onEdit(row)}
                title="Editar / Resolver"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </Button>
            )}
            {canDeleteIncidencia && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                onClick={() => setItemToDelete(row)}
                title="Eliminar"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-2">
      <Table
        columns={columns}
        data={incidencias}
        isLoading={isLoading}
        emptyMessage="No hay incidencias registradas con los filtros aplicados"
        tableId="incidencias"
        enableColumnResizing={true}
      />

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <span>Filas:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setPageSize(newSize);
                setPage(1);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('arkora_page_size_incidencias', String(newSize));
                }
              }}
              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold"
            >
              {[10, 20, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span>
              Total: <strong className="text-slate-900 dark:text-slate-100">{pagination.totalRecords}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Anterior
            </Button>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Pág. {pagination.page} de {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar Incidencia"
        message={`¿Estás seguro de eliminar la incidencia ${itemToDelete?.codigo ?? ''}?`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(itemToEscalate)}
        onClose={() => setItemToEscalate(null)}
        onConfirm={handleEscalar}
        title="Escalar a Orden de Servicio"
        message={`Se generará una Orden de Servicio técnico para el equipo ${itemToEscalate?.equipo.numero_etiqueta ?? ''} y pasará a estado En Mantenimiento.`}
        confirmText="Generar Orden"
        variant="primary"
        isLoading={escalarMutation.isPending}
      />
    </div>
  );
}
