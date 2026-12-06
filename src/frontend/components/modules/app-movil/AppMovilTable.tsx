// src/frontend/components/modules/app-movil/AppMovilTable.tsx
// Tabla persistente y redimensionable de Dispositivos Android conectados (Regla 15 AGENTS.md)

'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  useAppMovilDispositivos,
  useRevocarDispositivoMovil,
} from '@/frontend/hooks/useAppMovil';
import {
  Badge,
  Button,
  Column,
  ConfirmDialog,
  showToast,
  Table,
} from '@/frontend/components/ui';
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { DispositivoMovilEntity } from '@/types/app-movil.types';

export interface AppMovilTableProps {
  search: string;
  estadoFilter: string;
}

const PAGE_SIZE_KEY = 'arkora_page_size_app_movil_dispositivos';
const PAGE_SIZE_EVENT = 'arkora_app_movil_dispositivos_pagesize';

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

export function AppMovilTable({
  search,
  estadoFilter,
}: AppMovilTableProps) {
  const filterKey = `${search}|${estadoFilter}`;
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  const page = pageState.filterKey === filterKey ? pageState.page : 1;

  const setPage = (updater: number | ((prev: number) => number)) => {
    setPageState((prev) => {
      const current = prev.filterKey === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { filterKey, page: next };
    });
  };

  const pageSize = useSyncExternalStore(
    subscribePageSize,
    getPageSizeSnapshot,
    getPageSizeServerSnapshot
  );

  const [targetDevice, setTargetDevice] = useState<DispositivoMovilEntity | null>(null);
  const revocarMutation = useRevocarDispositivoMovil();

  const revocadoFilter =
    estadoFilter === 'revocado' ? true : estadoFilter === 'activo' ? false : undefined;

  const { data: res, isLoading } = useAppMovilDispositivos({
    page,
    pageSize,
    search: search || undefined,
    revocado: revocadoFilter,
  });

  const dispositivos = res?.success ? res.data : [];
  const totalRecords = res?.success ? res.pagination.totalRecords : 0;
  const totalPages = res?.success ? res.pagination.totalPages : 1;

  const handleConfirmToggle = async () => {
    if (!targetDevice) return;
    const nextRevocado = !targetDevice.revocado;
    const out = await revocarMutation.mutateAsync({
      id: targetDevice.id,
      revocado: nextRevocado,
    });

    if (out.success) {
      showToast.success(
        nextRevocado ? 'Dispositivo revocado' : 'Dispositivo rehabilitado'
      );
      setTargetDevice(null);
    } else {
      showToast.error(out.error?.message ?? 'Error al actualizar dispositivo');
    }
  };

  const columns: Column<DispositivoMovilEntity>[] = [
    {
      id: 'usuario',
      header: 'Usuario & Rol',
      defaultWidth: 220,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug">
          <div className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
            {row.usuario?.name ?? 'Usuario'}
          </div>
          <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
            {row.usuario?.role?.name ?? '—'} · {row.usuario?.email ?? ''}
          </div>
        </div>
      ),
    },
    {
      id: 'marca_modelo',
      header: 'Equipo Android',
      defaultWidth: 220,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug">
          <div className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
            {row.marca_modelo || row.nombre_equipo || 'Dispositivo Android'}
          </div>
          <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
            Android {row.android_version || '—'} · ID: {row.device_id.slice(0, 14)}
          </div>
        </div>
      ),
    },
    {
      id: 'app_version',
      header: 'Versión Instalada',
      defaultWidth: 140,
      cell: (row) => (
        <Badge variant="info">{row.app_version ? `v${row.app_version}` : 'v1.0.0'}</Badge>
      ),
    },
    {
      id: 'ultimo_acceso',
      header: 'Último Acceso & IP',
      defaultWidth: 190,
      cell: (row) => (
        <div className="space-y-0.5 break-words leading-snug text-xs">
          <div>{new Date(row.ultimo_acceso).toLocaleString('es-BO')}</div>
          <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
            IP: {row.ip_ultimo || 'Red Local'}
          </div>
        </div>
      ),
    },
    {
      id: 'revocado',
      header: 'Estado & Sesiones',
      defaultWidth: 175,
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.revocado ? (
            <Badge variant="danger">Revocado</Badge>
          ) : (
            <Badge variant="success">Autorizado</Badge>
          )}
          <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
            ({row.sesionesActivas ?? 0} ses.)
          </span>
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Control',
      defaultWidth: 150,
      cell: (row) => (
        <Button
          type="button"
          variant={row.revocado ? 'outline' : 'danger'}
          size="sm"
          onClick={() => setTargetDevice(row)}
          leftIcon={
            row.revocado ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#107c10]" />
            ) : (
              <Ban className="w-3.5 h-3.5" />
            )
          }
        >
          {row.revocado ? 'Habilitar' : 'Revocar'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-2">
      <Table
        tableId="app_movil_dispositivos"
        enableColumnResizing={true}
        columns={columns}
        data={dispositivos}
        isLoading={isLoading}
        emptyMessage="Ningún dispositivo Android ha iniciado sesión todavía"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] text-xs">
        <div className="flex items-center gap-2 text-[#605e5c] dark:text-[#a19f9d]">
          <span>Filas:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = Number(e.target.value);
              localStorage.setItem(PAGE_SIZE_KEY, String(newSize));
              window.dispatchEvent(new Event(PAGE_SIZE_EVENT));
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
            Total: <strong>{totalRecords}</strong> dispositivos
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
        isOpen={Boolean(targetDevice)}
        onClose={() => setTargetDevice(null)}
        onConfirm={handleConfirmToggle}
        isLoading={revocarMutation.isPending}
        variant={targetDevice?.revocado ? 'primary' : 'danger'}
        title={targetDevice?.revocado ? 'Habilitar Dispositivo' : 'Revocar Acceso Móvil'}
        message={
          targetDevice?.revocado
            ? `¿Permitir nuevamente el inicio de sesión desde "${targetDevice.marca_modelo || targetDevice.device_id}"?`
            : `¿Cerrar todas las sesiones activas y bloquear el dispositivo "${targetDevice?.marca_modelo || targetDevice?.device_id}" de ${targetDevice?.usuario?.name}?`
        }
        confirmText={targetDevice?.revocado ? 'Habilitar' : 'Revocar Acceso'}
      />
    </div>
  );
}
