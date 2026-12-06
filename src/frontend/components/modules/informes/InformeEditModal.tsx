// src/frontend/components/modules/informes/InformeEditModal.tsx
// Modal operativo compacto en 3 columnas con cero scroll para editar un Informe Técnico
// Cumple con: compact-operational-modals (Reglas 12 y 13 de AGENTS.md)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateInformeSchema, type UpdateInformeInput } from '@/backend/validators/orden.validator';
import { useUpdateInforme } from '@/frontend/hooks/useOrdenes';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import {
  Save,
  FileText,
  Wrench,
  User as UserIcon,
  Monitor,
  Settings,
  Building2,
  Eye,
  Plus,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { InformePrintModal } from './InformePrintModal';
import type { InformeWithRelations, UpdateInformePayload } from '@/types/orden.types';
import type { User } from '@/types/user.types';

export interface InformeEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  informe: InformeWithRelations | null;
}

const DEFAULT_TIPOS_INFORME = [
  'Reparación Grave / Falla de Componentes',
  'Cambio de Piezas / Reemplazo de Hardware',
  'Dictamen de Baja / Obsolescencia Técnica',
  'Mantenimiento Preventivo General',
  'Diagnóstico y Configuración de Software',
];

const CUSTOM_TIPOS_INFORME_KEY = 'arkora_custom_tipos_informe';

