// src/agente-arkora/frontend/components/PaqueteDistribucionModal.tsx
// Modal en 3 columnas amplias (size="4xl") con política Cero Scroll (Regla 12 y 13 de AGENTS.md)
// Col 1: Datos de la Aplicación | Col 2: Parámetros del Instalador LAN | Col 3: Autocompletado de Paquetes 1-Clic

'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import {
  createPaqueteDistribucionSchema,
  type CreatePaqueteDistribucionInput,
} from '../../validators/agente-arkora.validator';
import { useCreatePaqueteDistribucion } from '../hooks/useAgenteArkora';
import { Package, Terminal, Sparkles, X, Send } from 'lucide-react';
import type { PuntoDistribucionEntity } from '../../types/agente-arkora.types';

export interface PaqueteDistribucionModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodos: PuntoDistribucionEntity[];
}

const QUICK_PACKAGES = [
  {
    nombre: 'ESET Endpoint Security Corporativo',
    version: '11.0.2044.0',
    editor: 'ESET',
    nombre_archivo: 'eset_endpoint_x64.msi',
    tamano_mb: 58.4,
    comando_instalacion: 'msiexec /i eset_endpoint_x64.msi /qn /norestart',
    descripcion: 'Antivirus institucional preconfigurado para agencias',
  },
  {
    nombre: 'Google Chrome Enterprise x64',
    version: '124.0.6367.119',
    editor: 'Google LLC',
    nombre_archivo: 'GoogleChromeStandaloneEnterprise64.msi',
    tamano_mb: 94.2,
    comando_instalacion: 'msiexec /i GoogleChromeStandaloneEnterprise64.msi /qn',
    descripcion: 'Navegador corporativo para intranet y banca',
  },
  {
    nombre: 'Adobe Acrobat Reader DC',
    version: '24.002.20857',
    editor: 'Adobe Inc.',
    nombre_archivo: 'AcroRdrDC_x64.exe',
    tamano_mb: 165.0,
    comando_instalacion: '/sAll /rs /rps /msi /norestart /quiet',
    descripcion: 'Lector oficial de PDFs bancarios y normativos',
  },
];

export function PaqueteDistribucionModal({
  isOpen,
  onClose,
  nodos,
}: PaqueteDistribucionModalProps) {
  const createMutation = useCreatePaqueteDistribucion();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePaqueteDistribucionInput>({
    resolver: zodResolver(createPaqueteDistribucionSchema),
    defaultValues: {
      nombre: '',
      version: '1.0.0',
      editor: '',
      nombre_archivo: '',
      tamano_mb: 50.0,
      comando_instalacion: '',
      descripcion: '',
      punto_distribucion_id: nodos[0]?.id ?? null,
      tipo_despliegue: 'catalogo',
    },
  });

  useEffect(() => {
    if (isOpen && nodos.length > 0) {
      const currentId = watch('punto_distribucion_id');
      if (!currentId) {
        setValue('punto_distribucion_id', nodos[0].id);
      }
    }
  }, [isOpen, nodos, setValue, watch]);

  const applyPreset = (preset: (typeof QUICK_PACKAGES)[number]) => {
    setValue('nombre', preset.nombre);
    setValue('version', preset.version);
    setValue('editor', preset.editor);
    setValue('nombre_archivo', preset.nombre_archivo);
    setValue('tamano_mb', preset.tamano_mb);
    setValue('comando_instalacion', preset.comando_instalacion);
    setValue('descripcion', preset.descripcion);
  };

  const handleClose = () => {
    reset();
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

  const onSubmit = async (data: CreatePaqueteDistribucionInput) => {
    const res = await createMutation.mutateAsync(data);
    if (res?.success) {
      showToast.success('Paquete publicado en el Punto de Distribución');
      handleClose();
    } else {
      showToast.error(res?.error?.message || 'Error al registrar el paquete');
    }
  };

  const nodoOptions = nodos.map((n) => ({
    value: String(n.id),
    label: n.nombre,
  }));

  const despliegueOptions = [
    { value: 'catalogo', label: 'Disponible en Panel del Agente (1 Clic)' },
    { value: 'obligatorio', label: 'Obligatorio (Instalación Automática por Regla)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form
        id="paquete-distribucion-form"
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        autoComplete="off"
        className="flex flex-col text-xs h-full"
        noValidate
      >
        {/* Cabecera directa con icono en badge y botón X sin descripción */}
        <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Package className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Agregar Paquete al Punto de Distribución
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
            {/* Columna 1: Datos de la Aplicación */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                <Package className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>1. Datos de la Aplicación</span>
              </div>

              <Input
                label="Nombre del Paquete / Software *"
                size="sm"
                error={errors.nombre?.message}
                {...register('nombre')}
              />

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Versión *"
                  size="sm"
                  error={errors.version?.message}
                  {...register('version')}
                />
                <Input label="Fabricante" size="sm" {...register('editor')} />
              </div>
            </div>

            {/* Columna 2: Archivo e Instalación Silenciosa */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>2. Archivo y Modo Silencioso</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <Input
                    label="Archivo Instalador *"
                    size="sm"
                    error={errors.nombre_archivo?.message}
                    {...register('nombre_archivo')}
                  />
                </div>
                <Input
                  label="Peso (MB)"
                  size="sm"
                  type="number"
                  step="0.1"
                  {...register('tamano_mb')}
                />
              </div>

              <Input
                label="Comando Silencioso"
                size="sm"
                {...register('comando_instalacion')}
              />

              <div>
                <Select
                  label="Punto de Distribución Destino"
                  size="sm"
                  searchable
                  options={nodoOptions}
                  value={
                    watch('punto_distribucion_id') !== null &&
                      watch('punto_distribucion_id') !== undefined
                      ? String(watch('punto_distribucion_id'))
                      : ''
                  }
                  onChange={(e) =>
                    setValue(
                      'punto_distribucion_id',
                      e.target.value ? Number(e.target.value) : null,
                      { shouldValidate: true }
                    )
                  }
                />
              </div>

              <div>
                <Select
                  label="Modo de Despliegue"
                  size="sm"
                  options={despliegueOptions}
                  value={watch('tipo_despliegue')}
                  onChange={(e) =>
                    setValue('tipo_despliegue', e.target.value as 'obligatorio' | 'catalogo', {
                      shouldValidate: true,
                    })
                  }
                />
              </div>
            </div>

            {/* Columna 3: Autocompletado de 1 Clic */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>3. Autocompletar Paquete</span>
                </div>

                <div className="space-y-1">
                  {QUICK_PACKAGES.map((pkg) => (
                    <Button
                      key={pkg.nombre}
                      type="button"
                      variant="outline"
                      onClick={() => applyPreset(pkg)}
                      className="w-full justify-between items-center text-left p-2 h-auto rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-blue-500"
                    >
                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate text-[11px]">
                            {pkg.nombre}
                          </span>
                          <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400 font-bold shrink-0">
                            v{pkg.version}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate text-left">
                          {pkg.nombre_archivo} ({pkg.tamano_mb} MB)
                        </div>
                      </div>
                    </Button>
                  ))}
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
              form="paquete-distribucion-form"
              leftIcon={<Send className="w-3.5 h-3.5" />}
              isLoading={isSubmitting || createMutation.isPending}
            >
              Publicar Paquete
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
