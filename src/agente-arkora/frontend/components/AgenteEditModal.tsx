// src/agente-arkora/frontend/components/AgenteEditModal.tsx
// Modal de edición de Agente Arkora Personalizado cumpliendo estrictamente AGENTS.md (Regla 6, 12 y 13)
// - Estructura en 3 columnas amplias (size="4xl")
// - Política Cero Scroll: Todo visible de un solo vistazo
// - Solo identificador único en selectores y cabecera directa con badge y botón X

'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Input, Select, Button, Badge, showToast } from '@/frontend/components/ui';
import {
  createAgentePerfilSchema,
  type CreateAgentePerfilInput,
} from '../../validators/agente-arkora.validator';
import { useUpdateAgentePerfil } from '../hooks/useAgenteArkora';
import {
  Plus,
  Trash2,
  Cpu,
  ShieldCheck,
  Server,
  Network,
  CheckCircle2,
  X,
  Save,
  Lock,
} from 'lucide-react';
import type {
  AgentePerfilEntity,
  PuntoDistribucionEntity,
  ReglaSoftwareItem,
} from '../../types/agente-arkora.types';

export interface AgenteEditModalProps {
  isOpen: boolean;
  perfil: AgentePerfilEntity | null;
  onClose: () => void;
  nodos: PuntoDistribucionEntity[];
}

