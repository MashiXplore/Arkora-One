// src/frontend/components/modules/visitas/VisitasTable.tsx
// Tabla persistente de Visitas a Agencias con redimensión de columnas y paginación dinámica (Regla 15)

'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  useVisitas,
  useDeleteVisita,
} from '@/frontend/hooks/useVisitas';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import { visitaService } from '@/frontend/services/visita.service';
import {
  Table,
  Column,
  Badge,
  Button,
  ConfirmDialog,
  showToast,
} from '@/frontend/components/ui';
import {
  Edit2,
  Trash2,
  Printer,
  Upload,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  Building2,
  Eye,
} from 'lucide-react';
import type {
  EstadoVisita,
  VisitaAgenciaWithRelations,
  VisitaFilters,
} from '@/types/visita.types';

export interface VisitasTableProps {
  search: string;
  agenciaFilter: string;
  tipoFilter: string;
  estadoFilter: string;
  fechaDesde: string;
  fechaHasta: string;
  onEdit: (visita: VisitaAgenciaWithRelations) => void;
  onPrint: (visita: VisitaAgenciaWithRelations) => void;
  onCerrarConPdf: (visita: VisitaAgenciaWithRelations) => void;
}

const PAGE_SIZE_KEY = 'arkora_page_size_visitas';
const PAGE_SIZE_EVENT = 'arkora_visitas_pagesize_change';

