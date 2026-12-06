// src/agente-arkora/frontend/components/PuntosDistribucionTab.tsx
// Pestaña de Puntos de Distribución (Nodos por Agencia, Nodo Principal y Nodo de Pruebas)
// Permite descargar el instalador del Nodo en Go (arkora-node.exe) para el mini-servidor de cada agencia.

'use client';

import { useState } from 'react';
import { Button, Badge, ConfirmDialog, showToast } from '@/frontend/components/ui';
import {
  Server,
  Download,
  Trash2,
  CheckCircle2,
  Network,
  FlaskConical,
  Building2,
} from 'lucide-react';
import { agenteArkoraFrontendService } from '../services/agente-arkora.service';
import { useDeletePuntoDistribucion } from '../hooks/useAgenteArkora';
import type { PuntoDistribucionEntity } from '../../types/agente-arkora.types';

interface PuntosDistribucionTabProps {
  nodos: PuntoDistribucionEntity[];
  onRefresh: () => void;
}

export function PuntosDistribucionTab({ nodos, onRefresh }: PuntosDistribucionTabProps) {
  const [deletingNodo, setDeletingNodo] = useState<PuntoDistribucionEntity | null>(null);
  const deleteMutation = useDeletePuntoDistribucion();

  const handleDownloadNodeInstaller = (nodo: PuntoDistribucionEntity) => {
    agenteArkoraFrontendService.triggerInstallerDownload('installer-node', nodo.id);
    showToast.success(`Descargando instalador .exe de "${nodo.nombre}"`);
    setTimeout(onRefresh, 1000);
  };

  const handleDownloadNodeBinary = (nodo: PuntoDistribucionEntity) => {
    const url = agenteArkoraFrontendService.getDownloadUrl('binary-node', nodo.id);
    window.open(url, '_blank');
    showToast.success(`Descargando ejecutable Go del Nodo (arkora-node.exe) para ${nodo.codigo}`);
    setTimeout(onRefresh, 1000);
  };

  const handleConfirmDelete = async () => {
    if (!deletingNodo) return;
    const res = await deleteMutation.mutateAsync(deletingNodo.id);
    if (res?.success) {
      showToast.success('Punto de Distribución eliminado correctamente');
    } else {
      showToast.error(res?.error?.message || 'No se puede eliminar un nodo con agentes vinculados');
    }
    setDeletingNodo(null);
  };

  return (
    <div className="space-y-3">
      {/* Tarjetas de Nodos Distribuidores */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {nodos.map((nodo) => {
          const isMaster = nodo.tipo === 'principal';
          const isTest = nodo.tipo === 'pruebas';

          return (
            <div
              key={nodo.id}
              className="rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between transition-all hover:border-[#c0c7d4] dark:hover:border-[#404752]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-[4px] border flex items-center justify-center shrink-0 ${
                        isMaster
                          ? 'bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] dark:text-[#a3c9ff] border-[#c7e0f4] dark:border-[#004883]'
                          : isTest
                            ? 'bg-[#fff4ce] dark:bg-amber-950/50 text-[#d83b01] dark:text-amber-400 border-[#f2d57e] dark:border-amber-800'
                            : 'bg-[#f3ecf9] dark:bg-purple-950/50 text-[#8764b8] dark:text-purple-300 border-[#d8baff] dark:border-purple-800'
                      }`}
                    >
                      {isMaster ? (
                        <Server className="w-4 h-4" />
                      ) : isTest ? (
                        <FlaskConical className="w-4 h-4" />
                      ) : (
                        <Building2 className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs sm:text-sm text-[#1a1c1c] dark:text-[#f1f0ef]">
                          {nodo.nombre}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#605e5c] dark:text-[#a19f9d]">
                        <span className="font-semibold text-[#0078d4] dark:text-[#a3c9ff]">
                          {nodo.codigo}
                        </span>
                        <span>·</span>
                        <span>
                          {nodo.url_host}:{nodo.puerto}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Badge
                    variant={nodo.estado_online ? 'success' : 'danger'}
                    className="text-[10px] py-0.5 px-1.5"
                  >
                    {nodo.estado_online ? 'En Línea' : 'Sin Conexión'}
                  </Badge>
                </div>

                {/* Especificaciones de alivio de carga y lote */}
                <div className="grid grid-cols-3 gap-2 p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-center text-xs">
                  <div>
                    <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block font-medium">
                      Lote Agencia
                    </span>
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      Máx {nodo.max_lote_equipos} PCs
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block font-medium">
                      Sync Central
                    </span>
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      Cada {nodo.intervalo_sync_min} min
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block font-medium">
                      Límite RAM
                    </span>
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      {nodo.limite_ram_mb} MB
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#605e5c] dark:text-[#a19f9d] px-1">
                  <span className="flex items-center gap-1">
                    <Network className="w-3.5 h-3.5 text-[#0078d4]" />
                    {isMaster
                      ? 'Nodo Principal'
                      : isTest
                        ? 'Entorno de Pruebas'
                        : `${nodo.agencia?.nombre ?? 'Red LAN'}`}
                  </span>
                  <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {nodo._count?.agentes ?? 1} agente(s)
                  </span>
                </div>
              </div>

              {/* Botones de Descarga del Nodo Distribuidor */}
              <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-[#edebe9] dark:border-[#2f3130]">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownloadNodeInstaller(nodo)}
                    className="h-7 px-2 text-[11px] text-[#0078d4] hover:text-[#005faa] dark:text-[#a3c9ff] hover:bg-[#eff6fc] dark:hover:bg-[#002e5a]/40"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" />
                    <span>Descargar Instalador ({nodo.descargas_count})</span>
                  </Button>
                </div>

                {!isMaster && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingNodo(nodo)}
                    aria-label="Eliminar Nodo de Distribución"
                    className="h-7 w-7 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                )}
                {isMaster && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Predeterminado
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingNodo)}
        onClose={() => setDeletingNodo(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar Punto de Distribución"
        message={`¿Deseas eliminar el nodo "${deletingNodo?.nombre}"?`}
        confirmText="Eliminar Nodo"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