export function AgenteEditModal({ isOpen, perfil, onClose, nodos }: AgenteEditModalProps) {
  const updateMutation = useUpdateAgentePerfil();

  const [reglasList, setReglasList] = useState<ReglaSoftwareItem[]>([]);
  const [swNombre, setSwNombre] = useState('');
  const [swVersion, setSwVersion] = useState('1.0');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateAgentePerfilInput>({
    resolver: zodResolver(createAgentePerfilSchema),
  });

  useEffect(() => {
    if (perfil) {
      reset({
        nombre: perfil.nombre,
        descripcion: perfil.descripcion ?? '',
        version: perfil.version,
        punto_distribucion_id: perfil.punto_distribucion_id,
        fallback_principal: perfil.fallback_principal,
        intervalo_escaneo_min: perfil.intervalo_escaneo_min,
        limite_ram_mb: perfil.limite_ram_mb,
        scan_hardware: perfil.scan_hardware,
        scan_discos: perfil.scan_discos,
        scan_software: perfil.scan_software,
        scan_red: perfil.scan_red,
        habilitar_systray: perfil.habilitar_systray,
        habilitar_panel_tecnico: perfil.habilitar_panel_tecnico,
        pin_tecnico: perfil.pin_tecnico,
        reglas_software: perfil.reglas_software || '[]',
        estado: perfil.estado,
      });

      try {
        const parsed = JSON.parse(perfil.reglas_software || '[]');
        setReglasList(Array.isArray(parsed) ? parsed : []);
      } catch {
        setReglasList([]);
      }
    }
  }, [perfil, reset]);

  const handleAddRegla = () => {
    const cleanName = swNombre.trim();
    const cleanVer = swVersion.trim() || '1.0';
    if (!cleanName) return;

    if (reglasList.some((r) => r.nombre.toLowerCase() === cleanName.toLowerCase())) {
      showToast.error('Este software ya fue agregado a las reglas');
      return;
    }

    setReglasList((prev) => [
      ...prev,
      {
        nombre: cleanName,
        version_minima: cleanVer,
        obligatorio: true,
        accion_incumple: 'instalar_distribuidor',
      },
    ]);
    setSwNombre('');
    setSwVersion('1.0');
  };

  const handleRemoveRegla = (idx: number) => {
    setReglasList((prev) => prev.filter((_, i) => i !== idx));
  };

  const onInvalid = (fieldErrors: unknown) => {
    const errorEntries = Object.values(
      fieldErrors as Record<string, { message?: string }>
    );
    if (errorEntries.length > 0 && errorEntries[0]?.message) {
      showToast.error(errorEntries[0].message);
    }
  };

  const onSubmit = async (data: CreateAgentePerfilInput) => {
    if (!perfil) return;
    const res = await updateMutation.mutateAsync({
      id: perfil.id,
      data: {
        ...data,
        reglas_software: JSON.stringify(reglasList),
      },
    });
    if (res?.success) {
      showToast.success('Configuración del Agente actualizada correctamente');
      onClose();
    } else {
      showToast.error(res?.error?.message || 'Error al actualizar el agente');
    }
  };

  const nodoOptions = nodos.map((n) => ({
    value: String(n.id),
    label: n.nombre,
  }));

  if (!perfil) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form
        id="agente-edit-form"
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        autoComplete="off"
        className="flex flex-col text-xs h-full"
        noValidate
      >
        {/* Cabecera directa con icono en badge y botón X sin descripción */}
        <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Cpu className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Editar Agente Arkora
              </h3>
              <Badge variant="info" size="sm">
                Token: {perfil.token_agente.slice(0, 10)}...
              </Badge>
            </div>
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
            {/* Columna 1 */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <Server className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>1. Identidad y Punto Distribuidor</span>
                </div>

                <Input
                  label="Nombre del Agente *"
                  size="sm"
                  error={errors.nombre?.message}
                  {...register('nombre')}
                />

                <div>
                  <Select
                    label="Punto de Distribución LAN *"
                    size="sm"
                    searchable
                    clearable={false}
                    options={nodoOptions}
                    value={watch('punto_distribucion_id')}
                    error={errors.punto_distribucion_id?.message}
                    onChange={(e) => {
                      setValue('punto_distribucion_id', Number(e.target.value), {
                        shouldValidate: true,
                      });
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <Input label="Versión" size="sm" {...register('version')} />
                  <Input
                    label="Límite RAM (MB)"
                    size="sm"
                    type="number"
                    {...register('limite_ram_mb')}
                  />
                  <Input
                    label="Escaneo (min)"
                    size="sm"
                    type="number"
                    {...register('intervalo_escaneo_min')}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    label="PIN Técnico"
                    size="sm"
                    type="password"
                    {...register('pin_tecnico')}
                  />
                  <div className="flex flex-col justify-end pb-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                        {...register('fallback_principal')}
                      />
                      Failover a Central
                    </label>
                  </div>
                </div>
              </div>

              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Network className="w-3.5 h-3.5 text-indigo-500" />
                  Módulos de Auditoría Activos
                </span>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 accent-blue-600" {...register('scan_hardware')} />
                    Hardware
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 accent-blue-600" {...register('scan_discos')} />
                    Discos / SMART
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 accent-blue-600" {...register('scan_software')} />
                    Software
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 accent-blue-600" {...register('scan_red')} />
                    Red Local
                  </label>
                </div>
              </div>
            </div>

            {/* Columna 2 */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>2. Políticas de Seguridad</span>
                </div>

                <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-blue-500/50 cursor-pointer transition-colors">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <Cpu className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                    Icono en Bandeja del Sistema (Systray)
                  </span>
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    {...register('habilitar_systray')}
                  />
                </label>

                <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-blue-500/50 cursor-pointer transition-colors">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <Lock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    Habilitar Panel Técnico Local
                  </span>
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    {...register('habilitar_panel_tecnico')}
                  />
                </label>

                <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-blue-500/50 cursor-pointer transition-colors">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    Estado Operativo Activo
                  </span>
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    {...register('estado')}
                  />
                </label>
              </div>
            </div>

            {/* Columna 3 */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>3. Versiones Requeridas</span>
                  </div>
                  <Badge variant="success" size="sm">
                    {reglasList.length} activas
                  </Badge>
                </div>

                <div className="flex items-end gap-1.5">
                  <div className="flex-1">
                    <Input
                      label="Software"
                      size="sm"
                      value={swNombre}
                      onChange={(e) => setSwNombre(e.target.value)}
                    />
                  </div>
                  <div className="w-16">
                    <Input
                      label="vMín."
                      size="sm"
                      value={swVersion}
                      onChange={(e) => setSwVersion(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddRegla}
                    className="h-8 w-8 p-0 shrink-0 flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="h-36 overflow-y-auto pr-1 space-y-1 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 bg-white dark:bg-slate-900">
                  {reglasList.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center text-slate-400 text-[11px]">
                      Sin reglas configuradas
                    </div>
                  ) : (
                    reglasList.map((regla, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/50 text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="font-semibold text-slate-800 dark:text-slate-100 truncate text-[11px]">
                            {regla.nombre}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Badge variant="info" size="sm">
                            &ge; {regla.version_minima}
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveRegla(idx)}
                            className="text-slate-400 hover:text-rose-500 p-0.5 h-auto w-auto rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Pie compacto sin botón Cancelar redundante */}
          <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="agente-edit-form"
              leftIcon={<Save className="w-3.5 h-3.5" />}
              isLoading={isSubmitting || updateMutation.isPending}
            >
              Guardar Cambios
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
