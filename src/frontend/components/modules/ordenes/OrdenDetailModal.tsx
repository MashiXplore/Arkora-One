// src/frontend/components/modules/ordenes/OrdenDetailModal.tsx
// Modal único de detalle completo para cualquier operación (Servicio Técnico, Asignación o Bitácora)
// Skill: react-modernization, enterprise-ui-design

'use client';

import { Modal, Badge, Button, showToast } from '@/frontend/components/ui';
import {
  Laptop,
  User,
  Wrench,
  FileCheck2,
  FilePlus,
  MapPin,
  Printer,
  CheckCircle2,
  ArrowRight,
  ArrowRightLeft,
  History,
  BookOpen,
  Cpu,
  Edit2,
  RotateCcw,
} from 'lucide-react';
import { useUpdateOrden } from '@/frontend/hooks/useOrdenes';
import { useUpdateBitacora } from '@/frontend/hooks/useBitacora';
import { useMyPermissions } from '@/frontend/hooks/useAuth';
import type {
  OrdenWithRelations,
  UnifiedOperacionItem,
} from '@/types/orden.types';
import type { EquipoWithRelations } from '@/types/equipo.types';

export interface OrdenDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: UnifiedOperacionItem | null;
  onEdit: (item: UnifiedOperacionItem) => void;
  onCreateInforme: (orden: OrdenWithRelations) => void;
  onViewInforme: (informeId: number) => void;
  onPrintOrden: (orden: OrdenWithRelations) => void;
  onPrintActa: (equipo: EquipoWithRelations) => void;
  onViewCustodiaHistory: (equipo: EquipoWithRelations) => void;
}