export function InformeEditModal({
  isOpen,
  onClose,
  informe,
}: InformeEditModalProps) {
  const updateMutation = useUpdateInforme();
  const { data: usersData } = useUsers({ pageSize: 100 });

  const [customTipos, setCustomTipos] = useState<string[]>([]);
  const [isAddingTipo, setIsAddingTipo] = useState(false);
  const [newTipoText, setNewTipoText] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(CUSTOM_TIPOS_INFORME_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setCustomTipos(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const allTiposInforme = useMemo(() => {
    const merged = Array.from(new Set([...DEFAULT_TIPOS_INFORME, ...customTipos]));
    return merged.map((t) => ({ value: t, label: t }));
  }, [customTipos]);

  const users = useMemo(
    () =>
      usersData && 'data' in usersData && Array.isArray(usersData.data)
        ? (usersData.data as User[])
        : [],
    [usersData]
  );

  // Regla 3.1: Solo nombre en el selector
  const tecnicoOptions = useMemo(
    () =>
      users
        .filter((u) => u.isActive)
        .map((u) => ({
          value: String(u.id),
          label: u.name,
        })),
    [users]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateInformeInput>({
    resolver: zodResolver(updateInformeSchema),
    mode: 'onBlur',
    defaultValues: {
      tipo_informe: DEFAULT_TIPOS_INFORME[0],
      titulo: '',
      diagnostico_final: '',
      solucion_aplicada: '',
      user_id: undefined,
    },
  });

  const selectedTipo = watch('tipo_informe');
  const selectedUserId = watch('user_id');
  const watchedTitulo = watch('titulo');
  const watchedDiagnostico = watch('diagnostico_final');
  const watchedSolucion = watch('solucion_aplicada');

  useEffect(() => {
    if (isOpen && informe) {
      reset({
        tipo_informe: informe.tipo_informe || DEFAULT_TIPOS_INFORME[0],
        titulo: informe.titulo || '',
        diagnostico_final: informe.diagnostico_final || '',
        solucion_aplicada: informe.solucion_aplicada || '',
        user_id: informe.user_id,
      });
      setIsAddingTipo(false);
      setNewTipoText('');
    }
  }, [isOpen, informe, reset]);

  const previewInforme = useMemo<InformeWithRelations | null>(() => {
    if (!informe) return null;
    const selectedUser = users.find((u) => u.id === Number(selectedUserId));
    return {
      ...informe,
      user_id: selectedUser?.id || informe.user_id,
      tipo_informe: selectedTipo || informe.tipo_informe,
      titulo: watchedTitulo || informe.titulo,
      diagnostico_final: watchedDiagnostico || null,
      solucion_aplicada: watchedSolucion || null,
      tecnico: selectedUser
        ? {
            id: selectedUser.id,
            name: selectedUser.name,
            username: selectedUser.username,
            email: selectedUser.email,
          }
        : informe.tecnico,
    };
  }, [informe, users, selectedUserId, selectedTipo, watchedTitulo, watchedDiagnostico, watchedSolucion]);

  if (!informe) return null;

  const selectedOrden = informe.orden;
  const equipo = selectedOrden?.equipo;
  const funcionario = selectedOrden?.funcionario;
  const equipoFoto = equipo?.imagen || null;

  const handleAddCustomTipo = () => {
    const trimmed = newTipoText.trim();
    if (!trimmed) return;
    const updated = Array.from(new Set([...customTipos, trimmed]));
    setCustomTipos(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_TIPOS_INFORME_KEY, JSON.stringify(updated));
    }
    setValue('tipo_informe', trimmed, { shouldValidate: true });
    setNewTipoText('');
    setIsAddingTipo(false);
    showToast.success(`Clasificación "${trimmed}" agregada`);
  };

  const onSubmit = async (data: UpdateInformeInput) => {
    try {
      const payload: UpdateInformePayload = {
        tipo_informe: data.tipo_informe,
        titulo: data.titulo,
        diagnostico_final: data.diagnostico_final || null,
        solucion_aplicada: data.solucion_aplicada || null,
        user_id: data.user_id ? Number(data.user_id) : informe.user_id,
      };

      const res = await updateMutation.mutateAsync({
        id: informe.id,
        data: payload,
      });

      if (res.success) {
        showToast.success('Informe técnico actualizado correctamente');
        onClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al actualizar el informe técnico');
      }
    } catch {
      showToast.error('Error de conexión con el servidor');
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Editar Informe Técnico"
        size="4xl"
        hideHeader={true}
      >
        {/* Cabecera Directa sin Subtítulos (Regla 1.1) */}
        <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/20">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
              Editar Informe Técnico · {selectedOrden?.numero_orden || `#${informe.id}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* ─── COLUMNA 1: ACTIVO TI Y SOLICITANTE ─── */}
            <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
              <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                <Monitor className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Activo TI y Solicitante
                </span>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                {equipo ? (
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-2.5 space-y-2">
                    <div className="grid grid-cols-12 gap-2.5 items-center">
                      <div className="col-span-5 relative aspect-[4/3] rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center overflow-hidden p-1.5 shadow-2xs">
                        {equipoFoto ? (
                          <img
                            src={equipoFoto}
                            alt={equipo.numero_etiqueta}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Monitor className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                        )}
                      </div>

                      <div className="col-span-7 flex flex-col justify-center space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300">
                            {selectedOrden?.numero_orden}
                          </span>
                        </div>

                        <div className="text-sm font-black font-mono text-slate-900 dark:text-white tracking-tight truncate">
                          {equipo.numero_etiqueta}
                        </div>

                        <div className="space-y-0.5 pt-0.5 border-t border-slate-200/60 dark:border-slate-800 text-[11px]">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-slate-400 dark:text-slate-500 shrink-0">Tipo y Marca</span>
                            <span className="font-semibold text-slate-700 dark:text-slate-200 text-right truncate">
                              {[equipo.tipo_equipo?.nombre, equipo.marca?.nombre].filter(Boolean).join(' · ') || '—'}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-slate-400 dark:text-slate-500 shrink-0">Serie</span>
                            <span className="font-mono font-medium text-slate-600 dark:text-slate-400 truncate text-right">
                              {equipo.numero_serie}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bloque Modelo completo sin truncar */}
                    <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-800 flex flex-col gap-0.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Modelo
                      </span>
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-snug break-words">
                        {equipo.modelo?.nombre || '—'}
                      </span>
                    </div>
                  </div>
                ) : null}

                {/* Tarjeta Solicitante */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    <UserIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Solicitante Institucional</span>
                  </div>

                  {funcionario ? (
                    <div className="rounded-xl border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-2.5 flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                        {funcionario.nombre.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5 text-[11px]">
                        <div className="font-bold text-slate-900 dark:text-white leading-snug break-words">
                          {funcionario.nombre}
                        </div>
                        {funcionario.departamento_area && (
                          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 truncate">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{funcionario.departamento_area}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* ─── COLUMNA 2: PARÁMETROS DEL DICTAMEN ─── */}
            <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
              <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                <Settings className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Parámetros del Dictamen
                </span>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <Select
                  label="Técnico Evaluador *"
                  searchable
                  clearable={false}
                  size="sm"
                  options={tecnicoOptions}
                  value={selectedUserId ? String(selectedUserId) : ''}
                  onChange={(e) => setValue('user_id', Number(e.target.value), { shouldValidate: true })}
                  error={errors.user_id?.message}
                />

                {/* Clasificación con Alta Rápida (+) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Clasificación del Informe *
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddingTipo((prev) => !prev)}
                      title="Agregar clasificación"
                      className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200/80 dark:border-blue-800 transition-colors cursor-pointer"
                    >
                      {isAddingTipo ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                    </button>
                  </div>

                  {isAddingTipo ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={newTipoText}
                        onChange={(e) => setNewTipoText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomTipo();
                          }
                        }}
                        className="w-full h-8 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-600 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomTipo}
                        className="h-8 px-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center shrink-0 cursor-pointer"
                        title="Guardar clasificación"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Select
                      clearable={false}
                      size="sm"
                      options={allTiposInforme}
                      value={selectedTipo || ''}
                      onChange={(e) => setValue('tipo_informe', e.target.value, { shouldValidate: true })}
                      error={errors.tipo_informe?.message}
                    />
                  )}
                </div>

                <Input
                  label="Título del Documento *"
                  size="sm"
                  error={errors.titulo?.message}
                  {...register('titulo')}
                />
              </div>
            </div>

            {/* ─── COLUMNA 3: DICTAMEN Y SOLUCIÓN ─── */}
            <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
              <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Dictamen y Solución
                </span>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div className="flex flex-col flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Diagnóstico Técnico Final
                    </label>
                    {errors.diagnostico_final && (
                      <span className="text-[10px] text-rose-500 flex items-center gap-0.5">
                        <AlertCircle className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    className="w-full flex-1 px-2.5 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors resize-none"
                    {...register('diagnostico_final')}
                  />
                </div>

                <div className="flex flex-col flex-1">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Solución Aplicada / Conclusión
                  </label>
                  <textarea
                    rows={4}
                    className="w-full flex-1 px-2.5 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors resize-none"
                    {...register('solucion_aplicada')}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ─── PIE DEL MODAL (Regla 5) ─── */}
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
              onClick={() => setIsPreviewOpen(true)}
            >
              Vista Previa
            </Button>

            <Button
              variant="primary"
              size="sm"
              type="submit"
              isLoading={isSubmitting || updateMutation.isPending}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Guardar Cambios
            </Button>
          </div>
        </form>
      </Modal>

      <InformePrintModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        informe={previewInforme}
      />
    </>
  );
}
