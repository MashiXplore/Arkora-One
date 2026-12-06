// src/frontend/components/modules/incidencias/IncidenciaCreateModal.tsx
// Modal de registro de incidencia TI en 3 columnas compactas y cero scroll (Skill: compact-operational-modals)

'use client';

import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createIncidenciaSchema,
  type CreateIncidenciaInput,
} from '@/backend/validators/incidencia.validator';
import { useCreateIncidencia } from '@/frontend/hooks/useIncidencias';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import {
  AlertTriangle,
  Laptop,
  User,
  Settings,
  FileText,
  Send,
  Tag,
  Building2,
  Briefcase,
  UserCheck,
  CheckCircle2,
  X,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { User as UserType } from '@/types/user.types';
import type { SeveridadIncidencia } from '@/types/incidencia.types';

export interface IncidenciaCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEquipoId?: number;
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

export function IncidenciaCreateModal({
  isOpen,
  onClose,
  defaultEquipoId,
}: IncidenciaCreateModalProps) {
  const createMutation = useCreateIncidencia();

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
  } = useForm<CreateIncidenciaInput>({
    resolver: zodResolver(createIncidenciaSchema),
    defaultValues: {
      categoria: 'hardware',
      severidad: 'media',
      equipo_id: defaultEquipoId || undefined,
      funcionario_id: null,
      tecnico_id: null,
      titulo: '',
      descripcion: '',
      solucion: '',
      cerrar: false,
    },
  });

  const watchedEquipoId = watch('equipo_id');
  const watchedFuncionarioId = watch('funcionario_id');
  const watchedCategoria = watch('categoria');
  const watchedSeveridad = watch('severidad') ?? 'media';
  const watchedTecnicoId = watch('tecnico_id');
  const watchedCerrar = Boolean(watch('cerrar'));

  const activeEquipo = useMemo(() => {
    if (!watchedEquipoId) return null;
    return equipos.find((e) => e.id === Number(watchedEquipoId)) || null;
  }, [equipos, watchedEquipoId]);

  const activeFuncionario = useMemo(() => {
    if (!watchedFuncionarioId) return null;
    return funcionarios.find((f) => f.id === Number(watchedFuncionarioId)) || null;
  }, [funcionarios, watchedFuncionarioId]);

  // Selectores minimalistas (dato único: solo etiqueta / solo nombre)
  const equipoOptions = useMemo(
    () => equipos.map((eq) => ({ value: eq.id, label: eq.numero_etiqueta })),
    [equipos]
  );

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

  const categoriaOptions = [
    { value: 'hardware', label: 'Hardware' },
    { value: 'software', label: 'Software' },
    { value: 'red', label: 'Red / Conectividad' },
    { value: 'periferico', label: 'Periféricos' },
    { value: 'usuario', label: 'Usuario / Acceso' },
    { value: 'otro', label: 'Otros' },
  ];

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data: CreateIncidenciaInput) => {
    if (data.cerrar && (!data.solucion || data.solucion.trim().length < 3)) {
      showToast.error('Ingrese la solución aplicada para cerrar la incidencia');
      return;
    }

    try {
      const res = await createMutation.mutateAsync({
        titulo: data.titulo,
        descripcion: data.descripcion,
        categoria: data.categoria,
        severidad: data.severidad,
        equipo_id: Number(data.equipo_id),
        funcionario_id: data.funcionario_id ?? null,
        tecnico_id: data.tecnico_id ?? null,
        solucion: data.cerrar ? data.solucion : null,
        cerrar: Boolean(data.cerrar),
      });

      if (res.success) {
        showToast.success('Incidencia registrada exitosamente');
        handleClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al registrar la incidencia');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error inesperado');
    }
  };

  const sevIdx = severidadLevels.findIndex((l) => l.value === watchedSeveridad);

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
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Nueva Incidencia TI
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
            {/* ══════════ COLUMNA 1: ACTIVO TI Y REPORTANTE ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Laptop className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Activo y Reportante
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                {/* Vista previa del equipo */}
                {activeEquipo ? (
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-16 h-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                        {activeEquipo.imagen ? (
                          <img
                            src={activeEquipo.imagen}
                            alt={activeEquipo.numero_etiqueta}
                            className="w-full h-full object-contain p-0.5"
                          />
                        ) : (
                          <Laptop className="w-7 h-7 text-blue-500/80" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="font-mono text-sm font-black text-blue-600 dark:text-blue-400 block">
                          {activeEquipo.numero_etiqueta}
                        </span>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                          {activeEquipo.tipo_equipo?.nombre} · {activeEquipo.marca?.nombre}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          S/N: {activeEquipo.numero_serie || 'Sin serie'}
                        </div>
                      </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Modelo
                      </span>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 break-words leading-snug">
                        {activeEquipo.modelo?.nombre}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 flex flex-col items-center justify-center text-center min-h-[115px] text-slate-400">
                    <Tag className="w-6 h-6 mb-1 opacity-40" />
                    <span className="text-xs font-medium text-slate-500">Sin equipo seleccionado</span>
                  </div>
                )}

                {/* Vista previa del reportante */}
                {activeFuncionario ? (
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs text-slate-900 dark:text-slate-100 break-words leading-snug">
                          {activeFuncionario.nombre}
                        </p>
                        <div className="flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                          <Briefcase className="w-3 h-3 shrink-0" />
                          <span className="break-words">{activeFuncionario.cargo?.nombre || 'Funcionario'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <Building2 className="w-3 h-3 shrink-0 text-slate-400" />
                      <span className="break-words">{activeFuncionario.agencia?.nombre || 'Agencia Institucional'}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 flex items-center justify-center gap-2 text-slate-400">
                    <User className="w-4 h-4 opacity-50" />
                    <span className="text-[11px]">Sin reportante seleccionado</span>
                  </div>
                )}
              </div>
            </div>

            {/* ══════════ COLUMNA 2: PARÁMETROS OPERATIVOS ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Clasificación y Asignación
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                <Select
                  id="inc-equipo"
                  label="Equipo TI *"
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

                <Select
                  id="inc-funcionario"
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
                  error={errors.funcionario_id?.message}
                />

                <div className="grid grid-cols-2 gap-2">
                  <Select
                    id="inc-categoria"
                    label="Categoría *"
                    size="sm"
                    searchable={false}
                    clearable={false}
                    options={categoriaOptions}
                    value={watchedCategoria}
                    onChange={(e) =>
                      setValue('categoria', e.target.value as CreateIncidenciaInput['categoria'], {
                        shouldValidate: true,
                      })
                    }
                  />

                  <Select
                    id="inc-tecnico"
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
                </div>

                {/* Barra segmentada interactiva de Severidad */}
                <div className="space-y-1.5 pt-1">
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

            {/* ══════════ COLUMNA 3: DETALLE Y RESOLUCIÓN INMEDIATA ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Detalle de Incidencia
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col">
                <Input
                  id="inc-titulo"
                  label="Título *"
                  size="sm"
                  error={errors.titulo?.message}
                  {...register('titulo')}
                />

                <div className="flex-1 flex flex-col space-y-1">
                  <label
                    htmlFor="inc-descripcion"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Descripción del Problema *
                  </label>
                  <textarea
                    id="inc-descripcion"
                    className={`w-full flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none ${watchedCerrar ? 'min-h-[82px]' : 'min-h-[145px]'
                      }`}
                    {...register('descripcion')}
                  />
                  {errors.descripcion?.message && (
                    <span className="text-[10px] font-medium text-red-500">
                      {errors.descripcion.message}
                    </span>
                  )}
                </div>

                {watchedCerrar && (
                  <div className="space-y-1 animate-fadeIn">
                    <label
                      htmlFor="inc-solucion"
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Solución Aplicada *
                    </label>
                    <textarea
                      id="inc-solucion"
                      rows={2}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                      {...register('solucion')}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pie compacto: Switch de cierre directo a la izquierda, botón acción a la derecha */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={watchedCerrar}
                onChange={(e) => setValue('cerrar', e.target.checked)}
              />
              <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-checked:bg-emerald-600 rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cerrar incidencia en el acto
              </span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting || createMutation.isPending}
              leftIcon={watchedCerrar ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
            >
              {watchedCerrar ? 'Registrar y Cerrar' : 'Crear Incidencia'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