function parseOrdenSpecs(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    if (typeof raw === 'string') {
      return JSON.parse(raw) as Record<string, unknown>;
    }
    return raw as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function OrdenDetailModal({
  isOpen,
  onClose,
  item,
  onEdit,
  onCreateInforme,
  onViewInforme,
  onPrintOrden,
  onPrintActa,
  onViewCustodiaHistory,
}: OrdenDetailModalProps) {
  const { canCreate, canUpdate } = useMyPermissions();
  const canEditOrder = canUpdate('work-orders');
  const canEmitInforme = canCreate('informes') || canCreate('work-orders');
  const updateOrdenMutation = useUpdateOrden();
  const updateBitacoraMutation = useUpdateBitacora();

  if (!isOpen || !item) return null;

  const orden = item.ordenOriginal ?? null;
  const equipoOrig = item.equipoOriginal ?? null;
  const bitacora = item.bitacoraOriginal ?? null;
  const parsedSpecs = orden ? parseOrdenSpecs(orden.especificaciones) : null;

  const formatDate = (dateVal: string | Date | null | undefined) => {
    if (!dateVal) return 'No especificada';
    return new Date(dateVal).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'creado':
      case 'activo':
      case 'devuelto':
        return <Badge variant="info">{estado.replace('_', ' ')}</Badge>;
      case 'en_proceso':
      case 'en_laboratorio':
        return <Badge variant="warning">{estado.replace('_', ' ')}</Badge>;
      case 'finalizado':
      case 'entregado':
      case 'asignado':
        return <Badge variant="success">{estado.replace('_', ' ')}</Badge>;
      case 'cancelado':
      case 'prestado':
        return <Badge variant="danger">{estado.replace('_', ' ')}</Badge>;
      default:
        return <Badge variant="neutral">{estado}</Badge>;
    }
  };

  const categoriaLabel =
    item.categoria === 'servicio'
      ? 'Servicio Técnico'
      : item.categoria === 'asignacion'
        ? 'Asignación y Custodia'
        : 'Bitácora Interna';

  const isOrdenClosed =
    orden &&
    (orden.estado === 'finalizado' || orden.estado === 'entregado' || orden.estado === 'cancelado');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${categoriaLabel}: ${item.codigo}`}
      size="lg"
    >
      <div className="space-y-3 text-xs">
        {/* Cabecera de estado y flujo */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#faf9f8] dark:bg-[#252726] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#605e5c] dark:text-[#a19f9d]">Estado:</span>
            {getEstadoBadge(item.estado)}
            {item.prioridad && (
              <>
                <span className="font-semibold text-[#605e5c] dark:text-[#a19f9d] ml-1">
                  Prioridad:
                </span>
                <Badge
                  variant={
                    item.prioridad === 'urgente'
                      ? 'danger'
                      : item.prioridad === 'alta'
                        ? 'warning'
                        : item.prioridad === 'media'
                          ? 'info'
                          : 'neutral'
                  }
                >
                  {item.prioridad}
                </Badge>
              </>
            )}
          </div>
          <div className="text-[#404752] dark:text-[#c0c7d4] font-medium">
            <span className="text-[#605e5c] dark:text-[#a19f9d]">Flujo:</span> {item.subtipoLabel} ·{' '}
            {formatDate(item.fecha)}
          </div>
        </div>

        {/* Equipo y Persona */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
              <Laptop className="w-4 h-4 text-[#0078d4]" />
              <span>{item.equipoDestino ? 'Equipo Origen y Destino' : 'Equipo Informático'}</span>
            </div>
            <div className="space-y-1 text-[#404752] dark:text-[#c0c7d4]">
              <div className="font-mono font-bold text-sm text-[#0078d4] dark:text-[#a3c9ff]">
                {item.equipo.numero_etiqueta}
              </div>
              <div>
                {item.equipo.tipo_equipo.nombre} · {item.equipo.marca.nombre}{' '}
                {item.equipo.modelo.nombre}
              </div>
              {item.equipo.numero_serie && (
                <div className="font-mono text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                  S/N: {item.equipo.numero_serie}
                </div>
              )}

              {item.equipoDestino && (
                <div className="pt-2 mt-2 border-t border-[#edebe9] dark:border-[#2f3130] space-y-0.5">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#107c10] dark:text-emerald-400">
                    <ArrowRight className="w-3 h-3" />
                    <span>Destino: {item.equipoDestino.numero_etiqueta}</span>
                  </div>
                  <div className="text-[11px]">
                    {item.equipoDestino.marca.nombre} {item.equipoDestino.modelo.nombre}
                  </div>
                </div>
              )}

              {item.componente && (
                <div className="pt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#d83b01] dark:text-amber-300">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Pieza: {item.componente}</span>
                </div>
              )}
            </div>
          </div>

          <div className="p-3 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
              <User className="w-4 h-4 text-[#0078d4]" />
              <span>
                {item.categoria === 'asignacion' ? 'Custodio / Receptor' : 'Responsables'}
              </span>
            </div>
            <div className="space-y-1.5 text-[#404752] dark:text-[#c0c7d4]">
              {item.funcionario ? (
                <>
                  <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {item.funcionario.nombre}
                  </div>
                  {(item.funcionario.cargo || item.funcionario.departamento_area) && (
                    <div>
                      {[item.funcionario.cargo, item.funcionario.departamento_area]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                  {item.funcionario.agencia && (
                    <div className="flex items-center gap-1 text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                      <MapPin className="w-3 h-3" />
                      <span>{item.funcionario.agencia}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-[#605e5c] dark:text-[#a19f9d]">Movimiento interno TI</div>
              )}

              {item.tecnico && (
                <div className="pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] text-[11px]">
                  <span className="text-[#605e5c] dark:text-[#a19f9d]">Técnico: </span>
                  <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">{item.tecnico.name}</strong>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Detalle / Diagnóstico / Observaciones */}
        <div className="p-3 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
          <div className="flex items-center gap-2 font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
            {item.categoria === 'servicio' ? (
              <Wrench className="w-4 h-4 text-[#d83b01]" />
            ) : item.categoria === 'asignacion' ? (
              <ArrowRightLeft className="w-4 h-4 text-[#107c10]" />
            ) : (
              <BookOpen className="w-4 h-4 text-[#8764b8]" />
            )}
            <span>
              {item.categoria === 'servicio'
                ? 'Diagnóstico y Atención'
                : item.categoria === 'asignacion'
                  ? 'Motivo y Observaciones de Custodia'
                  : item.titulo}
            </span>
          </div>

          <div className="p-2.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] text-[#1a1c1c] dark:text-[#f1f0ef] leading-relaxed">
            {item.detalle || 'Sin descripción adicional.'}
          </div>

          {item.observaciones && (
            <div className="text-[11px] text-[#404752] dark:text-[#c0c7d4]">
              <span className="font-semibold text-[#605e5c] dark:text-[#a19f9d]">
                Observaciones:{' '}
              </span>
              {item.observaciones}
            </div>
          )}

          {Boolean(parsedSpecs?.solucion_aplicada) && (
            <div className="p-2.5 rounded-[4px] bg-[#dff6dd]/60 dark:bg-emerald-950/30 border border-[#a8e0a4] dark:border-emerald-800 text-[#1a1c1c] dark:text-[#f1f0ef]">
              <span className="block text-[10.5px] font-bold text-[#107c10] dark:text-emerald-400 mb-0.5">
                Solución Aplicada
              </span>
              {String(parsedSpecs?.solucion_aplicada)}
            </div>
          )}
        </div>

        {/* Sección Informe Técnico (solo Órdenes de Servicio) */}
        {orden && (
          <div className="p-3 bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <FileCheck2 className="w-4 h-4 text-[#107c10]" />
              <span>Informe Técnico Asociado</span>
            </div>
            {orden.informe ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onViewInforme(orden.informe!.id);
                }}
              >
                Ver Informe Técnico
              </Button>
            ) : isOrdenClosed ? (
              <span className="text-[11px] text-[#605e5c]">Orden cerrada</span>
            ) : canEmitInforme ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FilePlus className="w-3.5 h-3.5" />}
                onClick={() => {
                  onClose();
                  onCreateInforme(orden);
                }}
              >
                Convertir en Informe
              </Button>
            ) : null}
          </div>
        )}

        {/* Barra inferior de acciones contextuales */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#edebe9] dark:border-[#2f3130]">
          <div className="flex flex-wrap items-center gap-2">
            {orden && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Printer className="w-3.5 h-3.5" />}
                onClick={() => onPrintOrden(orden)}
              >
                Imprimir Ficha
              </Button>
            )}

            {equipoOrig && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Printer className="w-3.5 h-3.5" />}
                  onClick={() => onPrintActa(equipoOrig)}
                >
                  Imprimir Acta
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<History className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onViewCustodiaHistory(equipoOrig);
                  }}
                >
                  Historial Custodia
                </Button>
              </>
            )}

            {orden && !isOrdenClosed && canEditOrder && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-[#107c10]" />}
                isLoading={updateOrdenMutation.isPending}
                onClick={async () => {
                  const res = await updateOrdenMutation.mutateAsync({
                    id: orden.id,
                    data: { estado: 'finalizado' },
                  });
                  if (res.success) {
                    showToast.success(`Orden ${orden.numero_orden} cerrada`);
                    onClose();
                  } else {
                    showToast.error(res.error?.message ?? 'Error al cerrar');
                  }
                }}
              >
                Cerrar Orden
              </Button>
            )}

            {bitacora &&
              canEditOrder &&
              (bitacora.estado === 'prestado' ||
                bitacora.estado === 'en_laboratorio' ||
                bitacora.estado === 'activo') && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={
                    bitacora.estado === 'prestado' ? (
                      <RotateCcw className="w-3.5 h-3.5 text-[#107c10]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#107c10]" />
                    )
                  }
                  isLoading={updateBitacoraMutation.isPending}
                  onClick={async () => {
                    const isPrestamo = bitacora.estado === 'prestado';
                    const res = await updateBitacoraMutation.mutateAsync({
                      id: bitacora.id,
                      data: isPrestamo ? { marcar_devuelto: true } : { marcar_finalizado: true },
                    });
                    if (res.success) {
                      showToast.success(isPrestamo ? 'Préstamo devuelto' : 'Movimiento finalizado');
                      onClose();
                    } else {
                      showToast.error(res.error?.message ?? 'Error al actualizar');
                    }
                  }}
                >
                  {bitacora.estado === 'prestado' ? 'Marcar Devuelto' : 'Finalizar'}
                </Button>
              )}
          </div>

          {canEditOrder && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onEdit(item);
              }}
            >
              {item.categoria === 'asignacion' ? 'Mover Custodia' : 'Editar'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
