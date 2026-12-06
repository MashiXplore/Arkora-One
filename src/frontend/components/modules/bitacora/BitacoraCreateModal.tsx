// src/frontend/components/modules/bitacora/BitacoraCreateModal.tsx
// Modal de registro en Bitácora Técnica en 3 columnas compactas y cero scroll (Skill: compact-operational-modals)

'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createBitacoraSchema,
  type CreateBitacoraInput,
} from '@/backend/validators/bitacora.validator';
import { useCreateBitacora } from '@/frontend/hooks/useBitacora';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import {
  Laptop,
  User,
  Settings,
  FileText,
  Send,
  Tag,
  ArrowRight,
  UserCheck,
  Plus,
  Trash2,
  CheckCircle2,
  Cpu,
  BookOpen,
  X,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { User as UserType } from '@/types/user.types';
import type { TipoEventoBitacora, EstadoBitacora } from '@/types/bitacora.types';

export interface BitacoraCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEquipoId?: number;
  defaultFuncionarioId?: number | null;
  defaultTecnicoId?: number | null;
  defaultTitulo?: string;
}

const defaultEstadoPorFlujo: Record<TipoEventoBitacora, EstadoBitacora> = {
  recepcion_tecnico: 'activo',
  laboratorio: 'en_laboratorio',
  prestamo: 'prestado',
  trasvase_pieza: 'finalizado',
  cambio_repuesto: 'finalizado',
  observacion: 'finalizado',
};

