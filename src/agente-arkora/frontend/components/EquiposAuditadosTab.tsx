// src/agente-arkora/frontend/components/EquiposAuditadosTab.tsx
// Tab 1: Equipos Recolectados por los Agentes y Puntos de Distribución
// Con personalización de columnas, redimensión interactiva y paginación persistente (Regla 15 de AGENTS.md)

'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Table,
  Button,
  Badge,
  Input,
  Select,
  ConfirmDialog,
  showToast,
} from '@/frontend/components/ui';
import {
  MonitorSmartphone,
  HardDrive,
  Cpu,
  Tag,
  Server,
  Search,
  User,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useDeleteTelemetria } from '../hooks/useAgenteArkora';
import type {
  EquipoTelemetriaEntity,
  PuntoDistribucionEntity,
  DiscoDetectado,
  SoftwareDetectado,
  AlertaCumplimiento,
  PcExtraMeta,
} from '../../types/agente-arkora.types';

export type { PcExtraMeta };

export interface EquiposAuditadosTabProps {
  telemetrias: EquipoTelemetriaEntity[];
  nodos?: PuntoDistribucionEntity[];
  onOpenAgentPanel: (tel: EquipoTelemetriaEntity) => void;
}

export function extractPcMetaAndAlerts(raw: string | null): {
  meta: PcExtraMeta;
  alertas: AlertaCumplimiento[];
} {
  if (!raw) return { meta: {}, alertas: [] };
  try {
    const parsed = JSON.parse(raw) as Array<{
      tipo: string;
      severidad: 'alta' | 'media' | 'baja';
      mensaje: string;
    }>;
    let meta: PcExtraMeta = {};
    const alertas: AlertaCumplimiento[] = [];
    for (const item of parsed) {
      if (item.tipo === 'meta_pc') {
        try {
          meta = JSON.parse(item.mensaje) as PcExtraMeta;
        } catch {
          meta = {};
        }
      } else {
        alertas.push({
          tipo: item.tipo as AlertaCumplimiento['tipo'],
          severidad: item.severidad,
          mensaje: item.mensaje,
        });
      }
    }
    return { meta, alertas };
  } catch {
    return { meta: {}, alertas: [] };
  }
}

export function parseDiscos(raw: string | null): DiscoDetectado[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as DiscoDetectado[];
  } catch {
    return [];
  }
}

export function parseSoftware(raw: string | null): SoftwareDetectado[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as SoftwareDetectado[];
  } catch {
    return [];
  }
}

