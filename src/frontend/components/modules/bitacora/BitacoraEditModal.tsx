// src/frontend/components/modules/bitacora/BitacoraEditModal.tsx
// Modal de edición y cierre/devolución de evento de Bitácora Técnica (Skill: compact-operational-modals)

'use client';

import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  updateBitacoraSchema,
  type UpdateBitacoraInput,
} from '@/backend/validators/bitacora.validator';
import { useUpdateBitacora } from '@/frontend/hooks/useBitacora';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Badge, Button, showToast } from '@/frontend/components/ui';
import {
  Laptop,
  User,
  Settings,
  FileText,
  Save,
  UserCheck,
  Plus,
  Trash2,
  CheckCircle2,
  Cpu,
  ArrowRight,
  BookOpen,
  X,
} from 'lucide-react';
import type { BitacoraEventoWithRelations, EstadoBitacora } from '@/types/bitacora.types';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { User as UserType } from '@/types/user.types';

export interface BitacoraEditModalProps {
  isOpen: boolean;
  evento: BitacoraEventoWithRelations | null;
  onClose: () => void;
}

export function BitacoraEditModal({ isOpen, evento, onClose }: BitacoraEditModalProps) {
  const updateMutation = useUpdateBitacora();
  const [observacionesList, setObservacionesList] = useState<string[]>([]);
  const [newObsInput, setNewObsInput] = useState('');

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
  } = useForm<UpdateBitacoraInput>({
    resolver: zodResolver(updateBitacoraSchema),
  });

  useEffect(() => {
    if (evento) {
      reset({
        tipo_evento: evento.tipo_evento,
        estado: evento.estado,
        titulo: evento.titulo,
        descripcion: evento.descripcion,
        componente: evento.componente ?? '',
        observaciones: evento.observaciones ?? '',
        funcionario_id: evento.funcionario_id ?? null,
        tecnico_id: evento.tecnico_id ?? null,
        fecha_retorno_estimada: evento.fecha_retorno_estimada
          ? new Date(evento.fecha_retorno_estimada)
          : null,
        marcar_devuelto: evento.estado === 'devuelto',
        marcar_finalizado: evento.estado === 'finalizado',
      });

      if (evento.observaciones) {
        setObservacionesList(
          evento.observaciones
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        );
      } else {
        setObservacionesList([]);
      }
      setNewObsInput('');
    }
  }, [evento, reset]);

  const watchedEstado = watch('estado') ?? 'activo';
  const watchedFuncionarioId = watch('funcionario_id');
  const watchedTecnicoId = watch('tecnico_id');
  const watchedMarcarCerrado = Boolean(watch('marcar_devuelto') || watch('marcar_finalizado'));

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

  const onSubmit = async (data: UpdateBitacoraInput) => {
    if (!evento) return;
    try {
      const res = await updateMutation.mutateAsync({
        id: evento.id,
        data: {
          ...data,
          observaciones: observacionesList.length > 0 ? observacionesList.join('\n') : '',
        },
      });
      if (res.success) {
        showToast.success('Registro de bitácora actualizado');
        onClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al actualizar');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error inesperado');
    }
  };

  if (!evento) return null;

  const isPrestamo = evento.tipo_evento === 'prestamo';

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
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Editar Registro {evento.codigo}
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
            {/* ══════════ COLUMNA 1: RESUMEN DE EQUIPOS ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Laptop className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Activo Involucrado
                  </span>
                </div>
                <Badge variant="info">{evento.codigo}</Badge>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1.5">
                  <span className="font-mono text-sm font-black text-blue-600 dark:text-blue-400 block">
                    {evento.equipo.numero_etiqueta}
                  </span>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                    {evento.equipo.tipo_equipo.nombre} · {evento.equipo.marca.nombre}
                  </div>
                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 break-words leading-snug">
                      {evento.equipo.modelo.nombre}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">
                      S/N: {evento.equipo.numero_serie || 'Sin serie'}
                    </span>
                  </div>
                </div>

                {evento.equipo_destino && (
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      <ArrowRight className="w-3 h-3" />
                      <span>Equipo Destino</span>
                    </div>
                    <span className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-300 block">
                      {evento.equipo_destino.numero_etiqueta}
                    </span>
                    <p className="text-[11px] text-slate-700 dark:text-slate-300 break-words">
                      {evento.equipo_destino.marca.nombre} {evento.equipo_destino.modelo.nombre}
                    </p>
                  </div>
                )}

                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Registrado por:</span>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {evento.registrado_por.name}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Fecha evento:</span>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {new Date(evento.fecha_evento).toLocaleDateString('es-BO')}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* ══════════ COLUMNA 2: ESTADO Y RESPONSABLES ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Seguimiento y Estado
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                <Select
                  id="edit-bit-estado"
                  label="Estado del Evento *"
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
                  onChange={(e) => {
                    const est = e.target.value as EstadoBitacora;
                    setValue('estado', est, { shouldValidate: true });
                    setValue('marcar_devuelto', est === 'devuelto');
                    setValue('marcar_finalizado', est === 'finalizado');
                  }}
                />

                <Select
                  id="edit-bit-tecnico"
                  label="Técnico Responsable"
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
                  id="edit-bit-funcionario"
                  label="Funcionario Relacionado"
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

                <Input
                  id="edit-bit-componente"
                  label="Pieza / Componente"
                  size="sm"
                  leftIcon={<Cpu className="w-3.5 h-3.5 text-amber-500" />}
                  {...register('componente')}
                />
              </div>
            </div>

            {/* ══════════ COLUMNA 3: DETALLE Y OBSERVACIONES ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
              <div className="bg-slate-100/80 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Detalle y Notas
                </span>
              </div>

              <div className="p-3 space-y-2 flex-1 flex flex-col">
                <Input
                  id="edit-bit-titulo"
                  label="Título *"
                  size="sm"
                  error={errors.titulo?.message}
                  {...register('titulo')}
                />

                <div className="space-y-1">
                  <label
                    htmlFor="edit-bit-descripcion"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Descripción Técnica *
                  </label>
                  <textarea
                    id="edit-bit-descripcion"
                    rows={3}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                    {...register('descripcion')}
                  />
                </div>

                <div className="flex-1 flex flex-col space-y-1.5 pt-0.5">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Observaciones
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

          {/* Pie compacto con switch rápido */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={watchedMarcarCerrado}
                onChange={(e) => {
                  if (isPrestamo) {
                    setValue('marcar_devuelto', e.target.checked);
                    setValue('estado', e.target.checked ? 'devuelto' : 'prestado');
                  } else {
                    setValue('marcar_finalizado', e.target.checked);
                    setValue('estado', e.target.checked ? 'finalizado' : 'activo');
                  }
                }}
              />
              <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-checked:bg-emerald-600 rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isPrestamo ? 'Marcar como devuelto' : 'Finalizar movimiento'}
              </span>
            </label>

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
      </form>
    </Modal>
  );
}
