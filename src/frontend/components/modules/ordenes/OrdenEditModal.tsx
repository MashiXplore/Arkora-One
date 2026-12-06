// src/frontend/components/modules/ordenes/OrdenEditModal.tsx
// Modal único dinámico de edición en 3 columnas sin scroll para cualquier operación unificada
// (Servicio Técnico, Asignación / Custodia, o Bitácora Interna)
// Skill: react-modernization, compact-operational-modals, enterprise-ui-design

'use client';

import { useState, useMemo, type FormEvent } from 'react';
import { useUpdateOrden } from '@/frontend/hooks/useOrdenes';
import { useUpdateEquipo } from '@/frontend/hooks/useEquipos';
import { useUpdateBitacora } from '@/frontend/hooks/useBitacora';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import { OrdenPrintModal } from './OrdenPrintModal';
import { AsignacionPrintModal } from '@/frontend/components/modules/asignaciones/AsignacionPrintModal';
import type { AsignacionMovimiento } from '@/frontend/components/modules/asignaciones/AsignacionHistoryModal';
import {
  User,
  Monitor,
  Wrench,
  Plus,
  Cpu,
  Check,
  Settings,
  Clock,
  AlertTriangle,
  X,
  Eye,
  Save,
  UserCheck,
  ClipboardCheck,
  CircleDot,
  ArrowRightLeft,
  BookOpen,
  Warehouse,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import type {
  EstadoOrden,
  OrdenWithRelations,
  Prioridad,
  TipoServicio,
  UnifiedOperacionItem,
} from '@/types/orden.types';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { User as UserType } from '@/types/user.types';
import type { EstadoBitacora } from '@/types/bitacora.types';

const BASE_TIPO_SERVICIO_OPTIONS: { value: TipoServicio; label: string }[] = [
  { value: 'reparacion', label: 'Reparación' },
  { value: 'instalacion', label: 'Instalación' },
  { value: 'diagnostico', label: 'Diagnóstico' },
  { value: 'mantenimiento_preventivo', label: 'Mant. Preventivo' },
  { value: 'mantenimiento_correctivo', label: 'Mant. Correctivo' },
];

const ESTADO_ORDEN_OPTIONS: { value: EstadoOrden; label: string }[] = [
  { value: 'creado', label: 'Creado' },
  { value: 'en_proceso', label: 'En Proceso' },
  { value: 'finalizado', label: 'Finalizado' },
  { value: 'entregado', label: 'Entregado' },
  { value: 'cancelado', label: 'Cancelado' },
];

const BASE_MOTIVOS_ASIGNACION: string[] = [
  'Reasignación por cambio de agencia',
  'Asignación operativa institucional',
  'Dotación de nuevo funcionario',
  'Sustitución temporal por soporte',
  'Devolución por cese de funciones',
];

const AREAS_RETORNO_OPTIONS = [
  { value: 'soporte_ti', label: 'Soporte Técnico / TI' },
  { value: 'activos_fijos', label: 'Activos Fijos / Almacén Central' },
  { value: 'bodega_mantenimiento', label: 'Bodega de Mantenimiento' },
];

const PRIORIDAD_LEVELS: {
  value: Prioridad;
  label: string;
  step: number;
  barColor: string;
  activeText: string;
  activeBg: string;
}[] = [
  {
    value: 'baja',
    label: 'Baja',
    step: 1,
    barColor: 'bg-[#107c10]',
    activeText: 'text-[#107c10] dark:text-emerald-300',
    activeBg: 'bg-[#dff6dd] dark:bg-emerald-950/60 border-[#a8e0a4] dark:border-emerald-700',
  },
  {
    value: 'media',
    label: 'Media',
    step: 2,
    barColor: 'bg-[#0078d4]',
    activeText: 'text-[#0078d4] dark:text-[#a3c9ff]',
    activeBg: 'bg-[#eff6fc] dark:bg-[#002e5a]/60 border-[#c7e0f4] dark:border-[#004883]',
  },
  {
    value: 'alta',
    label: 'Alta',
    step: 3,
    barColor: 'bg-[#d83b01]',
    activeText: 'text-[#d83b01] dark:text-amber-300',
    activeBg: 'bg-[#fff4ce] dark:bg-amber-950/60 border-[#f5d08a] dark:border-amber-700',
  },
  {
    value: 'urgente',
    label: 'Urgente',
    step: 4,
    barColor: 'bg-[#ba1a1a]',
    activeText: 'text-[#ba1a1a] dark:text-rose-300',
    activeBg: 'bg-[#fde7e9] dark:bg-rose-950/60 border-[#f1aeb5] dark:border-rose-700',
  },
];

function parseSpecs(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  try {
    if (typeof raw === 'string') {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    }
    return typeof raw === 'object' ? ({ ...(raw as Record<string, unknown>) }) : {};
  } catch {
    return {};
  }
}

export interface OrdenEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: UnifiedOperacionItem | null;
}

