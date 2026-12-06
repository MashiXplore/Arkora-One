// src/frontend/components/modules/asignaciones/AsignacionModal.tsx
// Modal para Asignar, Reasignar o Devolver equipos a Almacén con layout de 3 columnas sin scroll
// Cumple con la Regla 12 y Regla 13 de AGENTS.md (Skill: compact-operational-modals)
// Skill: react-modernization, compact-operational-modals

'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { asignacionEquipoSchema, type AsignacionEquipoInput } from '@/backend/validators/equipo.validator';
import { Modal, Select, Input, Button, showToast } from '@/frontend/components/ui';
import { useEquipos, useUpdateEquipo } from '@/frontend/hooks/useEquipos';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { AsignacionPrintModal } from './AsignacionPrintModal';
import {
  Laptop,
  User,
  Building2,
  ArrowRightLeft,
  Warehouse,
  UserPlus,
  UserCheck,
  Mail,
  Monitor,
  Printer,
  Smartphone,
  HardDrive,
  Briefcase,
  Camera,
  Cpu,
  Plus,
  Check,
  X,
  Eye,
  Send,
  Calendar,
  FileCheck2,
  ClipboardCheck,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { AsignacionMovimiento } from './AsignacionHistoryModal';

const CUSTOM_MOTIVOS_STORAGE_KEY = 'arkora_custom_motivos_asignacion';

const BASE_MOTIVOS: string[] = [
  'Dotación de nuevo funcionario',
  'Asignación operativa institucional',
  'Reasignación por cambio de agencia',
  'Sustitución temporal por soporte',
  'Asignación inicial (Equipo nuevo)',
  'Devolución por cese de funciones',
];

const AREAS_RETORNO_OPTIONS = [
  { value: 'soporte_ti', label: 'Soporte Técnico / TI' },
  { value: 'activos_fijos', label: 'Activos Fijos / Almacén Central' },
  { value: 'bodega_mantenimiento', label: 'Bodega de Mantenimiento' },
];

export interface AsignacionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEquipo?: EquipoWithRelations | null;
}

