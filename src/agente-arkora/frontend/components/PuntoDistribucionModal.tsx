// src/agente-arkora/frontend/components/PuntoDistribucionModal.tsx
// Modal compacto Cero Scroll (Regla 12 y 13 de AGENTS.md) sin descripciones innecesarias

'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import {
  createPuntoDistribucionSchema,
  type CreatePuntoDistribucionInput,
} from '../../validators/agente-arkora.validator';
import { useCreatePuntoDistribucion } from '../hooks/useAgenteArkora';
import { useAgencias } from '@/frontend/hooks/useFuncionarios';
import { Building2, Network, X, Send } from 'lucide-react';

export interface PuntoDistribucionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PuntoDistribucionModal({ isOpen, onClose }: PuntoDistribucionModalProps) {
  const createMutation = useCreatePuntoDistribucion();
  const { data: agenciasData } = useAgencias();

  const agencias =
    agenciasData &&
      'success' in agenciasData &&
      agenciasData.success &&
      Array.isArray(agenciasData.data)
      ? agenciasData.data
      : [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePuntoDistribucionInput>({
    resolver: zodResolver(createPuntoDistribucionSchema),
    defaultValues: {
      nombre: '',
      codigo: 'DP-AGENCIA-02',
      tipo: 'agencia',
      agenciaId: null,
      url_host: '10.20.2.10',
      puerto: 7480,
      intervalo_sync_min: 15,
      max_lote_equipos: 15,
      limite_ram_mb: 512,
    },
  });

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

  const onSubmit = async (data: CreatePuntoDistribucionInput) => {
    const res = await createMutation.mutateAsync(data);
    if (res?.success) {
      showToast.success('Punto de distribución creado correctamente');
      handleClose();
    } else {
      showToast.error(res?.error?.message || 'Error al guardar el punto de distribución');
    }
  };

  const agenciaOptions = [
    { value: '', label: 'Sin Agencia Asignada' },
    ...agencias.map((ag) => ({
      value: String(ag.id),
      label: ag.nombre,
    })),
  ];

  const tipoOptions = [
    { value: 'agencia', label: 'Nodo de Agencia (LAN)' },
    { value: 'pruebas', label: 'Nodo de Pruebas' },
    { value: 'principal', label: 'Nodo Principal' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="2xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form
        id="punto-distribucion-form"
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        autoComplete="off"
        className="flex flex-col text-xs h-full"
        noValidate
      >
        {/* Cabecera directa con icono en badge y botón X sin descripción */}
        <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 border border-violet-200/80 dark:border-violet-800/60 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
              <Building2 className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              Nuevo Punto de Distribución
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
            {/* Columna 1: Identificación y Agencia */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                <span>1. Identidad del Nodo</span>
              </div>

              <Input
                label="Nombre del Nodo *"
                size="sm"
                error={errors.nombre?.message}
                {...register('nombre')}
              />

              <Input
                label="Código Identificador *"
                size="sm"
                error={errors.codigo?.message}
                {...register('codigo')}
              />

              <div>
                <Select
                  label="Tipo de Punto de Distribución"
                  size="sm"
                  options={tipoOptions}
                  value={watch('tipo')}
                  onChange={(e) =>
                    setValue('tipo', e.target.value as 'principal' | 'pruebas' | 'agencia', {
                      shouldValidate: true,
                    })
                  }
                />
              </div>

              <div>
                <Select
                  label="Agencia Asignada"
                  size="sm"
                  searchable
                  options={agenciaOptions}
                  value={
                    watch('agenciaId') !== null && watch('agenciaId') !== undefined
                      ? String(watch('agenciaId'))
                      : ''
                  }
                  onChange={(e) =>
                    setValue('agenciaId', e.target.value ? Number(e.target.value) : null, {
                      shouldValidate: true,
                    })
                  }
                />
              </div>
            </div>

            {/* Columna 2: Red Local LAN y Sincronización */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                <Network className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>2. Red Local (LAN) y Puerto</span>
              </div>

              <Input
                label="IP o Host Local *"
                size="sm"
                error={errors.url_host?.message}
                {...register('url_host')}
              />

              <div className="grid grid-cols-2 gap-2">
                <Input label="Puerto LAN" size="sm" type="number" {...register('puerto')} />
                <Input
                  label="Sync Central (Min)"
                  size="sm"
                  type="number"
                  {...register('intervalo_sync_min')}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Lote (PCs)"
                  size="sm"
                  type="number"
                  {...register('max_lote_equipos')}
                />
                <Input label="Límite RAM (MB)" size="sm" type="number" {...register('limite_ram_mb')} />
              </div>
            </div>
          </div>

          {/* Pie compacto sin botón Cancelar redundante */}
          <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="punto-distribucion-form"
              leftIcon={<Send className="w-3.5 h-3.5" />}
              isLoading={isSubmitting || createMutation.isPending}
            >
              Guardar Punto
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