export function EquiposAuditadosTab({
  telemetrias,
  nodos = [],
  onOpenAgentPanel,
}: EquiposAuditadosTabProps) {
  const [search, setSearch] = useState('');
  const [selectedNodoId, setSelectedNodoId] = useState<string>('');
  const [deletingTel, setDeletingTel] = useState<EquipoTelemetriaEntity | null>(null);
  const deleteTelemetriaMutation = useDeleteTelemetria();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_agente_arkora_telemetrias');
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
  }, [search, selectedNodoId]);

  const handleConfirmUninstall = async () => {
    if (!deletingTel) return;
    const res = await deleteTelemetriaMutation.mutateAsync(deletingTel.id);
    if (res?.success) {
      showToast.success(`Agente desinstalado de ${deletingTel.hostname}`);
    } else {
      showToast.error(res?.error?.message || 'Error al desinstalar el agente');
    }
    setDeletingTel(null);
  };

  const filteredTelemetrias = useMemo(() => {
    return telemetrias.filter((tel) => {
      const matchesSearch =
        !search ||
        tel.hostname.toLowerCase().includes(search.toLowerCase()) ||
        (tel.ip_local ?? '').includes(search) ||
        tel.numero_serie_detectado.toLowerCase().includes(search.toLowerCase()) ||
        tel.asset_tag_detectado.toLowerCase().includes(search.toLowerCase());

      const matchesNodo =
        !selectedNodoId || String(tel.punto_distribucion_id) === selectedNodoId;

      return matchesSearch && matchesNodo;
    });
  }, [telemetrias, search, selectedNodoId]);

  const totalPages = Math.ceil(filteredTelemetrias.length / pageSize) || 1;
  const paginatedTelemetrias = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredTelemetrias.slice(start, start + pageSize);
  }, [filteredTelemetrias, page, pageSize]);

  const nodoOptions = useMemo(() => {
    return [
      { value: '', label: 'Todos los Puntos de Distribución' },
      ...nodos.map((n) => ({
        value: String(n.id),
        label: n.nombre,
      })),
    ];
  }, [nodos]);

  const columns = [
    {
      id: 'equipo_activo',
      header: 'Equipo / Código Activo',
      defaultWidth: 185,
      minWidth: 135,
      cell: (tel: EquipoTelemetriaEntity) => (
        <div className="flex items-center gap-2 text-xs">
          <div className="w-6 h-6 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Tag className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 dark:text-slate-100 block break-words leading-tight">
              {tel.hostname}
            </span>
            <div className="font-mono text-[10px] text-slate-400 break-words leading-tight">
              S/N: {tel.numero_serie_detectado} · {tel.asset_tag_detectado}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'usuario_red',
      header: 'Usuario / Red LAN',
      defaultWidth: 195,
      minWidth: 140,
      cell: (tel: EquipoTelemetriaEntity) => {
        const { meta } = extractPcMetaAndAlerts(tel.alertas_json);
        return (
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1.5 break-words leading-snug">
              <User className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
              <span className="break-words">
                {meta.usuario_actual || tel.equipo?.funcionario?.nombre || 'Sesión activa'}
              </span>
            </div>
            <div className="font-mono text-slate-400 text-[11px] pl-5 break-words leading-tight">
              {tel.ip_local} · {tel.mac_address}
            </div>
          </div>
        );
      },
    },
    {
      id: 'hardware_os',
      header: 'Hardware y Sistema',
      defaultWidth: 230,
      minWidth: 160,
      cell: (tel: EquipoTelemetriaEntity) => {
        const { meta } = extractPcMetaAndAlerts(tel.alertas_json);
        const fabModelo = [meta.fabricante, meta.modelo_equipo]
          .filter((v) => v && v !== 'Genérico' && v !== 'Estación de Trabajo')
          .join(' ')
          .trim();
        return (
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1.5 break-words leading-snug">
              <Cpu className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span className="break-words">{tel.cpu_modelo}</span>
            </div>
            <div className="text-slate-400 text-[11px] pl-5 break-words leading-tight">
              {tel.ram_total_gb} GB RAM · {tel.sistema_operativo}
              {fabModelo ? ` · ${fabModelo}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      id: 'discos',
      header: 'Almacenamiento',
      defaultWidth: 155,
      minWidth: 115,
      cell: (tel: EquipoTelemetriaEntity) => {
        const discos = parseDiscos(tel.discos_json);
        return (
          <div className="space-y-1 text-xs">
            {discos.map((d, idx) => {
              const barColor =
                d.porcentaje_uso >= 90
                  ? 'bg-rose-500'
                  : d.porcentaje_uso >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

              return (
                <div key={idx} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                      <HardDrive className="w-3 h-3 text-slate-400" />
                      {d.unidad} ({d.tipo_disco})
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {d.libre_gb} / {d.capacidad_gb} GB
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, d.porcentaje_uso)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      id: 'estado_nodo',
      header: 'Estado / Distribuidor',
      defaultWidth: 155,
      minWidth: 115,
      cell: (tel: EquipoTelemetriaEntity) => {
        const software = parseSoftware(tel.software_json);
        const isOnline = tel.fecha_escaneo
          ? Date.now() - new Date(tel.fecha_escaneo).getTime() < 15 * 60 * 1000
          : false;
        return (
          <div className="space-y-0.5 text-xs">
            <div className="flex items-center gap-1.5">
              <Badge
                variant={isOnline ? 'success' : 'neutral'}
                className="text-[10px] py-0.5 px-1.5"
              >
                {isOnline ? 'En Línea' : 'Desconectado'}
              </Badge>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {software.length} prog.
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1 break-words leading-tight">
              <Server className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{tel.punto_distribucion?.nombre ?? 'Servidor Principal'}</span>
            </div>
          </div>
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      defaultWidth: 120,
      minWidth: 95,
      cell: (tel: EquipoTelemetriaEntity) => {
        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenAgentPanel(tel)}
              title="Abrir panel técnico y control remoto"
              className="h-7 px-2 text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            >
              <MonitorSmartphone className="w-3.5 h-3.5 mr-1" />
              <span>Ver Equipo</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeletingTel(tel)}
              className="p-1 h-7 w-7"
              title="Desinstalar Agente del Equipo"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-2">
      {/* Barra de Filtros Compacta */}
      <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] p-2 sm:p-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
          <div className="flex-1 sm:max-w-xs">
            <Input
              size="sm"
              placeholder="Buscar equipo o IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
            />
          </div>
          {nodos.length > 0 && (
            <div className="w-full sm:w-64">
              <Select
                size="sm"
                options={nodoOptions}
                value={selectedNodoId}
                onChange={(e) => setSelectedNodoId(e.target.value)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Tabla con ColGroup y Redimensión Interactiva */}
      <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
        <Table
          tableId="agente_arkora_telemetrias"
          enableColumnResizing={true}
          columns={columns}
          data={paginatedTelemetrias}
          emptyMessage="Sin equipos recolectados todavía"
        />

        {/* Barra de Paginación */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-3 py-2 border-t border-[#edebe9] dark:border-[#2f3130] text-xs gap-2 bg-[#faf9f8] dark:bg-[#252726]">
          <div className="flex items-center gap-3 text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
            <span>
              {filteredTelemetrias.length > 0 ? (
                <>
                  Mostrando{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {(page - 1) * pageSize + 1}
                  </strong>{' '}
                  a{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {Math.min(page * pageSize, filteredTelemetrias.length)}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {filteredTelemetrias.length}
                  </strong>{' '}
                  equipos
                </>
              ) : (
                '0 equipos registrados'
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
                    localStorage.setItem('arkora_page_size_agente_arkora_telemetrias', String(newSize));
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
        isOpen={Boolean(deletingTel)}
        onClose={() => setDeletingTel(null)}
        onConfirm={handleConfirmUninstall}
        title="Desinstalar Agente del Equipo"
        message={`¿Deseas desinstalar el Agente Arkora del equipo "${deletingTel?.hostname}" y retirarlo del panel?`}
        confirmText="Desinstalar Agente"
        variant="danger"
        isLoading={deleteTelemetriaMutation.isPending}
      />
    </div>
  );
}
