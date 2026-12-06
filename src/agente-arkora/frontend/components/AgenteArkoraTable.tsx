// src/agente-arkora/frontend/components/AgenteArkoraTable.tsx
// Tabla de Perfiles de Agente Arkora con personalización de columnas, redimensión interactiva
// y paginación persistente (Cumple Regla 15 de AGENTS.md)

'use client';

import { useState, useMemo, useEffect } from 'react';
import { Table, Button, Badge, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Download,
  Edit3,
  Trash2,
  Cpu,
  Server,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { agenteArkoraFrontendService } from '../services/agente-arkora.service';
import { useDeleteAgentePerfil } from '../hooks/useAgenteArkora';
import type { AgentePerfilEntity, ReglaSoftwareItem } from '../../types/agente-arkora.types';

interface AgenteArkoraTableProps {
  perfiles: AgentePerfilEntity[];
  onEdit: (perfil: AgentePerfilEntity) => void;
  onRefresh: () => void;
}

export function AgenteArkoraTable({ perfiles, onEdit, onRefresh }: AgenteArkoraTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_agente_arkora_perfiles');
      if (saved) {
        const val = Number(saved);
        if (val && [10, 20, 50, 100].includes(val)) {
          setPageSize(val);
        }
      }
    }
  }, []);

  const [deletingPerfil, setDeletingPerfil] = useState<AgentePerfilEntity | null>(null);
  const deleteMutation = useDeleteAgentePerfil();

  useEffect(() => {
    setPage(1);
  }, [perfiles.length]);

  const handleDownloadInstaller = (perfil: AgentePerfilEntity) => {
    agenteArkoraFrontendService.triggerInstallerDownload('installer-agent', perfil.id);
    showToast.success(
      `Descargando instalador .exe de "${perfil.nombre}" (${perfil.punto_distribucion?.codigo ?? 'MASTER'})`
    );
    setTimeout(onRefresh, 1000);
  };

  const handleConfirmDelete = async () => {
    if (!deletingPerfil) return;
    const res = await deleteMutation.mutateAsync(deletingPerfil.id);
    if (res?.success) {
      showToast.success('Perfil de Agente eliminado correctamente');
    } else {
      showToast.error(res?.error?.message || 'No se pudo eliminar el perfil');
    }
    setDeletingPerfil(null);
  };

  const parseReglas = (raw: string | null): ReglaSoftwareItem[] => {
    if (!raw) return [];
    try {
      return JSON.parse(raw) as ReglaSoftwareItem[];
    } catch {
      return [];
    }
  };

  const totalPages = Math.ceil(perfiles.length / pageSize) || 1;
  const paginatedPerfiles = useMemo(() => {
    const start = (page - 1) * pageSize;
    return perfiles.slice(start, start + pageSize);
  }, [perfiles, page, pageSize]);

  const columns = [
    {
      id: 'nombre_token',
      header: 'Agente Configurado',
      defaultWidth: 220,
      minWidth: 150,
      cell: (perfil: AgentePerfilEntity) => (
        <div className="flex items-center gap-2 text-xs">
          <div className="w-6 h-6 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 dark:text-slate-100 break-words leading-tight">
                {perfil.nombre}
              </span>
              <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                v{perfil.version}
              </span>
            </div>
            <div className="font-mono text-[10px] text-slate-400 break-words leading-tight">
              {perfil.token_agente} · {perfil.intervalo_escaneo_min} min
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'nodo_distribucion',
      header: 'Punto de Distribución',
      defaultWidth: 190,
      minWidth: 130,
      cell: (perfil: AgentePerfilEntity) => {
        const nodo = perfil.punto_distribucion;
        return (
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1.5 break-words leading-snug">
              <Server className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span className="break-words">{nodo?.nombre ?? 'Servidor Principal'}</span>
            </div>
            <div className="font-mono text-slate-400 text-[11px] pl-5 break-words leading-tight">
              {nodo?.codigo ?? 'DP-MASTER'} · {nodo?.url_host ?? 'central'}:{nodo?.puerto ?? 7480}
            </div>
          </div>
        );
      },
    },
    {
      id: 'modulos_escaneo',
      header: 'Alcance de Auditoría',
      defaultWidth: 185,
      minWidth: 130,
      cell: (perfil: AgentePerfilEntity) => {
        const activeMods = [
          perfil.scan_hardware ? 'Hardware' : null,
          perfil.scan_discos ? 'Discos' : null,
          perfil.scan_software ? 'Software' : null,
          perfil.scan_red ? 'Red LAN' : null,
        ].filter(Boolean);
        return (
          <div className="space-y-0.5 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200 block break-words leading-snug">
              {activeMods.join(' · ') || 'Básico'}
            </span>
            <span className="text-[11px] text-slate-400 block leading-tight">
              Límite Go: {perfil.limite_ram_mb} MB RAM
            </span>
          </div>
        );
      },
    },
    {
      id: 'reglas_software',
      header: 'Reglas de Versiones',
      defaultWidth: 165,
      minWidth: 120,
      cell: (perfil: AgentePerfilEntity) => {
        const reglas = parseReglas(perfil.reglas_software);
        return (
          <div className="space-y-0.5 text-xs">
            {reglas.length === 0 ? (
              <span className="text-slate-400 text-[11px]">Inventario general</span>
            ) : (
              <>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  {reglas.length} regla(s) activa(s)
                </span>
                <span className="text-[11px] text-slate-400 block truncate">
                  {reglas
                    .slice(0, 2)
                    .map((r) => `${r.nombre} >=${r.version_minima}`)
                    .join(', ')}
                </span>
              </>
            )}
          </div>
        );
      },
    },
    {
      id: 'systray',
      header: 'Estado / Seguridad',
      defaultWidth: 135,
      minWidth: 95,
      cell: (perfil: AgentePerfilEntity) => (
        <div className="space-y-0.5 text-xs">
          <Badge
            variant={perfil.habilitar_systray ? 'success' : 'neutral'}
            className="text-[10px] py-0.5 px-1.5"
          >
            {perfil.habilitar_systray ? 'Activo' : 'Oculto'}
          </Badge>
          {perfil.habilitar_panel_tecnico && (
            <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
              <Shield className="w-3 h-3 text-slate-400" /> PIN: {perfil.pin_tecnico}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 185,
      minWidth: 145,
      cell: (perfil: AgentePerfilEntity) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDownloadInstaller(perfil)}
            className="h-7 px-2 text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            title="Descargar instalador .exe"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            <span>Instalador ({perfil.descargas_count})</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(perfil)}
            className="p-1 h-7 w-7"
            title="Editar configuración del agente"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeletingPerfil(perfil)}
            className="p-1 h-7 w-7"
            title="Eliminar perfil de agente"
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
          tableId="agente_arkora_perfiles"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedPerfiles}
          emptyMessage="No hay perfiles de agente configurados"
        />

        {/* Paginación Servidor / Local Persistente */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-2 border-t border-[#edebe9] dark:border-[#2f3130] text-xs gap-2 bg-[#faf9f8] dark:bg-[#252726]">
          <div className="flex items-center gap-3 text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
            <span>
              {perfiles.length > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {Math.min(page * pageSize, perfiles.length)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {perfiles.length}
                  </strong>{' '}
                  agentes
                </>
              ) : (
                '0 agentes configurados'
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
                    localStorage.setItem('arkora_page_size_agente_arkora_perfiles', String(newSize));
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
        isOpen={Boolean(deletingPerfil)}
        onClose={() => setDeletingPerfil(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar Perfil de Agente"
        message={`¿Estás seguro de eliminar el agente "${deletingPerfil?.nombre}"?`}
        confirmText="Eliminar Agente"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
