// src/frontend/components/modules/funcionarios/FuncionarioEditModal.tsx
// Modal operativo compacto en 3 columnas con cero scroll para editar funcionarios
// Cumple con: compact-operational-modals (Reglas 12 y 13 de AGENTS.md)

'use client';

import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  UserCheck,
  User,
  Briefcase,
  Building2,
  MapPin,
  Mail,
  Phone,
  Plus,
  X,
  Check,
  Save,
} from 'lucide-react';
import { updateFuncionarioSchema, type UpdateFuncionarioInput } from '@/backend/validators/funcionario.validator';
import {
  useUpdateFuncionario,
  useSucursales,
  useAgencias,
  useCargos,
  useCreateCargo,
  useCreateSucursal,
  useCreateAgencia,
} from '@/frontend/hooks/useFuncionarios';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';

export interface FuncionarioEditModalProps {
  isOpen: boolean;
  funcionario: FuncionarioWithRelations | null;
  onClose: () => void;
}

export function FuncionarioEditModal({ isOpen, funcionario, onClose }: FuncionarioEditModalProps) {
  const [selectedSucursal, setSelectedSucursal] = useState<string>('');
  const updateMutation = useUpdateFuncionario();
  const createCargoMutation = useCreateCargo();
  const createSucursalMutation = useCreateSucursal();
  const createAgenciaMutation = useCreateAgencia();

  const [isAddingCargo, setIsAddingCargo] = useState(false);
  const [newCargoText, setNewCargoText] = useState('');
  const [isAddingSucursal, setIsAddingSucursal] = useState(false);
  const [newSucursalText, setNewSucursalText] = useState('');
  const [isAddingAgencia, setIsAddingAgencia] = useState(false);
  const [newAgenciaText, setNewAgenciaText] = useState('');

  const { data: sucursalesData } = useSucursales();
  const { data: agenciasData } = useAgencias(selectedSucursal ? Number(selectedSucursal) : undefined);
  const { data: cargosData } = useCargos();

  const sucursales = useMemo(
    () =>
      sucursalesData && 'success' in sucursalesData && sucursalesData.success && Array.isArray(sucursalesData.data)
        ? sucursalesData.data
        : [],
    [sucursalesData]
  );

  const agencias = useMemo(
    () =>
      agenciasData && 'success' in agenciasData && agenciasData.success && Array.isArray(agenciasData.data)
        ? agenciasData.data
        : [],
    [agenciasData]
  );

  const cargos = useMemo(
    () =>
      cargosData && 'success' in cargosData && cargosData.success && Array.isArray(cargosData.data)
        ? cargosData.data
        : [],
    [cargosData]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateFuncionarioInput>({
    resolver: zodResolver(updateFuncionarioSchema),
  });

  useEffect(() => {
    if (funcionario) {
      reset({
        nombre: funcionario.nombre,
        correo: funcionario.correo ?? '',
        telefono: funcionario.telefono ?? '',
        departamento_area: funcionario.departamento_area ?? '',
        cargoId: funcionario.cargoId,
        agenciaId: funcionario.agenciaId,
        estado: funcionario.estado,
      });
      if (funcionario.agencia?.sucursalId) {
        setSelectedSucursal(String(funcionario.agencia.sucursalId));
      } else {
        setSelectedSucursal('');
      }
      setIsAddingCargo(false);
      setIsAddingSucursal(false);
      setIsAddingAgencia(false);
    }
  }, [funcionario, reset]);

  const watchedNombre = watch('nombre');
  const watchedCorreo = watch('correo');
  const watchedTelefono = watch('telefono');
  const watchedDepto = watch('departamento_area');
  const watchedCargoId = watch('cargoId');
  const watchedAgenciaId = watch('agenciaId');
  const watchedEstado = watch('estado');

  const selectedCargoObj = useMemo(
    () => cargos.find((c) => c.id === Number(watchedCargoId)) || funcionario?.cargo || null,
    [cargos, watchedCargoId, funcionario]
  );

  const selectedAgenciaObj = useMemo(
    () => agencias.find((a) => a.id === Number(watchedAgenciaId)) || funcionario?.agencia || null,
    [agencias, watchedAgenciaId, funcionario]
  );

  const selectedSucursalObj = useMemo(
    () =>
      sucursales.find((s) => s.id === Number(selectedSucursal)) ||
      (selectedAgenciaObj?.sucursalId
        ? sucursales.find((s) => s.id === selectedAgenciaObj.sucursalId)
        : null) ||
      null,
    [sucursales, selectedSucursal, selectedAgenciaObj]
  );

  if (!funcionario) return null;

  const handleQuickAddCargo = async () => {
    const trimmed = newCargoText.trim();
    if (!trimmed) return;
    try {
      const res = await createCargoMutation.mutateAsync({ nombre: trimmed, estado: true });
      if (res.success) {
        setValue('cargoId', res.data.id, { shouldValidate: true });
        setNewCargoText('');
        setIsAddingCargo(false);
        showToast.success(`Cargo "${trimmed}" agregado`);
      } else {
        showToast.error(res.error?.message ?? 'Error al agregar cargo');
      }
    } catch {
      showToast.error('Error al crear cargo');
    }
  };

  const handleQuickAddSucursal = async () => {
    const trimmed = newSucursalText.trim();
    if (!trimmed) return;
    try {
      const res = await createSucursalMutation.mutateAsync({ nombre: trimmed, estado: true });
      if (res.success) {
        setSelectedSucursal(String(res.data.id));
        setNewSucursalText('');
        setIsAddingSucursal(false);
        showToast.success(`Sucursal "${trimmed}" agregada`);
      } else {
        showToast.error(res.error?.message ?? 'Error al agregar sucursal');
      }
    } catch {
      showToast.error('Error al crear sucursal');
    }
  };

  const handleQuickAddAgencia = async () => {
    const trimmed = newAgenciaText.trim();
    if (!trimmed || !selectedSucursal) {
      if (!selectedSucursal) showToast.error('Selecciona una sucursal primero');
      return;
    }
    try {
      const res = await createAgenciaMutation.mutateAsync({
        nombre: trimmed,
        sucursalId: Number(selectedSucursal),
        estado: true,
      });
      if (res.success) {
        setValue('agenciaId', res.data.id, { shouldValidate: true });
        setNewAgenciaText('');
        setIsAddingAgencia(false);
        showToast.success(`Agencia "${trimmed}" agregada`);
      } else {
        showToast.error(res.error?.message ?? 'Error al agregar agencia');
      }
    } catch {
      showToast.error('Error al crear agencia');
    }
  };

  const onSubmit = async (data: UpdateFuncionarioInput) => {
    try {
      const result = await updateMutation.mutateAsync({ id: funcionario.id, data });
      if (result.success) {
        showToast.success('Funcionario actualizado exitosamente');
        onClose();
      } else {
        showToast.error(result.error?.message ?? 'Error al actualizar');
      }
    } catch {
      showToast.error('Error de conexión al actualizar el funcionario');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Funcionario"
      size="4xl"
      hideHeader={true}
    >
      {/* Cabecera Directa sin Subtítulos (Regla 1.1) */}
      <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/20">
            <UserCheck className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
            Editar Funcionario · {funcionario.nombre}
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

      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-3" noValidate>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* ─── COLUMNA 1: FICHA INSTITUCIONAL ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Ficha Institucional
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              {/* Tarjeta Resumen de Identidad */}
              <div className="rounded-xl border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-base shrink-0 shadow-xs">
                    {watchedNombre ? watchedNombre.trim().charAt(0).toUpperCase() : 'F'}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          watchedEstado !== false
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                        }`}
                      >
                        {watchedEstado !== false ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug break-words">
                      {watchedNombre || funcionario.nombre}
                    </div>
                  </div>
                </div>

                {/* Cargo completo sin truncar */}
                <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/40 flex flex-col gap-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Cargo / Puesto
                  </span>
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-snug break-words">
                    {selectedCargoObj?.nombre || '—'}
                  </span>
                </div>
              </div>

              {/* Resumen de Ubicación y Contacto */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-2.5 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <Building2 className="w-3 h-3" /> Área
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate text-right">
                    {watchedDepto || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <MapPin className="w-3 h-3" /> Agencia
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate text-right">
                    {[selectedSucursalObj?.nombre, selectedAgenciaObj?.nombre].filter(Boolean).join(' · ') || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <Mail className="w-3 h-3" /> Correo
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300 truncate text-right">
                    {watchedCorreo || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <Phone className="w-3 h-3" /> Teléfono
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300 truncate text-right">
                    {watchedTelefono || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── COLUMNA 2: DATOS PERSONALES Y CARGO ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Datos Personales y Cargo
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              <Input
                id="edit-func-nombre"
                label="Nombre Completo *"
                size="sm"
                autoComplete="off"
                error={errors.nombre?.message}
                {...register('nombre')}
              />

              {/* Cargo con Alta Rápida (+) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Cargo / Puesto *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingCargo((p) => !p)}
                    title="Agregar cargo"
                    className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200/80 dark:border-blue-800 transition-colors cursor-pointer"
                  >
                    {isAddingCargo ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                  </button>
                </div>

                {isAddingCargo ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newCargoText}
                      onChange={(e) => setNewCargoText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAddCargo();
                        }
                      }}
                      className="w-full h-8 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-600 text-slate-900 dark:text-slate-100 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddCargo}
                      disabled={createCargoMutation.isPending}
                      className="h-8 px-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <Select
                    id="edit-func-cargo"
                    searchable
                    size="sm"
                    error={errors.cargoId?.message}
                    value={watchedCargoId ? String(watchedCargoId) : ''}
                    onChange={(e) =>
                      setValue('cargoId', Number(e.target.value), { shouldValidate: true })
                    }
                    options={cargos.map((c) => ({ value: String(c.id), label: c.nombre }))}
                  />
                )}
              </div>

              <Input
                id="edit-func-depto"
                label="Departamento o Área"
                size="sm"
                autoComplete="off"
                error={errors.departamento_area?.message}
                {...register('departamento_area')}
              />
            </div>
          </div>

          {/* ─── COLUMNA 3: UBICACIÓN Y CONTACTO ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Ubicación y Contacto
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              {/* Sucursal Regional con Alta Rápida (+) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Sucursal Regional
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingSucursal((p) => !p)}
                    title="Agregar sucursal"
                    className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200/80 dark:border-blue-800 transition-colors cursor-pointer"
                  >
                    {isAddingSucursal ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                  </button>
                </div>

                {isAddingSucursal ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newSucursalText}
                      onChange={(e) => setNewSucursalText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAddSucursal();
                        }
                      }}
                      className="w-full h-8 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-600 text-slate-900 dark:text-slate-100 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddSucursal}
                      disabled={createSucursalMutation.isPending}
                      className="h-8 px-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <Select
                    id="edit-func-sucursal"
                    size="sm"
                    clearable={false}
                    value={selectedSucursal}
                    onChange={(e) => setSelectedSucursal(e.target.value)}
                    options={[
                      { value: '', label: 'Todas las sucursales' },
                      ...sucursales.map((s) => ({ value: String(s.id), label: s.nombre })),
                    ]}
                  />
                )}
              </div>

              {/* Agencia Asignada con Alta Rápida (+) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Agencia Asignada *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedSucursal) {
                        showToast.error('Selecciona una sucursal antes de agregar agencia');
                        return;
                      }
                      setIsAddingAgencia((p) => !p);
                    }}
                    title="Agregar agencia"
                    className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200/80 dark:border-blue-800 transition-colors cursor-pointer"
                  >
                    {isAddingAgencia ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                  </button>
                </div>

                {isAddingAgencia ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newAgenciaText}
                      onChange={(e) => setNewAgenciaText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAddAgencia();
                        }
                      }}
                      className="w-full h-8 px-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-600 text-slate-900 dark:text-slate-100 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddAgencia}
                      disabled={createAgenciaMutation.isPending}
                      className="h-8 px-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <Select
                    id="edit-func-agencia"
                    searchable
                    size="sm"
                    error={errors.agenciaId?.message}
                    value={watchedAgenciaId ? String(watchedAgenciaId) : ''}
                    onChange={(e) =>
                      setValue('agenciaId', Number(e.target.value), { shouldValidate: true })
                    }
                    options={agencias.map((a) => ({ value: String(a.id), label: a.nombre }))}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  id="edit-func-correo"
                  label="Correo Electrónico"
                  size="sm"
                  type="text"
                  inputMode="email"
                  autoComplete="off"
                  error={errors.correo?.message}
                  {...register('correo')}
                />
                <Input
                  id="edit-func-telefono"
                  label="Teléfono / Celular"
                  size="sm"
                  type="text"
                  inputMode="tel"
                  autoComplete="off"
                  error={errors.telefono?.message}
                  {...register('telefono')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ─── PIE DEL MODAL (Regla 5) ─── */}
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={watchedEstado !== false}
              onClick={() => setValue('estado', watchedEstado === false, { shouldValidate: true })}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                watchedEstado !== false ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                  watchedEstado !== false ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Funcionario activo
            </span>
          </label>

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
  );
}
