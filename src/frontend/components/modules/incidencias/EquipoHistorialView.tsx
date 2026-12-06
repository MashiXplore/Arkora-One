// src/frontend/components/modules/incidencias/EquipoHistorialView.tsx
// Visor de Histórico Integral 360° de Equipos TI (Asignaciones, Órdenes, Informes, Incidencias, Bitácora)

'use client';

import { useState, useMemo } from 'react';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { useEquipoHistorial } from '@/frontend/hooks/useIncidencias';
import { Select, Badge, Button } from '@/frontend/components/ui';
import { EquipoHistorialPrintModal } from './EquipoHistorialPrintModal';
import {
  History,
  Laptop,
  ClipboardList,
  Wrench,
  FileText,
  AlertTriangle,
  BookOpen,
  Cpu,
  Printer,
  User,
  Building2,
  ArrowLeftRight,
  Loader2,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { FuenteHistorialEquipo } from '@/types/incidencia.types';

export interface EquipoHistorialViewProps {
  selectedEquipoId: number | null;
  onSelectEquipo: (equipoId: number | null) => void;
}

const fuenteStyleMap: Record<
  FuenteHistorialEquipo,
  {
    label: string;
    dot: string;
    badgeVariant: 'info' | 'warning' | 'success' | 'danger' | 'neutral';
    icon: typeof ClipboardList;
  }
> = {
  asignacion: {
    label: 'Asignación',
    dot: 'bg-emerald-500',
    badgeVariant: 'success',
    icon: ClipboardList,
  },
  orden: {
    label: 'Orden de Servicio',
    dot: 'bg-blue-500',
    badgeVariant: 'info',
    icon: Wrench,
  },
  informe: {
    label: 'Informe Técnico',
    dot: 'bg-violet-500',
    badgeVariant: 'info',
    icon: FileText,
  },
  incidencia: {
    label: 'Incidencia',
    dot: 'bg-rose-500',
    badgeVariant: 'danger',
    icon: AlertTriangle,
  },
  bitacora: {
    label: 'Bitácora',
    dot: 'bg-amber-500',
    badgeVariant: 'warning',
    icon: BookOpen,
  },
  telemetria: {
    label: 'Telemetría',
    dot: 'bg-cyan-500',
    badgeVariant: 'neutral',
    icon: Cpu,
  },
};

export function EquipoHistorialView({
  selectedEquipoId,
  onSelectEquipo,
}: EquipoHistorialViewProps) {
  const [fuenteFilter, setFuenteFilter] = useState<'todo' | FuenteHistorialEquipo>('todo');
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const { data: equiposData } = useEquipos({ pageSize: 250 });
  const equipos = useMemo(
    () =>
      equiposData && 'data' in equiposData && Array.isArray(equiposData.data)
        ? (equiposData.data as EquipoWithRelations[])
        : [],
    [equiposData]
  );

  // Si aún no hay equipo elegido y hay equipos cargados, no autoseleccionar para mantener limpio hasta que el usuario elija o venga de una fila
  const { data: historialRes, isLoading } = useEquipoHistorial(selectedEquipoId);
  const historial = historialRes && 'data' in historialRes ? historialRes.data : null;

  const equipoOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar equipo por código...' },
      ...equipos.map((eq) => ({ value: eq.id, label: eq.numero_etiqueta })),
    ],
    [equipos]
  );

  const eventosFiltrados = useMemo(() => {
    if (!historial) return [];
    if (fuenteFilter === 'todo') return historial.eventos;
    return historial.eventos.filter((e) => e.fuente === fuenteFilter);
  }, [historial, fuenteFilter]);

  return (
    <div className="space-y-3">
      {/* Barra superior de selección de equipo y filtros por origen */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="w-64">
          <Select
            id="historial-equipo-select"
            size="sm"
            searchable
            leftIcon={<Laptop className="w-3.5 h-3.5 text-blue-500" />}
            options={equipoOptions}
            value={selectedEquipoId ?? ''}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : null;
              onSelectEquipo(val);
              setFuenteFilter('todo');
            }}
          />
        </div>

        {historial && (
          <div className="flex flex-wrap items-center gap-1.5 flex-1 justify-end">
            {(
              [
                { key: 'todo', label: `Todo (${historial.contadores.total})` },
                { key: 'asignacion', label: `Asignaciones (${historial.contadores.asignaciones})` },
                { key: 'orden', label: `Órdenes (${historial.contadores.ordenes})` },
                { key: 'informe', label: `Informes (${historial.contadores.informes})` },
                { key: 'incidencia', label: `Incidencias (${historial.contadores.incidencias})` },
                { key: 'bitacora', label: `Bitácora (${historial.contadores.bitacora})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFuenteFilter(pill.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  fuenteFilter === pill.key
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {pill.label}
              </button>
            ))}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPrintOpen(true)}
              leftIcon={<Printer className="w-3.5 h-3.5 text-blue-600" />}
            >
              Hoja de Vida PDF
            </Button>
          </div>
        )}
      </div>

      {/* Estado vacío / Carga / Vista 360° */}
      {!selectedEquipoId ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 flex flex-col items-center justify-center text-center text-slate-500">
          <History className="w-10 h-10 text-blue-500/60 mb-2" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Histórico Integral 360° de Equipos TI
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
            Selecciona un código de activo arriba para consultar toda su trazabilidad: asignaciones, órdenes de servicio, informes técnicos, incidencias y movimientos en bitácora.
          </p>
        </div>
      ) : isLoading ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          Reconstruyendo historial del activo...
        </div>
      ) : historial ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Tarjeta Lateral Ficha del Activo */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                {historial.equipo.imagen ? (
                  <img
                    src={historial.equipo.imagen}
                    alt={historial.equipo.numero_etiqueta}
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <Laptop className="w-7 h-7 text-blue-500" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <span className="font-mono text-base font-black text-blue-600 dark:text-blue-400 block">
                  {historial.equipo.numero_etiqueta}
                </span>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {historial.equipo.tipo_equipo.nombre} · {historial.equipo.marca.nombre}
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  S/N: {historial.equipo.numero_serie || 'Sin serie'}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                Modelo
              </span>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                {historial.equipo.modelo.nombre}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="font-semibold">
                  {historial.equipo.funcionario?.nombre || 'En Almacén TI'}
                </span>
              </div>
              {historial.equipo.funcionario?.agencia && (
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{historial.equipo.funcionario.agencia.nombre}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
              <div className="p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/50">
                <div className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                  {historial.contadores.asignaciones}
                </div>
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400">Asign.</div>
              </div>
              <div className="p-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/50">
                <div className="text-sm font-black text-blue-700 dark:text-blue-300">
                  {historial.contadores.ordenes + historial.contadores.informes}
                </div>
                <div className="text-[10px] text-blue-600 dark:text-blue-400">Ord/Inf</div>
              </div>
              <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/50">
                <div className="text-sm font-black text-amber-700 dark:text-amber-300">
                  {historial.contadores.incidencias + historial.contadores.bitacora}
                </div>
                <div className="text-[10px] text-amber-600 dark:text-amber-400">Inc/Bit</div>
              </div>
            </div>
          </div>

          {/* Línea de Tiempo Cronológica */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            {eventosFiltrados.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No existen eventos registrados en esta categoría para el equipo seleccionado.
              </div>
            ) : (
              <div className="relative pl-6 space-y-3 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {eventosFiltrados.map((ev) => {
                  const meta = fuenteStyleMap[ev.fuente];
                  const IconComp = meta.icon;
                  return (
                    <div key={ev.id} className="relative">
                      <span
                        className={`absolute -left-6 top-2 w-5 h-5 rounded-full ${meta.dot} text-white flex items-center justify-center ring-4 ring-white dark:ring-slate-900`}
                      >
                        <IconComp className="w-2.5 h-2.5" />
                      </span>

                      <div className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                            {ev.codigo_referencia && (
                              <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                {ev.codigo_referencia}
                              </span>
                            )}
                            {ev.estado && (
                              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                                {ev.estado.replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(ev.fecha).toLocaleString('es-BO', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {ev.titulo}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {ev.descripcion}
                        </p>

                        {(ev.componente || ev.equipo_relacionado || ev.funcionario || ev.responsable) && (
                          <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-500 dark:text-slate-400">
                            {ev.componente && (
                              <span className="font-semibold text-amber-700 dark:text-amber-300">
                                Pieza: {ev.componente}
                              </span>
                            )}
                            {ev.equipo_relacionado && (
                              <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                                <ArrowLeftRight className="w-3 h-3" />
                                {ev.equipo_relacionado}
                              </span>
                            )}
                            {ev.funcionario && <span>Custodio/Func: {ev.funcionario}</span>}
                            {ev.responsable && <span>Resp: {ev.responsable}</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      <EquipoHistorialPrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        historial={historial}
      />
    </div>
  );
}