export function BitacoraCreateModal({
  isOpen,
  onClose,
  defaultEquipoId,
  defaultFuncionarioId,
  defaultTecnicoId,
  defaultTitulo,
}: BitacoraCreateModalProps) {
  const createMutation = useCreateBitacora();
  const [observacionesList, setObservacionesList] = useState<string[]>([]);
  const [newObsInput, setNewObsInput] = useState('');

  const { data: equiposData } = useEquipos({ pageSize: 250 });
  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });
  const { data: usersData } = useUsers({ pageSize: 100 });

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

  const users = useMemo(
    () =>
      usersData && 'data' in usersData && Array.isArray(usersData.data)
        ? (usersData.data as UserType[])
        : [],
    [usersData]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateBitacoraInput>({
    resolver: zodResolver(createBitacoraSchema),
    defaultValues: {
      tipo_evento: 'recepcion_tecnico',
      estado: 'activo',
      titulo: '',
      descripcion: '',
      componente: '',
      observaciones: '',
      equipo_id: undefined,
      equipo_destino_id: null,
      funcionario_id: null,
      tecnico_id: null,
      fecha_retorno_estimada: null,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (defaultEquipoId) {
      setValue('equipo_id', defaultEquipoId, { shouldValidate: true });
    }
    if (defaultFuncionarioId !== undefined) {
      setValue('funcionario_id', defaultFuncionarioId ?? null);
    }
    if (defaultTecnicoId !== undefined) {
      setValue('tecnico_id', defaultTecnicoId ?? null);
    }
    if (defaultTitulo) {
      setValue('titulo', defaultTitulo);
    }
  }, [isOpen, defaultEquipoId, defaultFuncionarioId, defaultTecnicoId, defaultTitulo, setValue]);

  const watchedTipoEvento = watch('tipo_evento') ?? 'recepcion_tecnico';
  const watchedEstado = watch('estado') ?? 'activo';
  const watchedEquipoId = watch('equipo_id');
  const watchedEquipoDestinoId = watch('equipo_destino_id');
  const watchedFuncionarioId = watch('funcionario_id');
  const watchedTecnicoId = watch('tecnico_id');
  const watchedFechaRetorno = watch('fecha_retorno_estimada');

  const activeEquipo = useMemo(() => {
    if (!watchedEquipoId) return null;
    return equipos.find((e) => e.id === Number(watchedEquipoId)) || null;
  }, [equipos, watchedEquipoId]);

  const activeEquipoDestino = useMemo(() => {
    if (!watchedEquipoDestinoId) return null;
    return equipos.find((e) => e.id === Number(watchedEquipoDestinoId)) || null;
  }, [equipos, watchedEquipoDestinoId]);

  const activeFuncionario = useMemo(() => {
    if (!watchedFuncionarioId) return null;
    return funcionarios.find((f) => f.id === Number(watchedFuncionarioId)) || null;
  }, [funcionarios, watchedFuncionarioId]);

  // Selectores minimalistas: solo identificador principal
  const equipoOptions = useMemo(
    () => equipos.map((eq) => ({ value: eq.id, label: eq.numero_etiqueta })),
    [equipos]
  );

  const funcionarioOptions = useMemo(
    () => [
      { value: '', label: 'Sin funcionario asociado' },
      ...funcionarios.map((f) => ({ value: f.id, label: f.nombre })),
    ],
    [funcionarios]
  );

  const tecnicoOptions = useMemo(
    () => [
      { value: '', label: 'Sin técnico específico' },
      ...users.filter((u) => u.isActive).map((u) => ({ value: u.id, label: u.name })),
    ],
    [users]
  );

  const handleAddObservacion = () => {
    const val = newObsInput.trim();
    if (!val) return;
    if (observacionesList.includes(val)) {
      showToast.error('Esta observación ya fue agregada');
      return;
    }
    const updated = [...observacionesList, val];
    setObservacionesList(updated);
    setValue('observaciones', updated.join('\n'));
    setNewObsInput('');
  };

  const handleRemoveObservacion = (idx: number) => {
    const updated = observacionesList.filter((_, i) => i !== idx);
    setObservacionesList(updated);
    setValue('observaciones', updated.join('\n'));
  };

  const handleClose = () => {
    reset();
    setObservacionesList([]);
    setNewObsInput('');
    onClose();
  };

  const onSubmit = async (data: CreateBitacoraInput) => {
    try {
      const res = await createMutation.mutateAsync({
        tipo_evento: data.tipo_evento,
        estado: data.estado,
        titulo: data.titulo,
        descripcion: data.descripcion,
        componente: data.componente || null,
        observaciones: observacionesList.length > 0 ? observacionesList.join('\n') : null,
        fecha_retorno_estimada: data.fecha_retorno_estimada ?? null,
        equipo_id: Number(data.equipo_id),
        equipo_destino_id:
          data.tipo_evento === 'trasvase_pieza' ? data.equipo_destino_id ?? null : null,
        funcionario_id: data.funcionario_id ?? null,
        tecnico_id: data.tecnico_id ?? null,
      });

      if (res.success) {
        showToast.success('Movimiento registrado en bitácora');
        handleClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al registrar en bitácora');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error inesperado');
    }
  };

  const isTrasvase = watchedTipoEvento === 'trasvase_pieza';
  const showComponente =
    watchedTipoEvento === 'trasvase_pieza' || watchedTipoEvento === 'cambio_repuesto';
  const showFechaRetorno =
    watchedTipoEvento === 'prestamo' || watchedTipoEvento === 'laboratorio';

  const renderEquipoMiniCard = (eq: EquipoWithRelations | null, etiquetaTitulo: string) =>
    eq ? (
      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase text-slate-400">
            {etiquetaTitulo}
          </span>
          <span className="font-mono text-xs font-black text-blue-600 dark:text-blue-400">
            {eq.numero_etiqueta}
          </span>
        </div>
        <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
          {eq.tipo_equipo?.nombre} · {eq.marca?.nombre}
        </div>
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 break-words leading-snug">
            {eq.modelo?.nombre}
          </p>
          <span className="text-[10px] font-mono text-slate-400">
            S/N: {eq.numero_serie || 'Sin serie'}
          </span>
        </div>
      </div>
    ) : (
      <div className="p-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 flex flex-col items-center justify-center text-center min-h-[96px] text-slate-400">
        <Tag className="w-5 h-5 mb-1 opacity-40" />
        <span className="text-[11px] font-medium text-slate-500">{etiquetaTitulo}</span>
      </div>
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="flex flex-col text-xs h-full" noValidate>
        {/* Cabecera directa con icono en badge y botón X sin descripción */}
        <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Registrar Evento en Bitácora
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-3.5 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
            {/* ══════════ COLUMNA 1: VISTA PREVIA DE ACTIVOS / INVOLUCRADO ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Laptop className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {isTrasvase ? 'Equipos del Trasvase' : 'Equipo e Involucrado'}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                {renderEquipoMiniCard(
                  activeEquipo,
                  isTrasvase ? 'Equipo Origen (Sale pieza)' : 'Equipo Principal'
                )}

                {isTrasvase ? (
                  <>
                    <div className="flex justify-center">
                      <div className="w-6 h-6 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                        <ArrowRight className="w-3.5 h-3.5 rotate-90" />
                      </div>
                    </div>
                    {renderEquipoMiniCard(activeEquipoDestino, 'Equipo Destino (Recibe pieza)')}
                  </>
                ) : activeFuncionario ? (
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs text-slate-900 dark:text-slate-100 break-words leading-snug">
                          {activeFuncionario.nombre}
                        </p>
                        <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {activeFuncionario.cargo?.nombre || 'Funcionario'} ·{' '}
                          {activeFuncionario.agencia?.nombre || 'Agencia'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 flex items-center justify-center gap-2 text-slate-400">
                    <User className="w-4 h-4 opacity-50" />
                    <span className="text-[11px]">Movimiento interno TI</span>
                  </div>
                )}
              </div>
            </div>

            {/* ══════════ COLUMNA 2: FLUJO, EQUIPOS Y RESPONSABLES ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Parámetros del Movimiento
                </span>
              </div>

              <div className="p-3 space-y-2 flex-1">
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    id="bit-tipo"
                    label="Tipo de Flujo *"
                    size="sm"
                    searchable={false}
                    clearable={false}
                    value={watchedTipoEvento}
                    options={[
                      { value: 'recepcion_tecnico', label: 'Recepción a Técnico' },
                      { value: 'laboratorio', label: 'En Laboratorio' },
                      { value: 'prestamo', label: 'Préstamo Temporal' },
                      { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
                      { value: 'cambio_repuesto', label: 'Cambio Repuesto' },
                      { value: 'observacion', label: 'Observación' },
                    ]}
                    onChange={(e) => {
                      const nextTipo = e.target.value as TipoEventoBitacora;
                      setValue('tipo_evento', nextTipo, { shouldValidate: true });
                      setValue('estado', defaultEstadoPorFlujo[nextTipo], { shouldValidate: true });
                      if (nextTipo !== 'trasvase_pieza') {
                        setValue('equipo_destino_id', null);
                      }
                    }}
                  />

                  <Select
                    id="bit-estado"
                    label="Estado *"
                    size="sm"
                    searchable={false}
                    clearable={false}
                    value={watchedEstado}
                    options={[
                      { value: 'activo', label: 'Activo' },
                      { value: 'en_laboratorio', label: 'En Laboratorio' },
                      { value: 'prestado', label: 'Prestado' },
                      { value: 'devuelto', label: 'Devuelto' },
                      { value: 'finalizado', label: 'Finalizado' },
                    ]}
                    onChange={(e) =>
                      setValue('estado', e.target.value as EstadoBitacora, { shouldValidate: true })
                    }
                  />
                </div>

                <Select
                  id="bit-equipo"
                  label={isTrasvase ? 'Equipo Origen *' : 'Equipo TI *'}
                  size="sm"
                  searchable
                  leftIcon={<Laptop className="w-3.5 h-3.5 text-blue-500" />}
                  options={equipoOptions}
                  value={watchedEquipoId || ''}
                  onChange={(e) =>
                    setValue('equipo_id', e.target.value ? Number(e.target.value) : (0 as number), {
                      shouldValidate: true,
                    })
                  }
                  error={errors.equipo_id?.message}
                />

                {isTrasvase && (
                  <Select
                    id="bit-equipo-destino"
                    label="Equipo Destino *"
                    size="sm"
                    searchable
                    leftIcon={<Laptop className="w-3.5 h-3.5 text-emerald-500" />}
                    options={equipoOptions}
                    value={watchedEquipoDestinoId ?? ''}
                    onChange={(e) =>
                      setValue(
                        'equipo_destino_id',
                        e.target.value ? Number(e.target.value) : null,
                        { shouldValidate: true }
                      )
                    }
                    error={errors.equipo_destino_id?.message}
                  />
                )}

                <Select
                  id="bit-tecnico"
                  label="Técnico Responsable / Receptor"
                  size="sm"
                  searchable={false}
                  leftIcon={<UserCheck className="w-3.5 h-3.5 text-emerald-500" />}
                  options={tecnicoOptions}
                  value={watchedTecnicoId ?? ''}
                  onChange={(e) =>
                    setValue('tecnico_id', e.target.value ? Number(e.target.value) : null, {
                      shouldValidate: true,
                    })
                  }
                />

                <Select
                  id="bit-funcionario"
                  label={
                    watchedTipoEvento === 'prestamo'
                      ? 'Funcionario Prestatario *'
                      : 'Funcionario Relacionado'
                  }
                  size="sm"
                  searchable
                  leftIcon={<User className="w-3.5 h-3.5 text-indigo-500" />}
                  options={funcionarioOptions}
                  value={watchedFuncionarioId ?? ''}
                  onChange={(e) =>
                    setValue(
                      'funcionario_id',
                      e.target.value ? Number(e.target.value) : null,
                      { shouldValidate: true }
                    )
                  }
                  error={errors.funcionario_id?.message}
                />

                {showFechaRetorno && (
                  <Input
                    id="bit-fecha-retorno"
                    label="Fecha Estimada de Retorno"
                    type="date"
                    size="sm"
                    value={
                      watchedFechaRetorno instanceof Date
                        ? watchedFechaRetorno.toISOString().split('T')[0]
                        : typeof watchedFechaRetorno === 'string'
                          ? watchedFechaRetorno
                          : ''
                    }
                    onChange={(e) =>
                      setValue(
                        'fecha_retorno_estimada',
                        e.target.value ? new Date(e.target.value) : null
                      )
                    }
                  />
                )}
              </div>
            </div>

            {/* ══════════ COLUMNA 3: DETALLE ESPECÍFICO Y OBSERVACIONES ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Detalle Técnico y Notas
                </span>
              </div>

              <div className="p-3 space-y-2 flex-1 flex flex-col">
                <Input
                  id="bit-titulo"
                  label="Título del Evento *"
                  size="sm"
                  error={errors.titulo?.message}
                  {...register('titulo')}
                />

                {showComponente && (
                  <Input
                    id="bit-componente"
                    label="Pieza / Componente *"
                    size="sm"
                    leftIcon={<Cpu className="w-3.5 h-3.5 text-amber-500" />}
                    error={errors.componente?.message}
                    {...register('componente')}
                  />
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="bit-descripcion"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Descripción Técnica *
                  </label>
                  <textarea
                    id="bit-descripcion"
                    rows={showComponente ? 2 : 3}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                    {...register('descripcion')}
                  />
                  {errors.descripcion?.message && (
                    <span className="text-[10px] font-medium text-red-500">
                      {errors.descripcion.message}
                    </span>
                  )}
                </div>

                {/* Lista dinámica de observaciones */}
                <div className="flex-1 flex flex-col space-y-1.5 pt-0.5">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Observaciones Adicionales
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      autoComplete="off"
                      value={newObsInput}
                      onChange={(e) => setNewObsInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddObservacion();
                        }
                      }}
                      className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddObservacion}
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      Agregar
                    </Button>
                  </div>

                  <div className="flex-1 min-h-[58px] max-h-[82px] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-1.5 space-y-1">
                    {observacionesList.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-[10.5px] text-slate-400">
                        Sin observaciones adicionales
                      </div>
                    ) : (
                      observacionesList.map((obs, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-700 dark:text-slate-200"
                        >
                          <span className="flex items-center gap-1.5 min-w-0 truncate">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className="truncate">{obs}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveObservacion(idx)}
                            className="text-slate-400 hover:text-rose-600 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pie compacto sin botón Cancelar redundante */}
          <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting || createMutation.isPending}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Registrar en Bitácora
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
