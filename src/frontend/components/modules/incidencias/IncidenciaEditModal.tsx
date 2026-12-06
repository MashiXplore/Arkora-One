// src/frontend/components/modules/incidencias/IncidenciaEditModal.tsx
// Modal de edición y resolución de Incidencia TI en 3 columnas compactas (Skill: compact-operational-modals)

'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  updateIncidenciaSchema,
  type UpdateIncidenciaInput,
} from '@/backend/validators/incidencia.validator';
import { useUpdateIncidencia, useEscalarIncidencia } from '@/frontend/hooks/useIncidencias';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Badge, Button, showToast } from '@/frontend/components/ui';
import {
  Laptop,
  User,
  Settings,
  FileText,
  Save,
  CheckCircle2,
  ArrowUpRight,
  UserCheck,
  AlertTriangle,
  X,
} from 'lucide-react';
import type {
  IncidenciaWithRelations,
  SeveridadIncidencia,
  EstadoIncidencia,
} from '@/types/incidencia.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { User as UserType } from '@/types/user.types';

export interface IncidenciaEditModalProps {
  isOpen: boolean;
  incidencia: IncidenciaWithRelations | null;
  onClose: () => void;
}

const severidadLevels: Array<{
  value: SeveridadIncidencia;
  label: string;
  activeClass: string;
  barColor: string;
}> = [
    {
      value: 'baja',
      label: 'Baja',
      activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-2xs',
      barColor: 'bg-emerald-500',
    },
    {
      value: 'media',
      label: 'Media',
      activeClass: 'bg-blue-600 text-white border-blue-600 shadow-2xs',
      barColor: 'bg-blue-500',
    },
    {
      value: 'alta',
      label: 'Alta',
      activeClass: 'bg-amber-500 text-white border-amber-500 shadow-2xs',
      barColor: 'bg-amber-500',
    },
    {
      value: 'critica',
      label: 'Crítica',
      activeClass: 'bg-rose-600 text-white border-rose-600 shadow-2xs',
      barColor: 'bg-rose-500',
    },
  ];