function subscribePageSize(cb: () => void) {
  window.addEventListener(PAGE_SIZE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(PAGE_SIZE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function getPageSizeSnapshot(): number {
  const saved = Number(localStorage.getItem(PAGE_SIZE_KEY));
  return [10, 20, 50, 100].includes(saved) ? saved : 10;
}

function getPageSizeServerSnapshot(): number {
  return 10;
}

export function VisitasTable({
  search,
  agenciaFilter,
  tipoFilter,
  estadoFilter,
  fechaDesde,
  fechaHasta,
  onEdit,
  onPrint,
  onCerrarConPdf,
}: VisitasTableProps) {
  const filterKey = `${search}|${agenciaFilter}|${tipoFilter}|${estadoFilter}|${fechaDesde}|${fechaHasta}`;
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  const page = pageState.filterKey === filterKey ? pageState.page : 1;
  const pageSize = useSyncExternalStore(
    subscribePageSize,
    getPageSizeSnapshot,
    getPageSizeServerSnapshot
  );
  const [itemToDelete, setItemToDelete] = useState<VisitaAgenciaWithRelations | null>(null);
  const { canUpdate, canDelete } = useMyPermissions();
  const canEditVisita = canUpdate('visitas');
  const canDeleteVisita = canDelete('visitas');

  const setPage = (updater: number | ((prev: number) => number)) => {
    setPageState((prev) => {
      const current = prev.filterKey === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { filterKey, page: next };
    });
  };

  const { data, isLoading } = useVisitas({
    page,
    pageSize,
    search: search || undefined,
    agencia_id: agenciaFilter ? Number(agenciaFilter) : undefined,
    tipo: (tipoFilter as VisitaFilters['tipo']) || undefined,
    estado: (estadoFilter as EstadoVisita) || undefined,
    fecha_desde: fechaDesde || undefined,
    fecha_hasta: fechaHasta || undefined,
  });

  const deleteMutation = useDeleteVisita();

  const visitas: VisitaAgenciaWithRelations[] =
    data && 'data' in data && Array.isArray(data.data) ? data.data : [];
  const pagination = data && 'pagination' in data ? data.pagination : null;

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      const res = await deleteMutation.mutateAsync(itemToDelete.id);
      if (res.success) {
        showToast.success('Borrador eliminado correctamente');
      } else {
        showToast.error(res.error?.message ?? 'No se pudo eliminar');
      }
    } catch {
      showToast.error('Error al eliminar el borrador');
    } finally {
      setItemToDelete(null);
    }
  };

  const renderEstadoBadge = (estado: EstadoVisita) => {
    switch (estado) {
      case 'borrador':
        return <Badge variant="warning">Borrador</Badge>;
      case 'emitido':
        return <Badge variant="info">Emitido</Badge>;
      case 'cerrado':
        return <Badge variant="success">Cerrado</Badge>;
      case 'anulado':
        return <Badge variant="danger">Anulado</Badge>;
    }
  };

  const formatFecha = (val: string | Date) =>
    new Date(val).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });

  const columns: Column<VisitaAgenciaWithRelations>[] = [
    {
      id: 'codigo',
      header: 'N.° Informe',
      defaultWidth: 145,
      minWidth: 110,
      cell: (row) => (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-bold text-[#0078d4] dark:text-[#a3c9ff] block break-words leading-snug">
            {row.codigo}
          </span>
          <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] block leading-snug">
            {formatFecha(row.fecha_visita)}
          </span>
        </div>
      ),
    },
    {
      id: 'agencia',
      header: 'Agencia',
      defaultWidth: 200,
      minWidth: 140,
      cell: (row) => (
        <div className="flex items-start gap-2">
          <Building2 className="w-3.5 h-3.5 text-[#0078d4] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] block break-words leading-snug">
              {row.agencia.nombre}
            </span>
            {row.agencia.sucursal?.nombre && (
              <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] block break-words leading-snug">
                {row.agencia.sucursal.nombre}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'tipos',
      header: 'Trabajos Realizados',
      defaultWidth: 210,
      minWidth: 150,
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.incluye_mant_hardware && (
            <Badge variant="info" size="sm">
              Mant. HW
            </Badge>
          )}
          {row.incluye_act_software && (
            <Badge variant="neutral" size="sm">
              Act. SW
            </Badge>
          )}
          {row.incluye_revision && (
            <Badge variant="warning" size="sm">
              Revisión
            </Badge>
          )}
          {row.incluye_incidencia && (
            <Badge variant="danger" size="sm">
              Incidencia
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: 'cobertura',
      header: 'Equipos / Anexos',
      defaultWidth: 150,
      minWidth: 110,
      cell: (row) => {
        const eqCount = row._count?.equipos ?? row.equipos.length;
        const incCount = row._count?.incidencias ?? row.incidencias.length;
        const anexCount = row._count?.anexos ?? row.anexos.length;
        return (
          <div className="text-[11px] text-[#404752] dark:text-[#c0c7d4] space-y-0.5 leading-snug">
            {eqCount > 0 && <div>{eqCount} equipos atendidos</div>}
            {incCount > 0 && <div>{incCount} incidencias</div>}
            <div>{anexCount} anexos</div>
          </div>
        );
      },
    },
    {
      id: 'tecnico',
      header: 'Elaborado Por',
      defaultWidth: 155,
      minWidth: 120,
      cell: (row) => (
        <span className="text-xs font-medium text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
          {row.tecnico.name}
        </span>
      ),
    },
    {
      id: 'estado',
      header: 'Estado',
      defaultWidth: 125,
      minWidth: 100,
      cell: (row) => (
        <div className="space-y-1">
          {renderEstadoBadge(row.estado)}
          {row.pdf_firmado_ruta && (
            <a
              href={visitaService.getArchivoUrl(row.pdf_firmado_ruta)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[10px] font-semibold text-[#107c10] hover:underline"
            >
              <FileCheck2 className="w-3 h-3 shrink-0" />
              <span>PDF Firmado</span>
            </a>
          )}
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 185,
      minWidth: 145,
      cell: (row) => (
        <div className="flex items-center gap-1 flex-wrap">
          {(row.estado === 'cerrado' || canEditVisita) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(row)}
              leftIcon={
                row.estado === 'cerrado' ? (
                  <Eye className="w-3.5 h-3.5 text-[#0078d4]" />
                ) : (
                  <Edit2 className="w-3.5 h-3.5 text-[#0078d4]" />
                )
              }
              className="px-2 h-7"
              title={row.estado === 'cerrado' ? 'Ver informe cerrado' : 'Editar informe'}
            >
              {row.estado === 'cerrado' ? 'Ver' : 'Editar'}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onPrint(row)}
            className="px-2 h-7"
            title="Vista previa e impresión PDF"
          >
            <Printer className="w-3.5 h-3.5 text-[#404752] dark:text-[#c0c7d4]" />
          </Button>

          {row.estado === 'emitido' && canEditVisita && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onCerrarConPdf(row)}
              className="px-2 h-7"
              title="Subir PDF firmado y cerrar"
            >
              <Upload className="w-3.5 h-3.5 text-[#107c10]" />
            </Button>
          )}

          {row.estado === 'borrador' && canDeleteVisita && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setItemToDelete(row)}
              className="px-2 h-7"
              title="Eliminar borrador"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#ba1a1a]" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const totalRecords = pagination?.totalRecords ?? visitas.length;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <div className="space-y-2">
      <Table
        tableId="visitas"
        enableColumnResizing={true}
        columns={columns}
        data={visitas}
        isLoading={isLoading}
        emptyMessage="No hay visitas a agencias registradas."
      />

      {/* Barra de paginación persistente */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] text-xs">
        <div className="flex items-center gap-2 text-[#605e5c] dark:text-[#a19f9d]">
          <span>Filas:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = Number(e.target.value);
              if (typeof window !== 'undefined') {
                localStorage.setItem(PAGE_SIZE_KEY, String(newSize));
                window.dispatchEvent(new Event(PAGE_SIZE_EVENT));
              }
              setPage(1);
            }}
            className="h-7 px-2 rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] text-xs font-semibold"
          >
            {[10, 20, 50, 100].map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
          <span className="ml-1">
            Total: <strong>{totalRecords}</strong> registros
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
          >
            Anterior
          </Button>
          <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] px-1">
            Pág. {page} de {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
          >
            Siguiente
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
        variant="danger"
        title="Eliminar Borrador"
        message={`¿Eliminar el borrador "${itemToDelete?.codigo}" de ${itemToDelete?.agencia.nombre}?`}
        confirmText="Eliminar"
      />
    </div>
  );
}
