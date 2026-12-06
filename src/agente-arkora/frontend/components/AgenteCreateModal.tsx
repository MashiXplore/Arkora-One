// src/agente-arkora/frontend/components/AgenteCreateModal.tsx
// Modal de creación de Agente Arkora Personalizado cumpliendo estrictamente AGENTS.md (Regla 6, 12 y 13)
// - Estructura en 3 columnas amplias (size="4xl")
// - Política Estricta Cero Scroll (No-Scroll Policy): Todo visible de un solo vistazo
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
import { useCreateAgentePerfil } from '../hooks/useAgenteArkora';
import {
  Plus,
  Trash2,
  Cpu,
  ShieldCheck,
  Server,
  HardDrive,
  Network,
  MonitorSmartphone,
  CheckCircle2,
  X,
  Send,
  Lock,
} from 'lucide-react';
import type { PuntoDistribucionEntity, ReglaSoftwareItem } from '../../types/agente-arkora.types';

export interface AgenteCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodos: PuntoDistribucionEntity[];
}

export function AgenteCreateModal({ isOpen, onClose, nodos }: AgenteCreateModalProps) {
  const createMutation = useCreateAgentePerfil();

  const [reglasList, setReglasList] = useState<ReglaSoftwareItem[]>([]);
  const [swNombre, setSwNombre] = useState('');
  const [swVersion, setSwVersion] = useState('1.0');
  const [swAccion, setSwAccion] = useState<'instalar_distribuidor' | 'alerta'>(
    'instalar_distribuidor'
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateAgentePerfilInput>({
    resolver: zodResolver(createAgentePerfilSchema),
    defaultValues: {
      nombre: '',
      descripcion: '',
      version: '1.0.0',
      punto_distribucion_id: nodos[0]?.id ?? 1,
      fallback_principal: true,
      intervalo_escaneo_min: 60,
      limite_ram_mb: 12,
      scan_hardware: true,
      scan_discos: true,
      scan_software: true,
      scan_red: true,
      habilitar_systray: true,
      habilitar_panel_tecnico: true,
      pin_tecnico: '2026',
      reglas_software: '[]',
      estado: true,
    },
  });

  useEffect(() => {
    if (isOpen && nodos.length > 0) {
      const current = watch('punto_distribucion_id');
      if (!current || Number(current) === 0) {
        setValue('punto_distribucion_id', nodos[0].id);
      }
    }
  }, [isOpen, nodos, setValue, watch]);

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
        accion_incumple: swAccion,
      },
    ]);
    setSwNombre('');
    setSwVersion('1.0');
  };

  const handleRemoveRegla = (idx: number) => {
    setReglasList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleClose = () => {
    reset();
    setReglasList([]);
    setSwNombre('');
    setSwVersion('1.0');
    onClose();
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
    const payload: CreateAgentePerfilInput = {
      ...data,
      reglas_software: JSON.stringify(reglasList),
    };
    const res = await createMutation.mutateAsync(payload);
    if (res?.success) {
      showToast.success('Agente configurado y listo para descargar');
      handleClose();
    } else {
      showToast.error(res?.error?.message || 'Error al guardar el perfil del agente');
    }
  };

  const nodoOptions = nodos.map((n) => ({
    value: String(n.id),
    label: n.nombre,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form
        id="agente-create-form"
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
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Nuevo Agente Arkora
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
          {/* Contenedor de 3 Columnas Amplias Cero Scroll */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
            {/* ══════════ COLUMNA 1: IDENTIDAD Y NODO DISTRIBUIDOR ══════════ */}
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

                {/* Fila compacta: Versión, RAM, Escaneo */}
                <div className="grid grid-cols-3 gap-1.5">
                  <Input
                    label="Versión"
                    size="sm"
                    {...register('version')}
                  />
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

                {/* PIN Técnico */}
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

              {/* Fila inferior: Módulos de escaneo */}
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

            {/* ══════════ COLUMNA 2: SEGURIDAD, AUDITORÍA Y COMPORTAMIENTO ══════════ */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>2. Políticas de Seguridad y Tray</span>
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

            {/* ══════════ COLUMNA 3: REGLAS DE VERSIONES DE SOFTWARE ══════════ */}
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

                {/* Formulario compacto de una sola fila para agregar regla */}
                <div className="flex items-end gap-1.5">
                  <div className="flex-1">
                    <Input
                      label="Software"
                      size="sm"
                      value={swNombre}
                      onChange={(e) => setSwNombre(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddRegla();
                        }
                      }}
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
                    onClick={() => handleAddRegla()}
                    className="h-8 w-8 p-0 shrink-0 flex items-center justify-center"
                    title="Agregar regla"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {/* Botones de acción si no cumple */}
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 text-[10px]">Si falta:</span>
                  <Button
                    type="button"
                    variant={swAccion === 'instalar_distribuidor' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setSwAccion('instalar_distribuidor')}
                    className="text-[10px] px-2 py-0.5 h-auto rounded-md"
                  >
                    Instalar desde Nodo
                  </Button>
                  <Button
                    type="button"
                    variant={swAccion === 'alerta' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setSwAccion('alerta')}
                    className="text-[10px] px-2 py-0.5 h-auto rounded-md"
                  >
                    Solo Alerta
                  </Button>
                </div>

                {/* Lista dinámica estructurada de Reglas */}
                <div className="h-36 overflow-y-auto pr-1 space-y-1 border border-slate-200 dark:border-slate-700 rounded-lg p-1 bg-white dark:bg-slate-900">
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
                            title="Eliminar regla"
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
              form="agente-create-form"
              leftIcon={<Send className="w-3.5 h-3.5" />}
              isLoading={isSubmitting || createMutation.isPending}
            >
              Guardar y Generar Agente
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
