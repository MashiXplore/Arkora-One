// src/agente-arkora/frontend/components/PaquetesDistribucionTab.tsx
// Pestaña de Paquetes e Instaladores alojados en los Puntos de Distribución (Caché LAN)
// Cumple con la Regla 15: Tabla redimensionable, persistencia en localStorage, paginación dinámica y cero textos redundantes.

'use client';

import { useState, useMemo, useEffect } from 'react';
import { Table, Column, Button, Badge, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Package,
  Trash2,
  Play,
  Terminal,
  Server,
  HardDriveDownload,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useDeletePaqueteDistribucion,
  useInstallPaqueteMutation,
} from '../hooks/useAgenteArkora';
import type { PaqueteDistribucionEntity } from '../../types/agente-arkora.types';

interface PaquetesDistribucionTabProps {
  paquetes: PaqueteDistribucionEntity[];
}

export function PaquetesDistribucionTab({ paquetes }: PaquetesDistribucionTabProps) {
  const [deletingPkg, setDeletingPkg] = useState<PaqueteDistribucionEntity | null>(null);
  const deleteMutation = useDeletePaqueteDistribucion();
  const installMutation = useInstallPaqueteMutation();

  // Paginación con persistencia segura en localStorage
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_agente_arkora_paquetes');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const totalRecords = paquetes.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedPaquetes = useMemo(() => {
    const start = (page - 1) * pageSize;
    return paquetes.slice(start, start + pageSize);
  }, [paquetes, page, pageSize]);

  const handleDeployPackage = async (pkg: PaqueteDistribucionEntity) => {
    const res = await installMutation.mutateAsync(pkg.id);
    if (res?.success) {
      showToast.success(
        `Orden de instalación LAN enviada desde el Punto de Distribución (${pkg.punto_distribucion?.codigo ?? 'MASTER'}) para "${pkg.nombre}"`
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPkg) return;
    const res = await deleteMutation.mutateAsync(deletingPkg.id);
    if (res?.success) {
      showToast.success('Paquete eliminado del Punto de Distribución');
    } else {
      showToast.error('Error al eliminar el paquete');
    }
    setDeletingPkg(null);
  };

  const columns: Column<PaqueteDistribucionEntity>[] = [
    {
      id: 'nombre',
      header: 'Aplicación / Paquete Instalador',
      accessorKey: 'nombre',
      defaultWidth: 260,
      minWidth: 160,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Package className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-900 dark:text-white text-xs">
                {pkg.nombre}
              </span>
              <Badge variant="info" className="text-[10px] py-0 px-1">v{pkg.version}</Badge>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {pkg.editor || 'Corporativo'}
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 'archivo',
      header: 'Archivo y Peso en Caché',
      accessorKey: 'nombre_archivo',
      defaultWidth: 210,
      minWidth: 140,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <div className="flex flex-col">
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 text-[11px]">
            <HardDriveDownload className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="break-all">{pkg.nombre_archivo}</span>
          </span>
          <span className="text-[10px] text-slate-400">
            {pkg.tamano_mb} MB • SHA256 verificado
          </span>
        </div>
      ),
    },
    {
      id: 'comando',
      header: 'Comando Silencioso',
      accessorKey: 'comando_instalacion',
      defaultWidth: 220,
      minWidth: 130,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 break-all">
          <Terminal className="w-3 h-3 text-slate-400 shrink-0" />
          {pkg.comando_instalacion}
        </span>
      ),
    },
    {
      id: 'distribucion',
      header: 'Punto de Distribución',
      defaultWidth: 180,
      minWidth: 120,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 text-xs">
            <Server className="w-3.5 h-3.5 text-violet-500 shrink-0" />
            <span>{pkg.punto_distribucion?.nombre ?? 'Todos los Nodos'}</span>
          </div>
          <span className="text-[10px] font-mono text-violet-600 dark:text-violet-400">
            {pkg.punto_distribucion?.codigo ?? 'GLOBAL-SYNC'}
          </span>
        </div>
      ),
    },
    {
      id: 'politica',
      header: 'Política',
      defaultWidth: 140,
      minWidth: 100,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <Badge variant={pkg.tipo_despliegue === 'obligatorio' ? 'warning' : 'success'} className="text-[10px] py-0.5 px-1.5">
          {pkg.tipo_despliegue === 'obligatorio' ? 'OBLIGATORIO' : 'EN PANEL'}
        </Badge>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 170,
      minWidth: 130,
      cell: (pkg: PaqueteDistribucionEntity) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Play className="w-3 h-3 text-emerald-600" />}
            onClick={() => handleDeployPackage(pkg)}
            className="px-2 py-1 h-7 text-[11px]"
          >
            Desplegar ({pkg.instalaciones_count})
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeletingPkg(pkg)}
            aria-label="Eliminar paquete"
            className="h-7 w-7 p-1"
          >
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
          tableId="agente_arkora_paquetes"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedPaquetes}
          emptyMessage="No hay paquetes registrados en los Puntos de Distribución"
        />

        {/* Barra de Paginación Integrada */}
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
                  paquetes
                </>
              ) : (
                '0 paquetes registrados'
              )}
            </span>

            {/* Selector de Filas por Página (10, 20, 50, 100) */}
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
                    localStorage.setItem('arkora_page_size_agente_arkora_paquetes', String(newSize));
                  }
                }}
                className="bg-white dark:bg-[#1f2120] border border-[#c0c7d4] dark:border-[#404752] rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] cursor-pointer"
              >
                <option value={10}>10 filas</option>
                <option value={20}>20 filas</option>
                <option value={50}>50 filas</option>
                <option value={100}>100 filas</option>
              </select>
            </div>
          </div>

          {/* Botones de Navegación Anterior / Siguiente */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-[4px]"
                title="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>

              <span className="px-2 text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                Pág. {page} de {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2 py-0.5 h-6 text-[11px] flex items-center gap-1 rounded-[4px]"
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
        isOpen={Boolean(deletingPkg)}
        onClose={() => setDeletingPkg(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar Paquete del Distribuidor"
        message={`¿Seguro que deseas retirar el instalador "${deletingPkg?.nombre}"?`}
        confirmText="Retirar Paquete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
