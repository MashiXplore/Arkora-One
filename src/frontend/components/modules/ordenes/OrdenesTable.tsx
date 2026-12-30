// src/frontend/components/modules/ordenes/OrdenesTable.tsx
// Tabla única unificada de Órdenes de Servicio, Asignaciones y Bitácora Técnica (Regla 15)
// Skill: react-modernization, persistent-table-state, enterprise-ui-design

'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  useOrdenesUnified,
  useDeleteOrden,
  useUpdateOrden,
} from '@/frontend/hooks/useOrdenes';
import {
  useDeleteBitacora,
  useUpdateBitacora,
} from '@/frontend/hooks/useBitacora';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { Table, Column, Badge, Button, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus,
  FileCheck2,
  Laptop,
  User,
  Printer,
  CheckCircle2,
  ArrowRight,
  ArrowRightLeft,
  History,
  RotateCcw,
  Wrench,
  BookOpen,
  PackageOpen,
} from 'lucide-react';
import type {
  CategoriaOperacionOrden,
  OrdenWithRelations,
  Prioridad,
  UnifiedOperacionItem,
} from '@/types/orden.types';
import type { EquipoWithRelations } from '@/types/equipo.types';

const PAGE_SIZE_KEY = 'arkora_page_size_ordenes';
const PAGE_SIZE_EVENT = 'arkora-page-size-ordenes-change';

function subscribePageSize(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(PAGE_SIZE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PAGE_SIZE_EVENT, callback);
  };
}

function getPageSizeSnapshot(): number {
  if (typeof window === 'undefined') return 10;
  const val = Number(localStorage.getItem(PAGE_SIZE_KEY));
  return val && [10, 20, 50, 100].includes(val) ? val : 10;
}

function getPageSizeServerSnapshot(): number {
  return 10;
}

export interface OrdenesTableProps {
  search: string;
  categoriaFilter: CategoriaOperacionOrden | '';
  subtipoFilter: string;
  estadoFilter: string;
  onViewDetail: (item: UnifiedOperacionItem) => void;
  onEdit: (item: UnifiedOperacionItem) => void;
  onPrintOrden: (orden: OrdenWithRelations) => void;
  onPrintActa: (equipo: EquipoWithRelations) => void;
  onPrintItem?: (item: UnifiedOperacionItem) => void;
  onViewCustodiaHistory: (equipo: EquipoWithRelations) => void;
  onCreateInforme: (orden: OrdenWithRelations) => void;
  onViewInforme: (informeId: number) => void;
}