export function OrdenEditModal({ isOpen, onClose, item }: OrdenEditModalProps) {
  if (!isOpen || !item) return null;
  return <OrdenEditModalInner key={item.uid} item={item} onClose={onClose} />;
}

function OrdenEditModalInner({
  item,
  onClose,
}: {
  item: UnifiedOperacionItem;
  onClose: () => void;
}) {
  const updateOrdenMutation = useUpdateOrden();
  const updateEquipoMutation = useUpdateEquipo();
  const updateBitacoraMutation = useUpdateBitacora();

  const { data: usersData } = useUsers({ pageSize: 100 });
  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });

  const users = useMemo(
    () =>
      usersData && 'data' in usersData && Array.isArray(usersData.data)
        ? (usersData.data as UserType[])
        : [],
    [usersData]
  );

  const funcionarios = useMemo(
    () =>
      funcionariosData && 'data' in funcionariosData && Array.isArray(funcionariosData.data)
        ? (funcionariosData.data as FuncionarioWithRelations[])
        : [],
    [funcionariosData]
  );

  const orden = item.ordenOriginal ?? null;
  const equipo = item.equipoOriginal ?? null;
  const bitacora = item.bitacoraOriginal ?? null;

  const ordenSpecs = useMemo(() => parseSpecs(orden?.especificaciones), [orden?.especificaciones]);

  // ── Estado inicial: Servicio Técnico ────────────────────────────────────────
  const [estadoOrden, setEstadoOrden] = useState<EstadoOrden>(orden?.estado ?? 'creado');
  const [tipoServicio, setTipoServicio] = useState<TipoServicio>(
    orden?.tipo_servicio ?? 'reparacion'
  );
  const [prioridad, setPrioridad] = useState<Prioridad>(orden?.prioridad ?? 'baja');
  const [tecnicoOrdenId, setTecnicoOrdenId] = useState<string>(
    orden?.id_tecnico ? String(orden.id_tecnico) : ''
  );
  const [fechaEstOrden, setFechaEstOrden] = useState<string>(
    orden?.fecha_estimada_entrega
      ? new Date(orden.fecha_estimada_entrega).toISOString().split('T')[0]
      : ''
  );
  const [diagnosticoOrden, setDiagnosticoOrden] = useState<string>(
    orden?.diagnostico_inicial ?? ''
  );
  const [solucionOrden, setSolucionOrden] = useState<string>(
    typeof ordenSpecs.solucion_aplicada === 'string' ? ordenSpecs.solucion_aplicada : ''
  );

  // ── Estado inicial: Asignación / Custodia ───────────────────────────────────
  const [tipoAccionAsig, setTipoAccionAsig] = useState<'asignar' | 'devolver'>('asignar');
  const [nuevoCustodioId, setNuevoCustodioId] = useState<string>(
    equipo?.funcionario_id ? String(equipo.funcionario_id) : ''
  );
  const [receptorId, setReceptorId] = useState<string>('');
  const [areaRetorno, setAreaRetorno] = useState<string>('soporte_ti');
  const [motivoAsig, setMotivoAsig] = useState<string>(BASE_MOTIVOS_ASIGNACION[0]);
  const [fechaAsig, setFechaAsig] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [generarActaPdf, setGenerarActaPdf] = useState<boolean>(false);

  // ── Estado inicial: Bitácora Interna ────────────────────────────────────────
  const [estadoBit, setEstadoBit] = useState<EstadoBitacora>(bitacora?.estado ?? 'activo');
  const [tecnicoBitId, setTecnicoBitId] = useState<string>(
    bitacora?.tecnico_id ? String(bitacora.tecnico_id) : ''
  );
  const [funcBitId, setFuncBitId] = useState<string>(
    bitacora?.funcionario_id ? String(bitacora.funcionario_id) : ''
  );
  const [componenteBit, setComponenteBit] = useState<string>(bitacora?.componente ?? '');
  const [tituloBit, setTituloBit] = useState<string>(bitacora?.titulo ?? '');
  const [descripcionBit, setDescripcionBit] = useState<string>(bitacora?.descripcion ?? '');

  // ── Observaciones compartidas ───────────────────────────────────────────────
  const [observaciones, setObservaciones] = useState<string[]>(() => {
    if (item.categoria === 'servicio' && Array.isArray(ordenSpecs.observaciones)) {
      return ordenSpecs.observaciones.map((o) => String(o));
    }
    if (item.categoria === 'bitacora' && bitacora?.observaciones) {
      return bitacora.observaciones
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  });
  const [obsInput, setObsInput] = useState('');

  // ── Modales de Vista Previa ─────────────────────────────────────────────────
  const [isOrdenPrintOpen, setIsOrdenPrintOpen] = useState(false);
  const [isActaPrintOpen, setIsActaPrintOpen] = useState(false);
  const [equipoGuardado, setEquipoGuardado] = useState<EquipoWithRelations | null>(null);

  const tecnicoOptions = useMemo(
    () => [
      { value: '', label: 'Sin asignar' },
      ...users.filter((u) => u.isActive).map((u) => ({ value: String(u.id), label: u.name })),
    ],
    [users]
  );

  const funcionarioOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...funcionarios.filter((f) => f.estado).map((f) => ({ value: String(f.id), label: f.nombre })),
    ],
    [funcionarios]
  );

  const handleAddObs = () => {
    const clean = obsInput.trim();
    if (!clean) return;
    setObservaciones((prev) => [...prev, clean]);
    setObsInput('');
  };

  const handleRemoveObs = (idx: number) => {
    setObservaciones((prev) => prev.filter((_, i) => i !== idx));
  };

  const isSubmitting =
    updateOrdenMutation.isPending ||
    updateEquipoMutation.isPending ||
    updateBitacoraMutation.isPending;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (item.categoria === 'servicio' && orden) {
      try {
        const updatedSpecs: Record<string, unknown> = {
          ...ordenSpecs,
          observaciones,
        };
        if (solucionOrden.trim()) {
          updatedSpecs.solucion_aplicada = solucionOrden.trim();
        } else {
          delete updatedSpecs.solucion_aplicada;
        }

        const res = await updateOrdenMutation.mutateAsync({
          id: orden.id,
          data: {
            estado: estadoOrden,
            tipo_servicio: tipoServicio,
            prioridad,
            id_tecnico: tecnicoOrdenId ? Number(tecnicoOrdenId) : null,
            fecha_estimada_entrega: fechaEstOrden ? new Date(fechaEstOrden) : null,
            diagnostico_inicial: diagnosticoOrden.trim() || null,
            especificaciones: updatedSpecs,
          },
        });

        if (res.success) {
          showToast.success('Orden de servicio actualizada');
          onClose();
        } else {
          showToast.error(res.error?.message ?? 'Error al actualizar orden');
        }
      } catch {
        showToast.error('Error al actualizar orden');
      }
      return;
    }

    if (item.categoria === 'asignacion' && equipo) {
      const isDevolucion = tipoAccionAsig === 'devolver';
      if (!isDevolucion && !nuevoCustodioId) {
        showToast.error('Seleccione el nuevo custodio');
        return;
      }
      if (isDevolucion && !receptorId) {
        showToast.error('Seleccione el receptor en almacén');
        return;
      }

      try {
        const parsedSpecs = parseSpecs(equipo.especificaciones);
        const currentHistorial = Array.isArray(parsedSpecs.historial_asignaciones)
          ? (parsedSpecs.historial_asignaciones as AsignacionMovimiento[])
          : [];

        const destFunc = funcionarios.find((f) => String(f.id) === nuevoCustodioId) || null;
        const recFunc = funcionarios.find((f) => String(f.id) === receptorId) || null;
        const areaNombre =
          AREAS_RETORNO_OPTIONS.find((a) => a.value === areaRetorno)?.label ||
          'Almacén Central TI';
        const finalObs = observaciones.length > 0 ? observaciones.join(' · ') : undefined;

        const nuevoMov: AsignacionMovimiento = {
          id: `asig-${Date.now()}`,
          fecha: fechaAsig,
          tipo: isDevolucion
            ? 'devolucion_almacen'
            : equipo.funcionario_id
              ? 'reasignacion'
              : 'asignacion',
          funcionario_nombre: isDevolucion
            ? `Recibido por: ${recFunc?.nombre || 'Técnico TI'} (${areaNombre})`
            : destFunc?.nombre || 'Funcionario Asignado',
          cargo_nombre: isDevolucion
            ? recFunc?.cargo?.nombre || 'Receptor de Stock'
            : destFunc?.cargo?.nombre || destFunc?.departamento_area || undefined,
          agencia_nombre: isDevolucion ? areaNombre : destFunc?.agencia?.nombre,
          motivo: isDevolucion ? `Devolución a ${areaNombre} - ${motivoAsig}` : motivoAsig,
          observaciones: finalObs,
        };

        const updatedSpecs = {
          ...parsedSpecs,
          historial_asignaciones: [...currentHistorial, nuevoMov],
          ultimo_movimiento: nuevoMov,
        };

        const res = await updateEquipoMutation.mutateAsync({
          id: equipo.id,
          data: {
            funcionario_id: isDevolucion ? null : Number(nuevoCustodioId),
            observaciones: finalObs ?? equipo.observaciones,
            especificaciones: updatedSpecs,
          },
        });

        if (res.success) {
          showToast.success(
            isDevolucion ? 'Equipo devuelto a almacén' : 'Custodia actualizada correctamente'
          );
          if (generarActaPdf) {
            setEquipoGuardado({
              ...equipo,
              funcionario_id: isDevolucion ? null : Number(nuevoCustodioId),
              funcionario: isDevolucion ? recFunc : destFunc,
              observaciones: finalObs ?? equipo.observaciones,
              especificaciones: updatedSpecs,
            });
            setIsActaPrintOpen(true);
          } else {
            onClose();
          }
        } else {
          showToast.error(res.error?.message ?? 'Error al actualizar custodia');
        }
      } catch {
        showToast.error('Error al actualizar custodia');
      }
      return;
    }

    if (item.categoria === 'bitacora' && bitacora) {
      if (!tituloBit.trim() || !descripcionBit.trim()) {
        showToast.error('Complete el título y descripción técnica');
        return;
      }

      try {
        const res = await updateBitacoraMutation.mutateAsync({
          id: bitacora.id,
          data: {
            estado: estadoBit,
            tecnico_id: tecnicoBitId ? Number(tecnicoBitId) : null,
            funcionario_id: funcBitId ? Number(funcBitId) : null,
            componente: componenteBit.trim() || null,
            titulo: tituloBit.trim(),
            descripcion: descripcionBit.trim(),
            observaciones: observaciones.length > 0 ? observaciones.join('\n') : '',
            marcar_devuelto: estadoBit === 'devuelto',
            marcar_finalizado: estadoBit === 'finalizado',
          },
        });

        if (res.success) {
          showToast.success('Registro de bitácora actualizado');
          onClose();
        } else {
          showToast.error(res.error?.message ?? 'Error al actualizar registro');
        }
      } catch {
        showToast.error('Error al actualizar registro');
      }
    }
  };

  const activePrioridadMeta =
    PRIORIDAD_LEVELS.find((p) => p.value === prioridad) || PRIORIDAD_LEVELS[0];
  const isCerradaOrden = estadoOrden === 'finalizado' || estadoOrden === 'entregado';

  const previewOrdenObj = useMemo<OrdenWithRelations | null>(() => {
    if (!orden) return null;
    return {
      ...orden,
      estado: estadoOrden,
      tipo_servicio: tipoServicio,
      prioridad,
      diagnostico_inicial: diagnosticoOrden || null,
      fecha_estimada_entrega: fechaEstOrden ? new Date(fechaEstOrden) : null,
      tecnico: tecnicoOrdenId
        ? users.find((u) => String(u.id) === tecnicoOrdenId) || orden.tecnico || null
        : null,
      especificaciones: {
        ...ordenSpecs,
        observaciones,
        ...(solucionOrden.trim() ? { solucion_aplicada: solucionOrden.trim() } : {}),
      },
    };
  }, [
    orden,
    estadoOrden,
    tipoServicio,
    prioridad,
    diagnosticoOrden,
    fechaEstOrden,
    tecnicoOrdenId,
    users,
    ordenSpecs,
    observaciones,
    solucionOrden,
  ]);

  return (
    <>
      <Modal
        isOpen={true}
        onClose={onClose}
        size="4xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <form
          onSubmit={handleSubmit}
          aria-labelledby="modal-edit-unified-title"
          autoComplete="off"
          noValidate
          className="flex flex-col text-xs h-full"
        >
          {/* Cabecera directa */}
          <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] dark:text-[#a3c9ff] shrink-0">
                {item.categoria === 'servicio' ? (
                  <Wrench className="w-4 h-4" />
                ) : item.categoria === 'asignacion' ? (
                  <ArrowRightLeft className="w-4 h-4" />
                ) : (
                  <BookOpen className="w-4 h-4" />
                )}
              </div>
              <h3
                id="modal-edit-unified-title"
                className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tracking-tight"
              >
                {item.categoria === 'servicio'
                  ? `Editar Orden ${item.codigo}`
                  : item.categoria === 'asignacion'
                    ? `Mover Custodia · ${item.equipo.numero_etiqueta}`
                    : `Editar Movimiento ${item.codigo}`}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal"
              className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#1a1c1c] dark:text-[#a19f9d] dark:hover:text-white hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Grid 3 Columnas */}
          <div className="bg-[#faf9f8] dark:bg-[#141515] p-3 flex-1 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch h-full">
              {/* COL 1: ACTIVO E INVOLUCRADO */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <Monitor className="w-3.5 h-3.5 text-[#0078d4]" />
                  <span>Activo TI</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1">
                  <div className="bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-1.5">
                    <span className="font-mono text-sm font-black text-[#0078d4] dark:text-[#a3c9ff] block">
                      {item.equipo.numero_etiqueta}
                    </span>
                    <div className="text-[11px] font-medium text-[#404752] dark:text-[#c0c7d4]">
                      {item.equipo.tipo_equipo.nombre} · {item.equipo.marca.nombre}
                    </div>
                    <div className="pt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                      <p className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
                        {item.equipo.modelo.nombre}
                      </p>
                      <span className="text-[10px] font-mono text-[#605e5c] dark:text-[#a19f9d]">
                        S/N: {item.equipo.numero_serie || 'Sin serie'}
                      </span>
                    </div>
                  </div>

                  {item.equipoDestino && (
                    <div className="bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#a8e0a4] dark:border-emerald-800 space-y-1">
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#107c10] dark:text-emerald-400">
                        <ArrowRight className="w-3 h-3" />
                        <span>Equipo Destino</span>
                      </div>
                      <span className="font-mono text-xs font-black text-[#107c10] dark:text-emerald-300 block">
                        {item.equipoDestino.numero_etiqueta}
                      </span>
                      <p className="text-[11px] text-[#404752] dark:text-[#c0c7d4] break-words">
                        {item.equipoDestino.marca.nombre} {item.equipoDestino.modelo.nombre}
                      </p>
                    </div>
                  )}

                  {item.funcionario && (
                    <div className="bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-0.5">
                      <span className="text-[10px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d] block">
                        {item.categoria === 'asignacion' ? 'Custodio Registrado' : 'Funcionario'}
                      </span>
                      <p className="text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                        {item.funcionario.nombre}
                      </p>
                      {item.funcionario.agencia && (
                        <span className="text-[10.5px] text-[#605e5c] dark:text-[#a19f9d] block">
                          {item.funcionario.agencia}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* COL 2: PARÁMETROS EDITABLES */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <Settings className="w-3.5 h-3.5 text-[#0078d4]" />
                  <span>Seguimiento y Parámetros</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1">
                  {item.categoria === 'servicio' && (
                    <>
                      <Select
                        id="edit-orden-estado"
                        label="Estado *"
                        size="sm"
                        searchable={false}
                        clearable={false}
                        leftIcon={<CircleDot className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={ESTADO_ORDEN_OPTIONS}
                        value={estadoOrden}
                        onChange={(e) => setEstadoOrden(e.target.value as EstadoOrden)}
                      />

                      <Select
                        id="edit-orden-tipo"
                        label="Tipo de Servicio *"
                        size="sm"
                        searchable={false}
                        clearable={false}
                        leftIcon={<Wrench className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={BASE_TIPO_SERVICIO_OPTIONS}
                        value={tipoServicio}
                        onChange={(e) => setTipoServicio(e.target.value as TipoServicio)}
                      />

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                            Prioridad
                          </span>
                          <span className={`text-[10.5px] font-bold ${activePrioridadMeta.activeText}`}>
                            {activePrioridadMeta.label}
                          </span>
                        </div>
                        <div className="p-1.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1.5">
                          <div className="grid grid-cols-4 gap-1 h-2 rounded-full overflow-hidden bg-[#edebe9] dark:bg-[#2f3130] p-0.5">
                            {PRIORIDAD_LEVELS.map((lvl) => (
                              <div
                                key={lvl.value}
                                className={`h-full rounded-full ${
                                  lvl.step <= activePrioridadMeta.step
                                    ? activePrioridadMeta.barColor
                                    : 'bg-transparent'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {PRIORIDAD_LEVELS.map((lvl) => (
                              <button
                                key={lvl.value}
                                type="button"
                                onClick={() => setPrioridad(lvl.value)}
                                className={`py-1 px-1 rounded-[4px] text-[10.5px] font-semibold border text-center ${
                                  prioridad === lvl.value
                                    ? `${lvl.activeBg} ${lvl.activeText}`
                                    : 'border-transparent text-[#605e5c] dark:text-[#a19f9d]'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          id="edit-orden-tecnico"
                          label="Técnico"
                          size="sm"
                          searchable={false}
                          leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#0078d4]" />}
                          options={tecnicoOptions}
                          value={tecnicoOrdenId}
                          onChange={(e) => setTecnicoOrdenId(String(e.target.value))}
                        />
                        <Input
                          id="edit-orden-fecha"
                          type="date"
                          label="Entrega Est."
                          size="sm"
                          leftIcon={<Clock className="w-3.5 h-3.5 text-[#0078d4]" />}
                          value={fechaEstOrden}
                          onChange={(e) => setFechaEstOrden(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  {item.categoria === 'asignacion' && (
                    <>
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[6px] bg-[#f4f3f2] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                        <button
                          type="button"
                          onClick={() => setTipoAccionAsig('asignar')}
                          className={`flex items-center justify-center gap-1 py-1.5 rounded-[4px] text-[11px] font-semibold ${
                            tipoAccionAsig === 'asignar'
                              ? 'bg-[#0078d4] text-white'
                              : 'text-[#605e5c] dark:text-[#a19f9d]'
                          }`}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Reasignar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTipoAccionAsig('devolver')}
                          className={`flex items-center justify-center gap-1 py-1.5 rounded-[4px] text-[11px] font-semibold ${
                            tipoAccionAsig === 'devolver'
                              ? 'bg-[#d83b01] text-white'
                              : 'text-[#605e5c] dark:text-[#a19f9d]'
                          }`}
                        >
                          <Warehouse className="w-3.5 h-3.5" />
                          <span>Devolver</span>
                        </button>
                      </div>

                      {tipoAccionAsig === 'asignar' ? (
                        <Select
                          id="edit-asig-func"
                          label="Nuevo Custodio *"
                          size="sm"
                          searchable
                          leftIcon={<User className="w-3.5 h-3.5 text-[#0078d4]" />}
                          options={funcionarioOptions}
                          value={nuevoCustodioId}
                          onChange={(e) => setNuevoCustodioId(String(e.target.value))}
                        />
                      ) : (
                        <>
                          <Select
                            id="edit-asig-area"
                            label="Área de Retorno *"
                            size="sm"
                            searchable={false}
                            clearable={false}
                            options={AREAS_RETORNO_OPTIONS}
                            value={areaRetorno}
                            onChange={(e) => setAreaRetorno(String(e.target.value))}
                          />
                          <Select
                            id="edit-asig-receptor"
                            label="Receptor en Almacén *"
                            size="sm"
                            searchable
                            options={funcionarioOptions}
                            value={receptorId}
                            onChange={(e) => setReceptorId(String(e.target.value))}
                          />
                        </>
                      )}

                      <Select
                        id="edit-asig-motivo"
                        label="Motivo *"
                        size="sm"
                        searchable={false}
                        clearable={false}
                        options={BASE_MOTIVOS_ASIGNACION.map((m) => ({ value: m, label: m }))}
                        value={motivoAsig}
                        onChange={(e) => setMotivoAsig(String(e.target.value))}
                      />

                      <Input
                        id="edit-asig-fecha"
                        type="date"
                        label="Fecha *"
                        size="sm"
                        leftIcon={<Calendar className="w-3.5 h-3.5 text-[#0078d4]" />}
                        value={fechaAsig}
                        onChange={(e) => setFechaAsig(e.target.value)}
                      />
                    </>
                  )}

                  {item.categoria === 'bitacora' && (
                    <>
                      <Select
                        id="edit-bit-estado"
                        label="Estado del Evento *"
                        size="sm"
                        searchable={false}
                        clearable={false}
                        value={estadoBit}
                        options={[
                          { value: 'activo', label: 'Activo' },
                          { value: 'en_laboratorio', label: 'En Laboratorio' },
                          { value: 'prestado', label: 'Prestado' },
                          { value: 'devuelto', label: 'Devuelto' },
                          { value: 'finalizado', label: 'Finalizado' },
                        ]}
                        onChange={(e) => setEstadoBit(e.target.value as EstadoBitacora)}
                      />

                      <Select
                        id="edit-bit-tecnico"
                        label="Técnico Responsable"
                        size="sm"
                        searchable={false}
                        leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#107c10]" />}
                        options={tecnicoOptions}
                        value={tecnicoBitId}
                        onChange={(e) => setTecnicoBitId(String(e.target.value))}
                      />

                      <Select
                        id="edit-bit-func"
                        label="Funcionario Relacionado"
                        size="sm"
                        searchable
                        leftIcon={<User className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={funcionarioOptions}
                        value={funcBitId}
                        onChange={(e) => setFuncBitId(String(e.target.value))}
                      />

                      <Input
                        id="edit-bit-comp"
                        label="Pieza / Componente"
                        size="sm"
                        leftIcon={<Cpu className="w-3.5 h-3.5 text-[#d83b01]" />}
                        value={componenteBit}
                        onChange={(e) => setComponenteBit(e.target.value)}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* COL 3: DETALLE Y OBSERVACIONES */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#d83b01]" />
                  <span>Detalle y Observaciones</span>
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-hidden">
                  {item.categoria === 'servicio' && (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="edit-orden-diag"
                            className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                          >
                            Falla Reportada
                          </label>
                          <AlertTriangle className="w-3 h-3 text-[#d83b01]" />
                        </div>
                        <textarea
                          id="edit-orden-diag"
                          value={diagnosticoOrden}
                          onChange={(e) => setDiagnosticoOrden(e.target.value)}
                          className={`w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] resize-none ${
                            isCerradaOrden ? 'h-[64px]' : 'h-[104px]'
                          }`}
                        />
                      </div>

                      {isCerradaOrden && (
                        <div className="space-y-1">
                          <label
                            htmlFor="edit-orden-sol"
                            className="text-[11px] font-semibold text-[#107c10] dark:text-emerald-400"
                          >
                            Solución Aplicada
                          </label>
                          <textarea
                            id="edit-orden-sol"
                            value={solucionOrden}
                            onChange={(e) => setSolucionOrden(e.target.value)}
                            className="w-full h-[58px] px-2.5 py-1.5 text-xs rounded-[4px] border border-[#a8e0a4] dark:border-emerald-700 bg-[#dff6dd]/30 dark:bg-emerald-950/20 text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#107c10] resize-none"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {item.categoria === 'bitacora' && (
                    <>
                      <Input
                        id="edit-bit-tit"
                        label="Título *"
                        size="sm"
                        value={tituloBit}
                        onChange={(e) => setTituloBit(e.target.value)}
                      />
                      <div className="space-y-1">
                        <label
                          htmlFor="edit-bit-desc"
                          className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                        >
                          Descripción Técnica *
                        </label>
                        <textarea
                          id="edit-bit-desc"
                          rows={3}
                          value={descripcionBit}
                          onChange={(e) => setDescripcionBit(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] resize-none"
                        />
                      </div>
                    </>
                  )}

                  {/* Lista dinámica de observaciones */}
                  <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                    <label
                      htmlFor="edit-unified-obs"
                      className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                    >
                      Observaciones
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="edit-unified-obs"
                        type="text"
                        value={obsInput}
                        onChange={(e) => setObsInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            handleAddObs();
                          }
                        }}
                        className="flex-1 h-8 px-2.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4]"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={handleAddObs}
                      >
                        Agregar
                      </Button>
                    </div>

                    {observaciones.length > 0 && (
                      <ul className="space-y-1 overflow-y-auto max-h-[96px] pr-0.5">
                        {observaciones.map((obs, idx) => (
                          <li
                            key={`${obs}-${idx}`}
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[11px]"
                          >
                            <span className="break-words flex-1 leading-snug">{obs}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveObs(idx)}
                              className="text-[#605e5c] hover:text-[#ba1a1a] shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pie de acción */}
          <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between gap-3 shrink-0">
            <div>
              {item.categoria === 'asignacion' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={generarActaPdf}
                  onClick={() => setGenerarActaPdf((p) => !p)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      generarActaPdf ? 'bg-[#0078d4]' : 'bg-[#c0c7d4] dark:bg-[#3c4043]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        generarActaPdf ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                  <span className="text-xs font-semibold text-[#404752] dark:text-[#c0c7d4]">
                    Generar Acta PDF al guardar
                  </span>
                </button>
              )}
              {item.categoria === 'bitacora' && (
                <button
                  type="button"
                  onClick={() => {
                    const isPrestamo = bitacora?.tipo_evento === 'prestamo';
                    setEstadoBit(isPrestamo ? 'devuelto' : 'finalizado');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#107c10] hover:underline"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {bitacora?.tipo_evento === 'prestamo'
                      ? 'Marcar como devuelto'
                      : 'Marcar como finalizado'}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {item.categoria === 'servicio' && previewOrdenObj && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="w-3.5 h-3.5 text-[#0078d4]" />}
                  onClick={() => setIsOrdenPrintOpen(true)}
                >
                  Vista Previa
                </Button>
              )}

              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={<Save className="w-3.5 h-3.5" />}
                isLoading={isSubmitting}
              >
                Guardar Cambios
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <OrdenPrintModal
        isOpen={isOrdenPrintOpen}
        onClose={() => setIsOrdenPrintOpen(false)}
        orden={previewOrdenObj}
      />

      <AsignacionPrintModal
        isOpen={isActaPrintOpen}
        onClose={() => {
          setIsActaPrintOpen(false);
          onClose();
        }}
        equipo={equipoGuardado ?? equipo}
      />
    </>
  );
}