export function IncidenciaEditModal({
  isOpen,
  incidencia,
  onClose,
}: IncidenciaEditModalProps) {
  const updateMutation = useUpdateIncidencia();
  const escalarMutation = useEscalarIncidencia();

  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });
  const { data: usersData } = useUsers({ pageSize: 100 });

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
  } = useForm<UpdateIncidenciaInput>({
    resolver: zodResolver(updateIncidenciaSchema),
  });

  useEffect(() => {
    if (incidencia) {
      reset({
        titulo: incidencia.titulo,
        descripcion: incidencia.descripcion,
        categoria: incidencia.categoria,
        severidad: incidencia.severidad,
        estado: incidencia.estado,
        solucion: incidencia.solucion ?? '',
        funcionario_id: incidencia.funcionario_id ?? null,
        tecnico_id: incidencia.tecnico_id ?? null,
        cerrar: incidencia.estado === 'cerrada' || incidencia.estado === 'resuelta',
      });
    }
  }, [incidencia, reset]);

  const watchedCategoria = watch('categoria');
  const watchedEstado = watch('estado');
  const watchedSeveridad = watch('severidad') ?? 'media';
  const watchedFuncionarioId = watch('funcionario_id');
  const watchedTecnicoId = watch('tecnico_id');
  const watchedCerrar = Boolean(watch('cerrar'));

  const funcionarioOptions = useMemo(
    () => [
      { value: '', label: 'Sin funcionario reportante' },
      ...funcionarios.map((f) => ({ value: f.id, label: f.nombre })),
    ],
    [funcionarios]
  );

  const tecnicoOptions = useMemo(
    () => [
      { value: '', label: 'Sin asignar' },
      ...users.filter((u) => u.isActive).map((u) => ({ value: u.id, label: u.name })),
    ],
    [users]
  );

  const onSubmit = async (data: UpdateIncidenciaInput) => {
    if (!incidencia) return;

    if (data.cerrar && (!data.solucion || data.solucion.trim().length < 3)) {
      showToast.error('Ingrese la solución aplicada para cerrar la incidencia');
      return;
    }

    try {
      const res = await updateMutation.mutateAsync({
        id: incidencia.id,
        data: {
          ...data,
          estado: data.cerrar ? 'cerrada' : data.estado,
        },
      });
      if (res.success) {
        showToast.success('Incidencia actualizada correctamente');
        onClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al actualizar');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error inesperado');
    }
  };

  const handleEscalarAhora = async () => {
    if (!incidencia) return;
    try {
      const res = await escalarMutation.mutateAsync({
        id: incidencia.id,
        payload: {
          id_tecnico: watchedTecnicoId ?? null,
          tipo_servicio: 'reparacion',
        },
      });
      if (res.success && res.data) {
        showToast.success(`Escalada a Orden ${res.data.orden.numero_orden}`);
        onClose();
      } else if (!res.success) {
        showToast.error(res.error?.message ?? 'No se pudo escalar');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al escalar');
    }
  };

  if (!incidencia) return null;

  const sevIdx = severidadLevels.findIndex((l) => l.value === watchedSeveridad);
  const canEscalate =
    !incidencia.orden_id &&
    incidencia.estado !== 'resuelta' &&
    incidencia.estado !== 'cerrada';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="flex flex-col text-xs h-full" noValidate>
        {/* Cabecera directa con icono en badge y botón X sin descripción */}
        <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Editar Incidencia {incidencia.codigo}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-3.5 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
            {/* ══════════ COLUMNA 1: FICHA DE ACTIVO Y ESTADO ACTUAL ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Laptop className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Activo Asociado
                  </span>
                </div>
                <Badge variant="info">{incidencia.codigo}</Badge>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-16 h-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                      {incidencia.equipo.imagen ? (
                        <img
                          src={incidencia.equipo.imagen}
                          alt={incidencia.equipo.numero_etiqueta}
                          className="w-full h-full object-contain p-0.5"
                        />
                      ) : (
                        <Laptop className="w-7 h-7 text-blue-500/80" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <span className="font-mono text-sm font-black text-blue-600 dark:text-blue-400 block">
                        {incidencia.equipo.numero_etiqueta}
                      </span>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                        {incidencia.equipo.tipo_equipo?.nombre} · {incidencia.equipo.marca?.nombre}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        S/N: {incidencia.equipo.numero_serie || 'Sin serie'}
                      </div>
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      Modelo
                    </span>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 break-words leading-snug">
                      {incidencia.equipo.modelo?.nombre}
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Reportado por:</span>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {incidencia.reportado_por.name}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Fecha reporte:</span>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {new Date(incidencia.fecha_reporte).toLocaleDateString('es-BO')}
                    </strong>
                  </div>
                  {incidencia.orden && (
                    <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400">Orden vinculada:</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {incidencia.orden.numero_orden}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ══════════ COLUMNA 2: PARÁMETROS ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Estado y Severidad
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    id="edit-inc-categoria"
                    label="Categoría *"
                    size="sm"
                    searchable={false}
                    clearable={false}
                    value={watchedCategoria ?? 'hardware'}
                    options={[
                      { value: 'hardware', label: 'Hardware' },
                      { value: 'software', label: 'Software' },
                      { value: 'red', label: 'Red / Conectividad' },
                      { value: 'periferico', label: 'Periféricos' },
                      { value: 'usuario', label: 'Usuario / Acceso' },
                      { value: 'otro', label: 'Otros' },
                    ]}
                    onChange={(e) =>
                      setValue('categoria', e.target.value as UpdateIncidenciaInput['categoria'], {
                        shouldValidate: true,
                      })
                    }
                  />

                  <Select
                    id="edit-inc-estado"
                    label="Estado *"
                    size="sm"
                    searchable={false}
                    clearable={false}
                    value={watchedEstado ?? 'abierta'}
                    options={[
                      { value: 'abierta', label: 'Abierta' },
                      { value: 'en_analisis', label: 'En Análisis' },
                      { value: 'escalada_orden', label: 'Escalada a Orden' },
                      { value: 'resuelta', label: 'Resuelta' },
                      { value: 'cerrada', label: 'Cerrada' },
                    ]}
                    onChange={(e) => {
                      const est = e.target.value as EstadoIncidencia;
                      setValue('estado', est, { shouldValidate: true });
                      setValue('cerrar', est === 'cerrada' || est === 'resuelta');
                    }}
                  />
                </div>

                <Select
                  id="edit-inc-funcionario"
                  label="Funcionario Reportante"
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
                />

                <Select
                  id="edit-inc-tecnico"
                  label="Técnico Asignado"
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

                {/* Barra segmentada interactiva de Severidad */}
                <div className="space-y-1.5 pt-0.5">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Nivel de Severidad *
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {severidadLevels.map((lvl) => {
                      const isSelected = watchedSeveridad === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() =>
                            setValue('severidad', lvl.value, { shouldValidate: true })
                          }
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all ${isSelected
                              ? lvl.activeClass
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                    {severidadLevels.map((lvl, idx) => (
                      <div
                        key={lvl.value}
                        className={`flex-1 transition-all duration-300 ${idx <= sevIdx ? severidadLevels[sevIdx]?.barColor : 'bg-transparent'
                          }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ══════════ COLUMNA 3: DETALLE Y SOLUCIÓN ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Detalle y Resolución
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col">
                <Input
                  id="edit-inc-titulo"
                  label="Título *"
                  size="sm"
                  error={errors.titulo?.message}
                  {...register('titulo')}
                />

                <div className="flex-1 flex flex-col space-y-1">
                  <label
                    htmlFor="edit-inc-descripcion"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Descripción del Problema *
                  </label>
                  <textarea
                    id="edit-inc-descripcion"
                    className={`w-full flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none ${watchedCerrar ? 'min-h-[75px]' : 'min-h-[140px]'
                      }`}
                    {...register('descripcion')}
                  />
                </div>

                {watchedCerrar && (
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-inc-solucion"
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Solución Aplicada *
                    </label>
                    <textarea
                      id="edit-inc-solucion"
                      rows={2}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                      {...register('solucion')}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pie compacto */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={watchedCerrar}
                onChange={(e) => {
                  setValue('cerrar', e.target.checked);
                  if (e.target.checked) {
                    setValue('estado', 'cerrada');
                  }
                }}
              />
              <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-checked:bg-emerald-600 rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cerrar incidencia
              </span>
            </label>

            <div className="flex items-center gap-2">
              {canEscalate && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={escalarMutation.isPending}
                  onClick={handleEscalarAhora}
                  leftIcon={<ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />}
                >
                  Escalar a Orden
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSubmitting || updateMutation.isPending}
                leftIcon={<Save className="w-3.5 h-3.5" />}
              >
                Guardar Cambios
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