export function OrdenesTable({
  search,
  categoriaFilter,
  subtipoFilter,
  estadoFilter,
  onViewDetail,
  onEdit,
  onPrintOrden,
  onPrintActa,
  onPrintItem,
  onViewCustodiaHistory,
  onCreateInforme,
  onViewInforme,
}: OrdenesTableProps) {
  const { canCreate, canUpdate, canDelete } = useMyPermissions();
  const canEditOrder = canUpdate('work-orders');
  const canDeleteOrder = canDelete('work-orders');
  const canEmitInforme = canCreate('informes') || canCreate('work-orders');

  const filterSignature = `${search}|${categoriaFilter}|${subtipoFilter}|${estadoFilter}`;
  const [paginationState, setPaginationState] = useState<{ sig: string; page: number }>({
    sig: filterSignature,
    page: 1,
  });

  const page = paginationState.sig === filterSignature ? paginationState.page : 1;
  const setPage = (updater: number | ((p: number) => number)) => {
    setPaginationState((prev) => {
      const current = prev.sig === filterSignature ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { sig: filterSignature, page: next };
    });
  };

  const pageSize = useSyncExternalStore(
    subscribePageSize,
    getPageSizeSnapshot,
    getPageSizeServerSnapshot
  );

  const [itemToDelete, setItemToDelete] = useState<UnifiedOperacionItem | null>(null);
  const [itemToClose, setItemToClose] = useState<{
    item: UnifiedOperacionItem;
    mode: 'orden_finalizado' | 'bit_devuelto' | 'bit_finalizado';
  } | null>(null);

  const { data, isLoading } = useOrdenesUnified({
    page,
    pageSize,
    search: search || undefined,
    categoria: categoriaFilter || undefined,
    subtipo: subtipoFilter || undefined,
    estado: estadoFilter || undefined,
  });

  const deleteOrdenMutation = useDeleteOrden();
  const updateOrdenMutation = useUpdateOrden();
  const deleteBitacoraMutation = useDeleteBitacora();
  const updateBitacoraMutation = useUpdateBitacora();

  const items =
    data && 'data' in data && Array.isArray(data.data)
      ? (data.data as UnifiedOperacionItem[])
      : [];
  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      if (itemToDelete.categoria === 'servicio' && itemToDelete.ordenOriginal) {
        const res = await deleteOrdenMutation.mutateAsync(itemToDelete.ordenOriginal.id);
        if (res.success) {
          showToast.success('Orden de servicio eliminada');
        } else {
          showToast.error(res.error?.message ?? 'Error al eliminar orden');
        }
      } else if (itemToDelete.categoria === 'bitacora' && itemToDelete.bitacoraOriginal) {
        const res = await deleteBitacoraMutation.mutateAsync(itemToDelete.bitacoraOriginal.id);
        if (res.success) {
          showToast.success('Registro de bitácora eliminado');
        } else {
          showToast.error(res.error?.message ?? 'Error al eliminar registro');
        }
      }
    } catch {
      showToast.error('Error al procesar la eliminación');
    } finally {
      setItemToDelete(null);
    }
  };

  const handleConfirmClose = async () => {
    if (!itemToClose) return;
    try {
      const { item, mode } = itemToClose;
      if (mode === 'orden_finalizado' && item.ordenOriginal) {
        const res = await updateOrdenMutation.mutateAsync({
          id: item.ordenOriginal.id,
          data: { estado: 'finalizado' },
        });
        if (res.success) {
          showToast.success(`Orden ${item.codigo} finalizada`);
        } else {
          showToast.error(res.error?.message ?? 'No se pudo finalizar');
        }
      } else if (item.bitacoraOriginal) {
        const res = await updateBitacoraMutation.mutateAsync({
          id: item.bitacoraOriginal.id,
          data: mode === 'bit_devuelto' ? { marcar_devuelto: true } : { marcar_finalizado: true },
        });
        if (res.success) {
          showToast.success(
            mode === 'bit_devuelto' ? 'Préstamo marcado como devuelto' : 'Movimiento finalizado'
          );
        } else {
          showToast.error(res.error?.message ?? 'No se pudo actualizar');
        }
      }
    } catch {
      showToast.error('Error al actualizar estado');
    } finally {
      setItemToClose(null);
    }
  };

  const formatDate = (dateVal: string) => {
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getCategoriaPill = (cat: CategoriaOperacionOrden) => {
    switch (cat) {
      case 'servicio':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#eff6fc] text-[#0078d4] border border-[#c7e0f4] dark:bg-[#002e5a]/50 dark:text-[#a3c9ff] dark:border-[#004883]">
            <Wrench className="w-2.5 h-2.5" />
            Servicio
          </span>
        );
      case 'asignacion':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#dff6dd] text-[#107c10] border border-[#a8e0a4] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
            <ArrowRightLeft className="w-2.5 h-2.5" />
            Custodia
          </span>
        );
      case 'bitacora':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#f5f0fa] text-[#8764b8] border border-[#d8c8ee] dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800">
            <BookOpen className="w-2.5 h-2.5" />
            Bitácora
          </span>
        );
    }
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'creado':
        return <Badge variant="info">Creado</Badge>;
      case 'en_proceso':
        return <Badge variant="warning">En Proceso</Badge>;
      case 'finalizado':
        return <Badge variant="success">Finalizado</Badge>;
      case 'entregado':
        return <Badge variant="success">Entregado</Badge>;
      case 'cancelado':
        return <Badge variant="danger">Cancelado</Badge>;
      case 'asignado':
        return <Badge variant="success">Asignado</Badge>;
      case 'devuelto':
        return <Badge variant="info">Devuelto</Badge>;
      case 'prestado':
        return <Badge variant="danger">Prestado</Badge>;
      case 'en_laboratorio':
        return <Badge variant="warning">Laboratorio</Badge>;
      case 'activo':
        return <Badge variant="info">Activo</Badge>;
      default:
        return <Badge variant="neutral">{estado}</Badge>;
    }
  };

  const getPrioridadTag = (prio?: Prioridad | null) => {
    if (!prio) return null;
    const styles: Record<Prioridad, string> = {
      urgente: 'text-[#ba1a1a] bg-[#fde7e9] border-[#f1aeb5] dark:bg-rose-950/50 dark:text-rose-300',
      alta: 'text-[#d83b01] bg-[#fff4ce] border-[#f5d08a] dark:bg-amber-950/50 dark:text-amber-300',
      media: 'text-[#0078d4] bg-[#eff6fc] border-[#c7e0f4] dark:bg-[#002e5a]/50 dark:text-[#a3c9ff]',
      baja: 'text-[#605e5c] bg-[#f4f3f2] border-[#edebe9] dark:bg-[#252726] dark:text-[#a19f9d]',
    };
    return (
      <span
        className={`inline-block px-1.5 py-0 rounded-[4px] border text-[9.5px] font-bold uppercase ${styles[prio]}`}
      >
        {prio}
      </span>
    );
  };

  const columns: Column<UnifiedOperacionItem>[] = [
    {
      id: 'codigo',
      header: 'Código / Fecha',
      defaultWidth: 128,
      minWidth: 100,
      cell: (row) => (
        <div className="space-y-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onViewDetail(row)}
            className="justify-start px-0 py-0 h-auto font-mono text-xs font-bold text-[#0078d4] dark:text-[#a3c9ff] hover:underline hover:bg-transparent"
            title="Ver detalle"
          >
            {row.codigo}
          </Button>
          <div className="text-[10.5px] text-[#605e5c] dark:text-[#a19f9d]">
            {formatDate(row.fecha)}
          </div>
        </div>
      ),
    },
    {
      id: 'operacion',
      header: 'Operación / Flujo',
      defaultWidth: 155,
      minWidth: 120,
      cell: (row) => (
        <div className="space-y-1">
          {getCategoriaPill(row.categoria)}
          <div className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
            {row.subtipoLabel}
          </div>
        </div>
      ),
    },
    {
      id: 'equipo',
      header: 'Equipo TI',
      defaultWidth: 190,
      minWidth: 140,
      cell: (row) => (
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1 font-mono text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            <Laptop className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
            <span>{row.equipo.numero_etiqueta}</span>
            {row.equipoDestino && (
              <>
                <ArrowRight className="w-3 h-3 text-[#ba1a1a] shrink-0" />
                <span className="text-[#107c10] dark:text-emerald-400">
                  {row.equipoDestino.numero_etiqueta}
                </span>
              </>
            )}
          </div>
          <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] break-words leading-snug">
            {row.equipo.tipo_equipo.nombre} · {row.equipo.marca.nombre} {row.equipo.modelo.nombre}
          </div>
          {row.componente && (
            <span className="inline-block px-1.5 py-0.5 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/60 border border-[#f5d08a] dark:border-amber-800 text-[10px] font-semibold text-[#d83b01] dark:text-amber-300">
              {row.componente}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'funcionario',
      header: 'Funcionario / Custodio',
      defaultWidth: 185,
      minWidth: 130,
      cell: (row) =>
        row.funcionario ? (
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-start gap-1 text-xs font-medium text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
              <User className="w-3 h-3 text-[#605e5c] shrink-0 mt-0.5" />
              <span>{row.funcionario.nombre}</span>
            </div>
            {(row.funcionario.departamento_area || row.funcionario.agencia) && (
              <div className="text-[10.5px] text-[#605e5c] dark:text-[#a19f9d] break-words leading-snug">
                {[row.funcionario.departamento_area, row.funcionario.agencia]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
            <PackageOpen className="w-3 h-3" />
            Interno TI
          </span>
        ),
    },
    {
      id: 'detalle',
      header: 'Detalle / Resumen',
      defaultWidth: 230,
      minWidth: 150,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug">
          {row.categoria === 'bitacora' && (
            <div className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              {row.titulo}
            </div>
          )}
          <div className="text-[11px] text-[#404752] dark:text-[#c0c7d4]">
            {row.detalle || row.observaciones || 'Sin detalle registrado'}
          </div>
        </div>
      ),
    },
    {
      id: 'tecnico',
      header: 'Técnico',
      defaultWidth: 125,
      minWidth: 95,
      cell: (row) =>
        row.tecnico ? (
          <div className="flex items-center gap-1.5 text-xs text-[#404752] dark:text-[#c0c7d4]">
            <div className="w-5 h-5 rounded-full bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] flex items-center justify-center font-bold text-[10px] shrink-0">
              {row.tecnico.name.charAt(0)}
            </div>
            <span className="break-words leading-snug">{row.tecnico.name}</span>
          </div>
        ) : (
          <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">—</span>
        ),
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 125,
      minWidth: 95,
      cell: (row) => {
        const ord = row.ordenOriginal;
        const isOrdenClosed =
          ord &&
          (ord.estado === 'finalizado' || ord.estado === 'entregado' || ord.estado === 'cancelado');

        return (
          <div className="flex flex-col items-start gap-1">
            <div className="flex flex-wrap items-center gap-1">
              {getEstadoBadge(row.estado)}
              {getPrioridadTag(row.prioridad)}
            </div>

            {ord && ord.informe && (
              <button
                type="button"
                onClick={() => onViewInforme(ord.informe!.id)}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0078d4] hover:underline"
              >
                <FileCheck2 className="w-3 h-3" />
                Ver Informe
              </button>
            )}
            {ord && !ord.informe && !isOrdenClosed && canEmitInforme && (
              <button
                type="button"
                onClick={() => onCreateInforme(ord)}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#605e5c] hover:text-[#0078d4]"
              >
                <FilePlus className="w-3 h-3" />
                Informe
              </button>
            )}
          </div>
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 155,
      minWidth: 120,
      cell: (row) => {
        if (row.categoria === 'servicio' && row.ordenOriginal) {
          const ord = row.ordenOriginal;
          const isClosed =
            ord.estado === 'finalizado' || ord.estado === 'entregado' || ord.estado === 'cancelado';

          return (
            <div className="flex items-center justify-end gap-0.5">
              {!isClosed && canEditOrder && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setItemToClose({ item: row, mode: 'orden_finalizado' })}
                  title="Cerrar orden"
                  className="h-7 w-7 p-1 text-[#107c10] hover:bg-[#dff6dd]/60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (onPrintItem ? onPrintItem(row) : onPrintOrden(ord))}
                title="Imprimir PDF"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#107c10]"
              >
                <Printer className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewDetail(row)}
                title="Ver detalle"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#0078d4]"
              >
                <Eye className="w-3.5 h-3.5" />
              </Button>
              {canEditOrder && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(row)}
                  title="Editar orden"
                  className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#d83b01]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
              )}
              {canDeleteOrder && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setItemToDelete(row)}
                  title="Eliminar orden"
                  className="h-7 w-7 p-1 text-[#ba1a1a] hover:bg-[#fde7e9]/60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          );
        }

        if (row.categoria === 'asignacion' && row.equipoOriginal) {
          const eq = row.equipoOriginal;
          return (
            <div className="flex items-center justify-end gap-0.5">
              {canEditOrder && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(row)}
                  title="Reasignar o devolver equipo"
                  className="h-7 w-7 p-1 text-[#0078d4] hover:bg-[#eff6fc]"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewCustodiaHistory(eq)}
                title="Historial de custodia"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#8764b8]"
              >
                <History className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (onPrintItem ? onPrintItem(row) : onPrintActa(eq))}
                title="Imprimir PDF"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#107c10]"
              >
                <Printer className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewDetail(row)}
                title="Ver detalle"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#0078d4]"
              >
                <Eye className="w-3.5 h-3.5" />
              </Button>
            </div>
          );
        }

        // bitacora (sin botón de cerrar; solo cerrar orden en filas de servicio)
        return (
          <div className="flex items-center justify-end gap-0.5">
            <Link
              href={`/incidents?equipoId=${row.equipo.id}`}
              className="inline-flex items-center justify-center h-7 w-7 p-1 rounded-[4px] text-[#0078d4] hover:bg-[#eff6fc] transition-colors"
              title="Ver histórico 360° del equipo"
            >
              <History className="w-3.5 h-3.5" />
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPrintItem?.(row)}
              title="Imprimir PDF"
              className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#107c10]"
            >
              <Printer className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onViewDetail(row)}
              title="Ver detalle"
              className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#0078d4]"
            >
              <Eye className="w-3.5 h-3.5" />
            </Button>
            {canEditOrder && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(row)}
                title="Editar registro"
                className="h-7 w-7 p-1 text-[#605e5c] hover:text-[#d83b01]"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </Button>
            )}
            {canDeleteOrder && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setItemToDelete(row)}
                title="Eliminar registro"
                className="h-7 w-7 p-1 text-[#ba1a1a] hover:bg-[#fde7e9]/60"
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
    <div className="space-y-1.5">
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <Table
          tableId="ordenes"
          enableColumnResizing={true}
          columns={columns}
          data={items}
          isLoading={isLoading}
          emptyMessage="No se encontraron operaciones con los filtros aplicados"
        />

        {/* Paginación en servidor dinámica */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-1.5 border-t border-[#edebe9] dark:border-[#2f3130] text-xs gap-2 bg-[#faf9f8] dark:bg-[#252726]/60">
          <div className="flex items-center gap-3 text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
            <span>
              {pagination && pagination.totalRecords > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {(pagination.page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {Math.min(pagination.page * pageSize, pagination.totalRecords)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {pagination.totalRecords}
                  </strong>{' '}
                  registros
                </>
              ) : (
                '0 registros'
              )}
            </span>

            <div className="flex items-center gap-1.5 pl-2 border-l border-[#edebe9] dark:border-[#2f3130]">
              <span className="text-[11px] hidden sm:inline">Mostrar:</span>
              <select
                suppressHydrationWarning
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPage(1);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem(PAGE_SIZE_KEY, String(newSize));
                    window.dispatchEvent(new Event(PAGE_SIZE_EVENT));
                  }
                }}
                className="bg-white dark:bg-[#1f2120] border border-[#c0c7d4] dark:border-[#3c4043] rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] cursor-pointer"
              >
                <option value={10}>10 filas</option>
                <option value={20}>20 filas</option>
                <option value={50}>50 filas</option>
                <option value={100}>100 filas</option>
              </select>
            </div>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>

              <span className="px-2 text-[11px] font-bold text-[#404752] dark:text-[#c0c7d4]">
                Pág. {pagination.page} de {pagination.totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(itemToClose)}
        onClose={() => setItemToClose(null)}
        onConfirm={handleConfirmClose}
        title={
          itemToClose?.mode === 'orden_finalizado'
            ? '¿Cerrar Orden de Servicio?'
            : itemToClose?.mode === 'bit_devuelto'
              ? 'Confirmar Devolución'
              : 'Finalizar Movimiento'
        }
        message={
          itemToClose?.mode === 'orden_finalizado'
            ? `¿Confirmas marcar la orden ${itemToClose.item.codigo} como finalizada?`
            : itemToClose?.mode === 'bit_devuelto'
              ? `¿Confirmas la devolución del equipo ${itemToClose.item.equipo.numero_etiqueta}?`
              : `¿Confirmas finalizar el movimiento ${itemToClose?.item.codigo ?? ''}?`
        }
        confirmText="Confirmar"
        cancelText="Cancelar"
        variant="primary"
        isLoading={updateOrdenMutation.isPending || updateBitacoraMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Confirmar Eliminación"
        message={`¿Estás seguro de eliminar el registro ${itemToDelete?.codigo ?? ''}?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
        isLoading={deleteOrdenMutation.isPending || deleteBitacoraMutation.isPending}
      />
    </div>
  );
}
