// src/frontend/components/modules/bitacora/BitacoraTable.tsx
// Tabla de Bitácora Técnica con redimensión interactiva, paginación en servidor y acciones rápidas (Regla 15)
// Skill: react-modernization, persistent-table-state

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  useBitacora,
  useDeleteBitacora,
  useUpdateBitacora,
} from '@/frontend/hooks/useBitacora';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Laptop,
  User,
  History,
  Printer,
} from 'lucide-react';
import type {
  BitacoraEventoWithRelations,
  TipoEventoBitacora,
  EstadoBitacora,
} from '@/types/bitacora.types';

export interface BitacoraTableProps {
  search: string;
  tipoFilter: string;
  estadoFilter: string;
  onEdit: (evento: BitacoraEventoWithRelations) => void;
  onPrint?: (evento: BitacoraEventoWithRelations) => void;
}

export function BitacoraTable({
  search,
  tipoFilter,
  estadoFilter,
  onEdit,
  onPrint,
}: BitacoraTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [itemToDelete, setItemToDelete] = useState<BitacoraEventoWithRelations | null>(null);
  const [itemToClose, setItemToClose] = useState<{
    evento: BitacoraEventoWithRelations;
    mode: 'devuelto' | 'finalizado';
  } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_bitacora');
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
  }, [search, tipoFilter, estadoFilter]);

  const { data, isLoading } = useBitacora({
    page,
    pageSize,
    search: search || undefined,
    tipo_evento: (tipoFilter as TipoEventoBitacora) || undefined,
    estado: (estadoFilter as EstadoBitacora) || undefined,
  });

  const deleteMutation = useDeleteBitacora();
  const updateMutation = useUpdateBitacora();

  const eventos =
    data && 'data' in data && Array.isArray(data.data)
      ? (data.data as BitacoraEventoWithRelations[])
      : [];
  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const res = await deleteMutation.mutateAsync(itemToDelete.id);
      if (res.success) {
        showToast.success('Registro eliminado de bitácora');
      } else {
        showToast.error(res.error?.message ?? 'No se pudo eliminar');
      }
    } catch {
      showToast.error('Error al eliminar el registro');
    } finally {
      setItemToDelete(null);
    }
  };

  const handleQuickComplete = async () => {
    if (!itemToClose) return;
    try {
      const res = await updateMutation.mutateAsync({
        id: itemToClose.evento.id,
        data:
          itemToClose.mode === 'devuelto'
            ? { marcar_devuelto: true }
            : { marcar_finalizado: true },
      });
      if (res.success) {
        showToast.success(
          itemToClose.mode === 'devuelto'
            ? 'Préstamo marcado como devuelto'
            : 'Evento marcado como finalizado'
        );
      } else {
        showToast.error(res.error?.message ?? 'No se pudo actualizar');
      }
    } catch {
      showToast.error('Error al actualizar estado');
    } finally {
      setItemToClose(null);
    }
  };

  const getTipoBadge = (tipo: TipoEventoBitacora) => {
    switch (tipo) {
      case 'recepcion_tecnico':
        return <Badge variant="info">Recepción Técnico</Badge>;
      case 'laboratorio':
        return <Badge variant="warning">Laboratorio</Badge>;
      case 'prestamo':
        return <Badge variant="info">Préstamo</Badge>;
      case 'trasvase_pieza':
        return <Badge variant="danger">Trasvase Pieza</Badge>;
      case 'cambio_repuesto':
        return <Badge variant="success">Cambio Repuesto</Badge>;
      case 'observacion':
        return <Badge variant="neutral">Observación</Badge>;
    }
  };

  const getEstadoBadge = (est: EstadoBitacora) => {
    switch (est) {
      case 'activo':
        return <Badge variant="info">Activo</Badge>;
      case 'en_laboratorio':
        return <Badge variant="warning">En Laboratorio</Badge>;
      case 'prestado':
        return <Badge variant="danger">Prestado</Badge>;
      case 'devuelto':
        return <Badge variant="success">Devuelto</Badge>;
      case 'finalizado':
        return <Badge variant="neutral">Finalizado</Badge>;
    }
  };

  const columns: Column<BitacoraEventoWithRelations>[] = [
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
            {new Date(row.fecha_evento).toLocaleDateString('es-BO')}
          </div>
        </div>
      ),
    },
    {
      id: 'flujo',
      header: 'Tipo / Movimiento',
      defaultWidth: 220,
      cell: (row) => (
        <div className="space-y-1">
          {getTipoBadge(row.tipo_evento)}
          <div className="flex flex-wrap items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Laptop className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="font-mono">{row.equipo.numero_etiqueta}</span>
            {row.equipo_destino && (
              <>
                <ArrowRight className="w-3 h-3 text-rose-500 shrink-0" />
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {row.equipo_destino.numero_etiqueta}
                </span>
              </>
            )}
          </div>
          {row.componente && (
            <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/60 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              {row.componente}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'detalle',
      header: 'Detalle Técnico',
      defaultWidth: 250,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug">
          <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
            {row.titulo}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400">
            {row.descripcion}
          </div>
        </div>
      ),
    },
    {
      id: 'involucrados',
      header: 'Técnico / Funcionario',
      defaultWidth: 180,
      cell: (row) => (
        <div className="space-y-0.5 text-[11px] break-words leading-snug">
          <div className="text-slate-700 dark:text-slate-300 font-medium">
            Téc: {row.tecnico?.name ?? row.registrado_por.name}
          </div>
          {row.funcionario && (
            <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <User className="w-3 h-3 shrink-0" />
              <span>{row.funcionario.nombre}</span>
            </div>
          )}
          {row.fecha_retorno_estimada && row.estado === 'prestado' && (
            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
              Retorno est: {new Date(row.fecha_retorno_estimada).toLocaleDateString('es-BO')}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 120,
      cell: (row) => (
        <div className="space-y-1">
          {getEstadoBadge(row.estado)}
          {row.fecha_retorno_real && (
            <div className="text-[10px] text-slate-400">
              {new Date(row.fecha_retorno_real).toLocaleDateString('es-BO')}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 145,
      cell: (row) => {
        const isPrestado = row.estado === 'prestado';
        const isActivoOLab = row.estado === 'en_laboratorio' || row.estado === 'activo';
        return (
          <div className="flex items-center gap-1">
            {isPrestado && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                onClick={() => setItemToClose({ evento: row, mode: 'devuelto' })}
                title="Marcar préstamo como devuelto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            )}
            {isActivoOLab && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                onClick={() => setItemToClose({ evento: row, mode: 'finalizado' })}
                title="Finalizar movimiento / Salida de laboratorio"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </Button>
            )}
            <Link
              href={`/incidents?equipoId=${row.equipo_id}`}
              className="inline-flex items-center justify-center h-7 w-7 p-1 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors"
              title="Ver histórico 360° del equipo"
            >
              <History className="w-3.5 h-3.5" />
            </Link>
            {onPrint && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-1 text-slate-600 dark:text-slate-300"
                onClick={() => onPrint(row)}
                title="Ver / Descargar Informe PDF"
              >
                <Printer className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-1 text-slate-600 dark:text-slate-300"
              onClick={() => onEdit(row)}
              title="Editar registro"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
              onClick={() => setItemToDelete(row)}
              title="Eliminar registro"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-2">
      <Table
        columns={columns}
        data={eventos}
        isLoading={isLoading}
        emptyMessage="No hay registros en la bitácora técnica"
        tableId="bitacora"
        enableColumnResizing={true}
      />

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <span>Filas:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setPageSize(newSize);
                setPage(1);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('arkora_page_size_bitacora', String(newSize));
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
        title="Eliminar Registro de Bitácora"
        message={`¿Estás seguro de eliminar el registro ${itemToDelete?.codigo ?? ''}?`}
        confirmText="Eliminar"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(itemToClose)}
        onClose={() => setItemToClose(null)}
        onConfirm={handleQuickComplete}
        title={
          itemToClose?.mode === 'devuelto'
            ? 'Confirmar Devolución de Equipo'
            : 'Finalizar Movimiento en Bitácora'
        }
        message={
          itemToClose?.mode === 'devuelto'
            ? `¿Confirmas que el equipo ${itemToClose.evento.equipo.numero_etiqueta} fue devuelto conforme?`
            : `¿Confirmas finalizar el evento ${itemToClose?.evento.codigo ?? ''}?`
        }
        confirmText={itemToClose?.mode === 'devuelto' ? 'Marcar Devuelto' : 'Finalizar'}
        variant="primary"
        isLoading={updateMutation.isPending}
      />
    </div>
  );
}