export function AsignacionModal({
  isOpen,
  onClose,
  defaultEquipo,
}: AsignacionModalProps) {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [equipoParaImprimir, setEquipoParaImprimir] = useState<EquipoWithRelations | null>(null);

  // Estado para motivos personalizados (+ botón)
  const [customMotivos, setCustomMotivos] = useState<string[]>([]);
  const [isAddingMotivo, setIsAddingMotivo] = useState<boolean>(false);
  const [nuevoMotivoInput, setNuevoMotivoInput] = useState<string>('');

  // Estado para lista dinámica de observaciones
  const [observacionInput, setObservacionInput] = useState<string>('');
  const [observacionesList, setObservacionesList] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(CUSTOM_MOTIVOS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setCustomMotivos(
              parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            );
          }
        }
      } catch {
        // Ignorar errores de localStorage
      }
    }
  }, []);

  const { data: equiposData } = useEquipos({ pageSize: 250 });
  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });
  const updateMutation = useUpdateEquipo();

  const equipos = useMemo(
    () =>
      equiposData && 'data' in equiposData && Array.isArray(equiposData.data)
        ? (equiposData.data as EquipoWithRelations[])
        : [],
    [equiposData]
  );

  const funcionarios = useMemo(
    () =>
      funcionariosData && 'data' in funcionariosData && Array.isArray(funcionariosData.data)
        ? (funcionariosData.data as FuncionarioWithRelations[])
        : [],
    [funcionariosData]
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AsignacionEquipoInput>({
    resolver: zodResolver(asignacionEquipoSchema),
    mode: 'onBlur',
    defaultValues: {
      equipoId: '',
      tipoAccion: 'asignar',
      agenciaId: '',
      funcionarioId: '',
      areaRetorno: 'soporte_ti',
      receptorFuncionarioId: '',
      fecha: new Date().toISOString().split('T')[0],
      motivo: BASE_MOTIVOS[0],
      observaciones: '',
      generarPdf: true,
    },
  });

  const selectedEquipoId = watch('equipoId');
  const tipoAccion = watch('tipoAccion');
  const selectedAgenciaId = watch('agenciaId');
  const funcionarioId = watch('funcionarioId');
  const areaRetorno = watch('areaRetorno');
  const receptorFuncionarioId = watch('receptorFuncionarioId');
  const motivo = watch('motivo');
  const fecha = watch('fecha');
  const generarPdf = watch('generarPdf');

  const resetModalState = useCallback(() => {
    reset({
      equipoId: defaultEquipo ? String(defaultEquipo.id) : '',
      tipoAccion: 'asignar',
      agenciaId: '',
      funcionarioId: '',
      areaRetorno: 'soporte_ti',
      receptorFuncionarioId: '',
      fecha: new Date().toISOString().split('T')[0],
      motivo: BASE_MOTIVOS[0],
      observaciones: '',
      generarPdf: true,
    });
    setIsAddingMotivo(false);
    setNuevoMotivoInput('');
    setObservacionInput('');
    setObservacionesList([]);
    setIsPrintModalOpen(false);
    setEquipoParaImprimir(null);
  }, [defaultEquipo, reset]);

  useEffect(() => {
    if (isOpen) {
      resetModalState();
    }
  }, [isOpen, resetModalState]);

  const handleCloseModal = () => {
    resetModalState();
    onClose();
  };

  const activeEquipo = useMemo(
    () => equipos.find((e) => String(e.id) === selectedEquipoId) || defaultEquipo || null,
    [equipos, selectedEquipoId, defaultEquipo]
  );

  const selectedFuncionario = useMemo(
    () => funcionarios.find((f) => String(f.id) === funcionarioId) || null,
    [funcionarios, funcionarioId]
  );

  const selectedReceptor = useMemo(
    () => funcionarios.find((f) => String(f.id) === receptorFuncionarioId) || null,
    [funcionarios, receptorFuncionarioId]
  );

  // Lista de Agencias para filtro opcional
  const agenciasOptions = useMemo(() => {
    const map = new Map<number, string>();
    funcionarios.forEach((f) => {
      if (f.agencia?.id && f.agencia?.nombre) {
        map.set(f.agencia.id, f.agencia.nombre);
      }
    });

    const list = Array.from(map.entries()).map(([id, nombre]) => ({
      value: String(id),
      label: nombre,
    }));

    return [{ value: '', label: 'Todas las agencias' }, ...list];
  }, [funcionarios]);

  // Opciones de equipos: SOLO número de etiqueta (Regla 13.1)
  const equipoOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...equipos.map((eq) => ({
        value: String(eq.id),
        label: eq.numero_etiqueta,
      })),
    ],
    [equipos]
  );

  // Opciones de funcionarios: SOLO nombre (Regla 13.1)
  const funcionarioOptions = useMemo(() => {
    let filtered = funcionarios.filter((f) => f.estado);
    if (selectedAgenciaId) {
      filtered = filtered.filter((f) => String(f.agenciaId) === selectedAgenciaId);
    }

    return [
      { value: '', label: 'Seleccionar...' },
      ...filtered.map((f) => ({
        value: String(f.id),
        label: f.nombre,
      })),
    ];
  }, [funcionarios, selectedAgenciaId]);

  // Opciones de receptores: SOLO nombre (Regla 13.1)
  const receptorOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...funcionarios
        .filter((f) => f.estado)
        .map((f) => ({
          value: String(f.id),
          label: f.nombre,
        })),
    ],
    [funcionarios]
  );

  // Opciones de motivos (base + personalizados)
  const motivosOptions = useMemo(
    () => [
      ...BASE_MOTIVOS.map((m) => ({ value: m, label: m })),
      ...customMotivos.map((m) => ({ value: m, label: m })),
    ],
    [customMotivos]
  );

  const handleSaveCustomMotivo = () => {
    const clean = nuevoMotivoInput.trim();
    if (!clean) return;

    const existsBase = BASE_MOTIVOS.find((m) => m.toLowerCase() === clean.toLowerCase());
    if (existsBase) {
      setValue('motivo', existsBase, { shouldValidate: true });
      setNuevoMotivoInput('');
      setIsAddingMotivo(false);
      return;
    }

    const existsCustom = customMotivos.find((m) => m.toLowerCase() === clean.toLowerCase());
    if (existsCustom) {
      setValue('motivo', existsCustom, { shouldValidate: true });
      setNuevoMotivoInput('');
      setIsAddingMotivo(false);
      return;
    }

    const next = [...customMotivos, clean];
    setCustomMotivos(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_MOTIVOS_STORAGE_KEY, JSON.stringify(next));
    }
    setValue('motivo', clean, { shouldValidate: true });
    setNuevoMotivoInput('');
    setIsAddingMotivo(false);
  };

  // Manejadores de lista dinámica de observaciones
  const handleAddObservacion = () => {
    const clean = observacionInput.trim();
    if (!clean) return;
    const next = [...observacionesList, clean];
    setObservacionesList(next);
    setValue('observaciones', next.join(' · '));
    setObservacionInput('');
  };

  const handleRemoveObservacion = (idx: number) => {
    const next = observacionesList.filter((_, i) => i !== idx);
    setObservacionesList(next);
    setValue('observaciones', next.join(' · '));
  };

  // Equipo para vista previa antes o después de guardar
  const previewEquipo = useMemo<EquipoWithRelations | null>(() => {
    if (equipoParaImprimir) return equipoParaImprimir;
    if (!activeEquipo) return null;

    const isDevolucion = tipoAccion === 'devolver';
    const joinedObs =
      observacionesList.length > 0 ? observacionesList.join(' · ') : activeEquipo.observaciones;

    return {
      ...activeEquipo,
      observaciones: joinedObs,
      funcionario_id: isDevolucion
        ? null
        : selectedFuncionario
        ? selectedFuncionario.id
        : activeEquipo.funcionario_id,
      funcionario: isDevolucion
        ? selectedReceptor || null
        : selectedFuncionario || activeEquipo.funcionario,
    };
  }, [
    equipoParaImprimir,
    activeEquipo,
    tipoAccion,
    observacionesList,
    selectedFuncionario,
    selectedReceptor,
  ]);

  const onSubmit = async (formValues: AsignacionEquipoInput) => {
    if (!activeEquipo) {
      showToast.error('Selecciona un equipo institucional');
      return;
    }

    try {
      let currentHistorial: AsignacionMovimiento[] = [];
      let parsedSpecs: Record<string, unknown> = {};

      if (activeEquipo.especificaciones) {
        try {
          parsedSpecs =
            typeof activeEquipo.especificaciones === 'string'
              ? JSON.parse(activeEquipo.especificaciones)
              : activeEquipo.especificaciones;

          if (parsedSpecs && Array.isArray(parsedSpecs.historial_asignaciones)) {
            currentHistorial = parsedSpecs.historial_asignaciones as AsignacionMovimiento[];
          }
        } catch {
          currentHistorial = [];
        }
      }

      const isReasignacion = Boolean(
        activeEquipo.funcionario_id && formValues.tipoAccion === 'asignar'
      );
      const isDevolucion = formValues.tipoAccion === 'devolver';

      const areaRetornoNombre =
        AREAS_RETORNO_OPTIONS.find((a) => a.value === formValues.areaRetorno)?.label ||
        'Almacén Central TI';

      const finalObservaciones =
        observacionesList.length > 0
          ? observacionesList.join(' · ')
          : formValues.observaciones || undefined;

      const nuevoMovimiento: AsignacionMovimiento = {
        id: `asig-${Date.now()}`,
        fecha: formValues.fecha,
        tipo: isDevolucion
          ? 'devolucion_almacen'
          : isReasignacion
          ? 'reasignacion'
          : 'asignacion',
        funcionario_nombre: isDevolucion
          ? `Recibido por: ${selectedReceptor?.nombre || 'Técnico TI'} (${areaRetornoNombre})`
          : selectedFuncionario?.nombre || 'Funcionario Asignado',
        cargo_nombre: isDevolucion
          ? selectedReceptor?.cargo?.nombre || 'Receptor de Stock'
          : selectedFuncionario?.cargo?.nombre ||
            selectedFuncionario?.departamento_area ||
            undefined,
        agencia_nombre: isDevolucion
          ? areaRetornoNombre
          : selectedFuncionario?.agencia?.nombre || undefined,
        motivo: isDevolucion
          ? `Devolución a ${areaRetornoNombre} - ${formValues.motivo}`
          : formValues.motivo,
        observaciones: finalObservaciones,
      };

      const updatedHistorial = [...currentHistorial, nuevoMovimiento];
      const updatedSpecs = {
        ...parsedSpecs,
        historial_asignaciones: updatedHistorial,
        ultimo_movimiento: nuevoMovimiento,
      };

      const res = await updateMutation.mutateAsync({
        id: activeEquipo.id,
        data: {
          funcionario_id: isDevolucion ? null : Number(formValues.funcionarioId),
          observaciones: finalObservaciones ?? activeEquipo.observaciones,
          especificaciones: updatedSpecs,
        },
      });

      if (res.success) {
        showToast.success(
          isDevolucion
            ? 'Equipo devuelto a almacén TI exitosamente'
            : isReasignacion
            ? 'Equipo reasignado exitosamente'
            : 'Equipo asignado correctamente'
        );

        if (formValues.generarPdf) {
          const equipoActualizado: EquipoWithRelations = {
            ...activeEquipo,
            observaciones: finalObservaciones ?? activeEquipo.observaciones,
            funcionario_id: isDevolucion ? null : Number(formValues.funcionarioId),
            funcionario: isDevolucion ? selectedReceptor || null : selectedFuncionario || null,
            especificaciones: updatedSpecs,
          };
          setEquipoParaImprimir(equipoActualizado);
          setIsPrintModalOpen(true);
        } else {
          handleCloseModal();
        }
      } else {
        showToast.error(res.error?.message ?? 'Error al procesar el movimiento');
      }
    } catch {
      showToast.error('Error de comunicación con el servidor');
    }
  };

  const renderEquipmentIcon = (tipoNombre?: string) => {
    const t = (tipoNombre || '').toLowerCase();
    if (t.includes('monitor') || t.includes('pantalla')) {
      return <Monitor className="w-10 h-10 text-blue-500 opacity-80" />;
    }
    if (t.includes('impresora') || t.includes('printer')) {
      return <Printer className="w-10 h-10 text-indigo-500 opacity-80" />;
    }
    if (t.includes('celular') || t.includes('movil') || t.includes('telefono')) {
      return <Smartphone className="w-10 h-10 text-emerald-500 opacity-80" />;
    }
    if (t.includes('servidor') || t.includes('server')) {
      return <HardDrive className="w-10 h-10 text-purple-500 opacity-80" />;
    }
    return <Laptop className="w-10 h-10 text-blue-600 dark:text-blue-400 opacity-80" />;
  };

  const targetPerson = tipoAccion === 'asignar' ? selectedFuncionario : selectedReceptor;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleCloseModal}
        size="4xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          autoComplete="off"
          className="flex flex-col text-xs h-full"
        >
          {/* Cabecera directa sin descripción */}
          <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <ArrowRightLeft className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                {activeEquipo?.funcionario_id
                  ? `Mover Custodia · ${activeEquipo.numero_etiqueta}`
                  : 'Asignación de Equipo TI'}
              </h3>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Contenedor Grid 3 Columnas */}
          <div className="bg-slate-100/70 dark:bg-slate-950 p-3 sm:p-3.5 flex-1 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch h-full">
              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 1: ACTIVO TI & CUSTODIO                                     */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-blue-100/80 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Monitor className="w-3.5 h-3.5" />
                  </div>
                  <span>Activo TI & Custodio</span>
                </div>

                <div className="p-3 space-y-3 flex-1 flex flex-col justify-start">
                  {/* Fila 1: Ficha del Activo TI */}
                  {activeEquipo ? (
                    <div className="bg-slate-50/60 dark:bg-slate-800/30 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <div className="grid grid-cols-12 gap-2.5 items-center">
                        <div className="col-span-5 relative h-24 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800 p-1 flex items-center justify-center overflow-hidden shadow-2xs">
                          {activeEquipo.imagen ? (
                            <img
                              src={activeEquipo.imagen}
                              alt={activeEquipo.numero_etiqueta}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
                              {renderEquipmentIcon(activeEquipo.tipo_equipo?.nombre)}
                            </div>
                          )}
                          <span className="absolute bottom-1 left-1 bg-slate-900/70 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                            <Camera className="w-2.5 h-2.5" /> 1/1
                          </span>
                        </div>

                        <div className="col-span-7 space-y-1 text-xs min-w-0">
                          <span className="inline-block px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/60">
                            ACTIVO TI
                          </span>

                          <p className="font-mono text-base font-black text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                            {activeEquipo.numero_etiqueta}
                          </p>

                          <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10.5px]">
                            <div className="flex items-start gap-1.5">
                              <Monitor className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                              <div className="min-w-0 leading-snug">
                                <span className="text-slate-400 block text-[9.5px]">Tipo y Marca</span>
                                <strong className="text-slate-800 dark:text-slate-200 break-words">
                                  {activeEquipo.tipo_equipo?.nombre || 'Equipo'} · {activeEquipo.marca?.nombre || 'S/M'}
                                </strong>
                              </div>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <Cpu className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                              <div className="min-w-0 leading-snug">
                                <span className="text-slate-400 block text-[9.5px]">Serie</span>
                                <strong className="font-mono text-slate-800 dark:text-slate-200 text-[10px] break-all">
                                  {activeEquipo.numero_serie || 'Sin serie'}
                                </strong>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bloque completo para Modelo sin truncamiento */}
                      <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-start gap-1.5 text-[11px]">
                        <Laptop className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 leading-snug">
                          <span className="text-slate-400 mr-1.5">Modelo:</span>
                          <strong className="text-slate-900 dark:text-slate-100 break-words">
                            {activeEquipo.modelo?.nombre || 'General'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-center items-center h-32">
                      <div className="flex flex-col items-center justify-center">
                        <Laptop className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                      </div>
                      <div className="text-left text-slate-400">
                        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          Sin equipo seleccionado
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Fila 2: Custodio Destino / Receptor */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>
                          {tipoAccion === 'asignar' ? 'Custodio Destino' : 'Receptor en Almacén'}
                        </span>
                      </div>
                      {activeEquipo?.funcionario && (
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 truncate max-w-[130px]">
                          Origen: {activeEquipo.funcionario.nombre}
                        </span>
                      )}
                    </div>

                    {targetPerson ? (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                        <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/60 dark:border-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          {tipoAccion === 'asignar' ? (
                            <User className="w-5 h-5" />
                          ) : (
                            <Warehouse className="w-5 h-5" />
                          )}
                        </div>

                        <div className="space-y-0.5 text-xs min-w-0 flex-1">
                          <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 break-words leading-snug">
                            {targetPerson.nombre}
                          </p>

                          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                            <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {targetPerson.cargo?.nombre || 'Funcionario'} · {targetPerson.departamento_area || 'Área'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {tipoAccion === 'devolver'
                                ? AREAS_RETORNO_OPTIONS.find((a) => a.value === areaRetorno)?.label
                                : targetPerson.agencia?.nombre || 'Sede Central'}
                            </span>
                          </div>

                          {(targetPerson.correo || targetPerson.telefono) && (
                            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {targetPerson.correo || targetPerson.telefono}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 text-[10px]">
                        <User className="w-3.5 h-3.5 mx-auto mb-0.5 opacity-40 text-slate-400" />
                        <span>Sin custodio seleccionado</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 2: PARÁMETROS DEL MOVIMIENTO                                */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-indigo-100/80 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  </div>
                  <span>Parámetros del Movimiento</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-start">
                  {/* Barra segmentada si el equipo ya tiene custodio */}
                  {activeEquipo?.funcionario_id && (
                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setValue('tipoAccion', 'asignar')}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                          tipoAccion === 'asignar'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Reasignar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setValue('tipoAccion', 'devolver')}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                          tipoAccion === 'devolver'
                            ? 'bg-amber-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <Warehouse className="w-3.5 h-3.5" />
                        <span>Devolver a Stock</span>
                      </button>
                    </div>
                  )}

                  {/* Selector de Equipo (solo etiqueta) */}
                  <div>
                    <Select
                      id="asignacion-equipo-input"
                      label="Equipo Institucional *"
                      size="sm"
                      searchable
                      leftIcon={<Monitor className="w-3.5 h-3.5 text-blue-500" />}
                      options={equipoOptions}
                      value={selectedEquipoId}
                      onChange={(e) =>
                        setValue('equipoId', e.target.value, { shouldValidate: true })
                      }
                      disabled={Boolean(defaultEquipo)}
                      error={errors.equipoId?.message}
                    />
                  </div>

                  {tipoAccion === 'asignar' ? (
                    <>
                      <div>
                        <Select
                          id="asignacion-agencia-select"
                          label="Agencia / Sucursal"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          leftIcon={<Building2 className="w-3.5 h-3.5 text-blue-500" />}
                          options={agenciasOptions}
                          value={selectedAgenciaId || ''}
                          onChange={(e) => {
                            setValue('agenciaId', e.target.value);
                            setValue('funcionarioId', '');
                          }}
                        />
                      </div>

                      <div>
                        <Select
                          id="asignacion-funcionario-input"
                          label="Funcionario Custodio *"
                          size="sm"
                          searchable
                          leftIcon={<User className="w-3.5 h-3.5 text-blue-500" />}
                          options={funcionarioOptions}
                          value={funcionarioId || ''}
                          onChange={(e) =>
                            setValue('funcionarioId', e.target.value, { shouldValidate: true })
                          }
                          error={errors.funcionarioId?.message}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <Select
                          id="devolucion-area-select"
                          label="Área de Retorno *"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          leftIcon={<Warehouse className="w-3.5 h-3.5 text-amber-500" />}
                          options={AREAS_RETORNO_OPTIONS}
                          value={areaRetorno}
                          onChange={(e) => setValue('areaRetorno', e.target.value)}
                        />
                      </div>

                      <div>
                        <Select
                          id="devolucion-receptor-select"
                          label="Funcionario Receptor *"
                          size="sm"
                          searchable
                          leftIcon={<UserCheck className="w-3.5 h-3.5 text-amber-500" />}
                          options={receptorOptions}
                          value={receptorFuncionarioId || ''}
                          onChange={(e) =>
                            setValue('receptorFuncionarioId', e.target.value, {
                              shouldValidate: true,
                            })
                          }
                          error={errors.receptorFuncionarioId?.message}
                        />
                      </div>
                    </>
                  )}

                  {/* Motivo con clearable={false} + Botón + para alta rápida */}
                  <div className="space-y-1.5">
                    <div className="flex items-end gap-1.5">
                      <div className="flex-1 min-w-0">
                        <Select
                          id="asignacion-motivo-select"
                          label="Motivo del Movimiento *"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          leftIcon={<FileCheck2 className="w-3.5 h-3.5 text-blue-500" />}
                          options={motivosOptions}
                          value={motivo}
                          onChange={(e) =>
                            setValue('motivo', e.target.value, { shouldValidate: true })
                          }
                          error={errors.motivo?.message}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddingMotivo((prev) => !prev)}
                        title="Agregar motivo"
                        className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          isAddingMotivo
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300'
                        }`}
                      >
                        {isAddingMotivo ? (
                          <X className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {isAddingMotivo && (
                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <input
                          type="text"
                          value={nuevoMotivoInput}
                          onChange={(e) => setNuevoMotivoInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveCustomMotivo();
                            }
                          }}
                          autoFocus
                          className="flex-1 h-7 px-2 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={handleSaveCustomMotivo}
                          className="h-7 px-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Fecha de Asignación */}
                  <div>
                    <Input
                      id="asignacion-fecha-input"
                      type="date"
                      label="Fecha del Movimiento *"
                      size="sm"
                      leftIcon={<Calendar className="w-3.5 h-3.5 text-blue-500" />}
                      value={fecha}
                      error={errors.fecha?.message}
                      {...register('fecha')}
                    />
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 3: CONDICIONES Y OBSERVACIONES                              */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-amber-100/80 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                  </div>
                  <span>Condiciones y Observaciones</span>
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-hidden">
                  {/* Lista dinámica de observaciones sin ejemplos ni chips */}
                  <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="asignacion-observacion-input"
                        className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap truncate"
                      >
                        Observaciones de Entrega
                      </label>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                        {observacionesList.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        id="asignacion-observacion-input"
                        type="text"
                        value={observacionInput}
                        onChange={(e) => setObservacionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddObservacion();
                          }
                        }}
                        className="flex-1 h-8 px-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={handleAddObservacion}
                        className="h-8 px-2.5 rounded-xl text-xs font-semibold shrink-0"
                      >
                        Agregar
                      </Button>
                    </div>

                    <div className="flex-1 border border-slate-200/80 dark:border-slate-800 rounded-xl bg-slate-50/40 dark:bg-slate-800/20 p-2 overflow-y-auto min-h-[160px] max-h-[210px]">
                      {observacionesList.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-[11px]">
                          <span>Sin observaciones agregadas</span>
                        </div>
                      ) : (
                        <ul className="space-y-1">
                          {observacionesList.map((obs, idx) => (
                            <li
                              key={`${obs}-${idx}`}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 shadow-2xs"
                            >
                              <span className="break-words flex-1 leading-snug">{obs}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveObservacion(idx)}
                                className="text-slate-400 hover:text-rose-500 shrink-0 p-0.5"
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
          </div>

          {/* ═════════════════════════════════════════════════════════════════════ */}
          {/* PIE DE ACCIÓN FIJO: SWITCH ACTA PDF + VISTA PREVIA + GUARDAR          */}
          {/* ═════════════════════════════════════════════════════════════════════ */}
          <div className="bg-white dark:bg-slate-900 px-5 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
            {/* Switch On/Off para Generar Acta Oficial PDF al Guardar */}
            <button
              type="button"
              role="switch"
              aria-checked={generarPdf}
              onClick={() => setValue('generarPdf', !generarPdf)}
              className="flex items-center gap-2.5 group focus:outline-none"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  generarPdf ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    generarPdf ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </span>
              <span
                className={`text-xs font-semibold transition-colors ${
                  generarPdf
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Generar acta PDF
              </span>
            </button>

            <div className="flex items-center gap-2">
              {previewEquipo && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600" />}
                  onClick={() => {
                    setEquipoParaImprimir(previewEquipo);
                    setIsPrintModalOpen(true);
                  }}
                  className="rounded-xl px-3.5 h-8 text-xs font-semibold text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                >
                  Vista Previa
                </Button>
              )}

              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={<Send className="w-3.5 h-3.5" />}
                isLoading={isSubmitting || updateMutation.isPending}
                className="rounded-xl px-4 h-8 text-xs font-bold shadow-xs"
              >
                {tipoAccion === 'devolver' ? 'Confirmar Devolución' : 'Guardar Asignación'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal de Impresión Oficial de Acta de Asignación y Custodia */}
      <AsignacionPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          if (equipoParaImprimir && !isOpen) {
            handleCloseModal();
          }
        }}
        equipo={previewEquipo}
      />
    </>
  );
}
