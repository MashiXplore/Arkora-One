// src/frontend/components/modules/equipos/EquipoEditModal.tsx
// Modal de edición de equipos TI en 3 columnas sin scroll
// Cumple con la Regla 12 y Regla 13 de AGENTS.md (Skill: compact-operational-modals)
// Skill: react-modernization, compact-operational-modals

'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateEquipoSchema, type UpdateEquipoInput } from '@/backend/validators/equipo.validator';
import {
  useUpdateEquipo,
  useMarcas,
  useTiposEquipo,
  useModelos,
  useCreateMarca,
  useCreateTipoEquipo,
  useCreateModelo,
} from '@/frontend/hooks/useEquipos';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import type { EquipoWithRelations, EstadoOperativoType } from '@/types/equipo.types';
import {
  UploadCloud,
  X,
  Plus,
  Check,
  Laptop,
  Monitor,
  Cpu,
  User,
  Calendar,
  Settings,
  ClipboardCheck,
  Save,
  Hash,
  Layers,
  Tag,
} from 'lucide-react';

const ESTADO_OPERATIVO_LEVELS: {
  value: EstadoOperativoType;
  label: string;
  step: number;
  barColor: string;
  activeText: string;
  activeBg: string;
}[] = [
  {
    value: 'operativo',
    label: 'Operativo',
    step: 1,
    barColor: 'bg-emerald-500',
    activeText: 'text-emerald-700 dark:text-emerald-300',
    activeBg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700',
  },
  {
    value: 'en_mantenimiento',
    label: 'En Mant.',
    step: 2,
    barColor: 'bg-amber-500',
    activeText: 'text-amber-700 dark:text-amber-300',
    activeBg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700',
  },
  {
    value: 'en_desuso',
    label: 'Desuso',
    step: 3,
    barColor: 'bg-slate-500',
    activeText: 'text-slate-700 dark:text-slate-300',
    activeBg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600',
  },
  {
    value: 'de_baja',
    label: 'De Baja',
    step: 4,
    barColor: 'bg-rose-500',
    activeText: 'text-rose-700 dark:text-rose-300',
    activeBg: 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700',
  },
];

export interface EquipoEditModalProps {
  isOpen: boolean;
  equipo: EquipoWithRelations | null;
  onClose: () => void;
}

export function EquipoEditModal({ isOpen, equipo, onClose }: EquipoEditModalProps) {
  const [selectedMarca, setSelectedMarca] = useState<string>('');
  const [selectedTipo, setSelectedTipo] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Alta rápida inline (+) para Marca, Tipo y Modelo
  const [addingCatalog, setAddingCatalog] = useState<'marca' | 'tipo' | 'modelo' | null>(null);
  const [newCatalogName, setNewCatalogName] = useState<string>('');

  // Lista dinámica de observaciones (sin ejemplos ni chips predefinidos)
  const [observacionesList, setObservacionesList] = useState<string[]>([]);
  const [newObsInput, setNewObsInput] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const updateMutation = useUpdateEquipo();
  const createMarcaMutation = useCreateMarca();
  const createTipoMutation = useCreateTipoEquipo();
  const createModeloMutation = useCreateModelo();

  const { data: marcasData } = useMarcas();
  const { data: tiposData } = useTiposEquipo(selectedMarca ? Number(selectedMarca) : undefined);
  const { data: modelosData } = useModelos({
    marcaId: selectedMarca ? Number(selectedMarca) : undefined,
    tipoEquipoId: selectedTipo ? Number(selectedTipo) : undefined,
  });
  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });

  const marcas = useMemo(
    () =>
      marcasData && 'success' in marcasData && marcasData.success && Array.isArray(marcasData.data)
        ? marcasData.data
        : [],
    [marcasData]
  );

  const tipos = useMemo(
    () =>
      tiposData && 'success' in tiposData && tiposData.success && Array.isArray(tiposData.data)
        ? tiposData.data
        : [],
    [tiposData]
  );

  const modelos = useMemo(
    () =>
      modelosData &&
      'success' in modelosData &&
      modelosData.success &&
      Array.isArray(modelosData.data)
        ? modelosData.data
        : [],
    [modelosData]
  );

  const funcionarios = useMemo(
    () =>
      funcionariosData && 'data' in funcionariosData && Array.isArray(funcionariosData.data)
        ? funcionariosData.data
        : [],
    [funcionariosData]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateEquipoInput>({
    resolver: zodResolver(updateEquipoSchema),
  });

  const watchedEtiqueta = watch('numero_etiqueta');
  const watchedSerie = watch('numero_serie');
  const watchedMarcaId = watch('marca_id');
  const watchedTipoId = watch('tipo_equipo_id');
  const watchedModeloId = watch('modelo_id');
  const watchedFuncionarioId = watch('funcionario_id');
  const watchedEstado = (watch('estado_operativo') || 'operativo') as EstadoOperativoType;

  const combinedMarcas = useMemo(() => {
    const list = [...marcas];
    if (equipo?.marca && !list.some((m) => m.id === equipo.marca.id)) {
      list.unshift(equipo.marca);
    }
    return list;
  }, [marcas, equipo?.marca]);

  const combinedTipos = useMemo(() => {
    const list = [...tipos];
    if (equipo?.tipo_equipo && !list.some((t) => t.id === equipo.tipo_equipo.id)) {
      list.unshift(equipo.tipo_equipo);
    }
    return list;
  }, [tipos, equipo?.tipo_equipo]);

  const combinedModelos = useMemo(() => {
    const list = [...modelos];
    if (equipo?.modelo && !list.some((m) => m.id === equipo.modelo.id)) {
      list.unshift(equipo.modelo);
    }
    return list;
  }, [modelos, equipo?.modelo]);

  const combinedFuncionarios = useMemo(() => {
    const list = [...funcionarios];
    if (equipo?.funcionario && !list.some((f) => f.id === equipo.funcionario?.id)) {
      list.unshift(equipo.funcionario as (typeof funcionarios)[0]);
    }
    return list;
  }, [funcionarios, equipo?.funcionario]);

  const activeMarcaObj = useMemo(
    () => combinedMarcas.find((m) => m.id === Number(watchedMarcaId || selectedMarca)) || null,
    [combinedMarcas, watchedMarcaId, selectedMarca]
  );

  const activeTipoObj = useMemo(
    () => combinedTipos.find((t) => t.id === Number(watchedTipoId || selectedTipo)) || null,
    [combinedTipos, watchedTipoId, selectedTipo]
  );

  const activeModeloObj = useMemo(
    () => combinedModelos.find((m) => m.id === Number(watchedModeloId)) || null,
    [combinedModelos, watchedModeloId]
  );

  const activeEstadoMeta =
    ESTADO_OPERATIVO_LEVELS.find((l) => l.value === watchedEstado) || ESTADO_OPERATIVO_LEVELS[0];

  useEffect(() => {
    if (equipo && isOpen) {
      const marcaStr = String(equipo.marca_id || '');
      const tipoStr = String(equipo.tipo_equipo_id || '');
      setSelectedMarca(marcaStr);
      setSelectedTipo(tipoStr);
      setImagePreview(equipo.imagen || null);
      setAddingCatalog(null);
      setNewCatalogName('');

      reset({
        numero_etiqueta: equipo.numero_etiqueta,
        numero_serie: equipo.numero_serie ?? '',
        fecha_ingreso: equipo.fecha_ingreso
          ? new Date(equipo.fecha_ingreso).toISOString().split('T')[0]
          : '',
        observaciones: equipo.observaciones ?? '',
        imagen: equipo.imagen ?? '',
        estado_operativo: equipo.estado_operativo,
        marca_id: equipo.marca_id,
        tipo_equipo_id: equipo.tipo_equipo_id,
        modelo_id: equipo.modelo_id,
        funcionario_id: equipo.funcionario_id,
      });

      if (equipo.observaciones) {
        const parsed = equipo.observaciones
          .split('\n')
          .map((s) => s.replace(/^[-•*]\s*/, '').trim())
          .filter(Boolean);
        setObservacionesList(parsed);
      } else {
        setObservacionesList([]);
      }
      setNewObsInput('');
    }
  }, [equipo, isOpen, reset]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast.error('La imagen no debe superar los 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        setValue('imagen', base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setValue('imagen', '');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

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

  const handleRemoveObservacion = (index: number) => {
    const updated = observacionesList.filter((_, i) => i !== index);
    setObservacionesList(updated);
    setValue('observaciones', updated.join('\n'));
  };

  const handleQuickCreateCatalog = async () => {
    const clean = newCatalogName.trim();
    if (!clean || !addingCatalog) return;

    try {
      if (addingCatalog === 'marca') {
        const res = await createMarcaMutation.mutateAsync({
          nombre: clean,
          slug: clean.toLowerCase().replace(/\s+/g, '-'),
          estado: true,
        });
        if (res.success && res.data) {
          setValue('marca_id', res.data.id, { shouldValidate: true });
          setSelectedMarca(String(res.data.id));
          showToast.success('Marca agregada');
        }
      } else if (addingCatalog === 'tipo') {
        const mId = Number(watchedMarcaId || selectedMarca) || undefined;
        const res = await createTipoMutation.mutateAsync({
          nombre: clean,
          slug: clean.toLowerCase().replace(/\s+/g, '-'),
          marcaId: mId,
          marcaIds: mId ? [mId] : [],
          estado: true,
        });
        if (res.success && res.data) {
          setValue('tipo_equipo_id', res.data.id, { shouldValidate: true });
          setSelectedTipo(String(res.data.id));
          showToast.success('Tipo de equipo agregado');
        }
      } else if (addingCatalog === 'modelo') {
        const mId = Number(watchedMarcaId || selectedMarca);
        if (!mId) {
          showToast.error('Selecciona primero una marca');
          return;
        }
        const tId = Number(watchedTipoId || selectedTipo) || undefined;
        const res = await createModeloMutation.mutateAsync({
          nombre: clean,
          slug: clean.toLowerCase().replace(/\s+/g, '-'),
          marcaId: mId,
          tipo_equipo_id: tId,
          estado: true,
        });
        if (res.success && res.data) {
          setValue('modelo_id', res.data.id, { shouldValidate: true });
          showToast.success('Modelo agregado');
        }
      }
      setNewCatalogName('');
      setAddingCatalog(null);
    } catch {
      showToast.error('No se pudo agregar el elemento');
    }
  };

  const onSubmit = async (data: UpdateEquipoInput) => {
    if (!equipo) return;
    try {
      if (observacionesList.length > 0) {
        data.observaciones = observacionesList.join('\n');
      } else {
        data.observaciones = '';
      }
      const result = await updateMutation.mutateAsync({ id: equipo.id, data });
      if (result.success) {
        showToast.success('Equipo actualizado exitosamente');
        onClose();
      } else {
        showToast.error(result.error?.message ?? 'Error al actualizar');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al actualizar el equipo');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        autoComplete="off"
        className="flex flex-col text-xs h-full"
        noValidate
      >
        {/* Cabecera directa Fluent UI v9 */}
        <div className="bg-[#faf9f8] dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-[4px] bg-[#0078d4] text-white flex items-center justify-center shadow-xs">
              <Laptop className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-sm font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] tracking-tight leading-tight">
              Modificar Activo TI · {equipo?.numero_etiqueta || ''}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-[#edebe9] dark:hover:bg-[#2f3130] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenedor Grid 3 Columnas */}
        <div className="bg-slate-100/70 dark:bg-slate-950 p-3 sm:p-3.5 flex-1 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch h-full">
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* COLUMNA 1: FOTO, VISTA PREVIA E IDENTIFICACIÓN                      */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
              <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                <div className="w-5 h-5 rounded-md bg-blue-100/80 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Monitor className="w-3.5 h-3.5" />
                </div>
                <span>Ficha e Identificación</span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-start">
                {/* Tarjeta visual en vivo del equipo */}
                <div className="bg-slate-50/60 dark:bg-slate-800/30 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="file-input-edit-equipo"
                  />

                  <div className="grid grid-cols-12 gap-2.5 items-center">
                    <div className="col-span-5 relative h-24 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800 p-1 flex items-center justify-center overflow-hidden shadow-2xs group">
                      {imagePreview ? (
                        <>
                          <img
                            src={imagePreview}
                            alt="Vista previa"
                            className="w-full h-full object-contain"
                          />
                          <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2 py-0.5 rounded bg-white text-slate-900 text-[10px] font-bold"
                            >
                              Cambiar
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="p-1 rounded bg-rose-600 text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-blue-600 transition-colors"
                        >
                          <UploadCloud className="w-6 h-6 text-blue-500" />
                          <span className="text-[10px] font-semibold">Subir foto</span>
                        </button>
                      )}
                    </div>

                    <div className="col-span-7 space-y-1 text-xs min-w-0">
                      <span className="inline-block px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/60">
                        ACTIVO TI
                      </span>

                      <p className="font-mono text-base font-black text-slate-900 dark:text-slate-100 tracking-tight leading-none break-all">
                        {watchedEtiqueta?.trim() || equipo?.numero_etiqueta || '00-00000'}
                      </p>

                      <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10.5px]">
                        <div className="flex items-start gap-1.5">
                          <Monitor className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <div className="min-w-0 leading-snug">
                            <span className="text-slate-400 block text-[9.5px]">Tipo y Marca</span>
                            <strong className="text-slate-800 dark:text-slate-200 break-words">
                              {activeTipoObj?.nombre || 'Tipo'} · {activeMarcaObj?.nombre || 'Marca'}
                            </strong>
                          </div>
                        </div>

                        <div className="flex items-start gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <div className="min-w-0 leading-snug">
                            <span className="text-slate-400 block text-[9.5px]">Serie</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200 text-[10px] break-all">
                              {watchedSerie?.trim() || 'S/N'}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bloque dedicado a Modelo completo sin truncar */}
                  <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-start gap-1.5 text-[11px]">
                    <Laptop className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1 leading-snug">
                      <span className="text-slate-400 mr-1.5">Modelo:</span>
                      <strong className="text-slate-900 dark:text-slate-100 break-words">
                        {activeModeloObj?.nombre || 'General'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Código de Activo / Etiqueta */}
                <div>
                  <Input
                    id="edit-eq-etiqueta"
                    label="Código de Activo / Etiqueta *"
                    size="sm"
                    leftIcon={<Tag className="w-3.5 h-3.5 text-blue-500" />}
                    error={errors.numero_etiqueta?.message}
                    {...register('numero_etiqueta')}
                  />
                </div>

                {/* Número de Serie */}
                <div>
                  <Input
                    id="edit-eq-serie"
                    label="Número de Serie (S/N)"
                    size="sm"
                    leftIcon={<Hash className="w-3.5 h-3.5 text-blue-500" />}
                    error={errors.numero_serie?.message}
                    {...register('numero_serie')}
                  />
                </div>
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* COLUMNA 2: ESPECIFICACIONES Y CUSTODIA                              */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
              <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                <div className="w-5 h-5 rounded-md bg-indigo-100/80 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <span>Especificaciones y Custodia</span>
              </div>

              <div className="p-3 space-y-2 flex-1 flex flex-col justify-start">
                {/* Marca + botón + */}
                <div className="flex items-end gap-1.5">
                  <div className="flex-1 min-w-0">
                    <Select
                      id="edit-eq-marca"
                      label="Marca *"
                      size="sm"
                      searchable
                      leftIcon={<Layers className="w-3.5 h-3.5 text-blue-500" />}
                      error={errors.marca_id?.message}
                      value={
                        watchedMarcaId !== undefined && watchedMarcaId !== null && watchedMarcaId !== 0
                          ? String(watchedMarcaId)
                          : selectedMarca
                      }
                      options={[
                        { value: '', label: 'Seleccionar...' },
                        ...combinedMarcas.map((m) => ({ value: String(m.id), label: m.nombre })),
                      ]}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 0;
                        setValue('marca_id', val, { shouldValidate: true });
                        setSelectedMarca(e.target.value);
                        setSelectedTipo('');
                        setValue('tipo_equipo_id', 0, { shouldValidate: false });
                        setValue('modelo_id', 0, { shouldValidate: false });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCatalog((prev) => (prev === 'marca' ? null : 'marca'));
                      setNewCatalogName('');
                    }}
                    title="Agregar marca"
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      addingCatalog === 'marca'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    {addingCatalog === 'marca' ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Tipo de Equipo + botón + */}
                <div className="flex items-end gap-1.5">
                  <div className="flex-1 min-w-0">
                    <Select
                      id="edit-eq-tipo"
                      label="Tipo de Equipo *"
                      size="sm"
                      searchable
                      leftIcon={<Cpu className="w-3.5 h-3.5 text-blue-500" />}
                      error={errors.tipo_equipo_id?.message}
                      value={
                        watchedTipoId !== undefined && watchedTipoId !== null && watchedTipoId !== 0
                          ? String(watchedTipoId)
                          : selectedTipo
                      }
                      options={[
                        { value: '', label: 'Seleccionar...' },
                        ...combinedTipos.map((t) => ({ value: String(t.id), label: t.nombre })),
                      ]}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 0;
                        setValue('tipo_equipo_id', val, { shouldValidate: true });
                        setSelectedTipo(e.target.value);
                        setValue('modelo_id', 0, { shouldValidate: false });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCatalog((prev) => (prev === 'tipo' ? null : 'tipo'));
                      setNewCatalogName('');
                    }}
                    title="Agregar tipo de equipo"
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      addingCatalog === 'tipo'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    {addingCatalog === 'tipo' ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Modelo + botón + */}
                <div className="flex items-end gap-1.5">
                  <div className="flex-1 min-w-0">
                    <Select
                      id="edit-eq-modelo"
                      label="Modelo *"
                      size="sm"
                      searchable
                      leftIcon={<Laptop className="w-3.5 h-3.5 text-blue-500" />}
                      error={errors.modelo_id?.message}
                      value={
                        watchedModeloId !== undefined && watchedModeloId !== null && watchedModeloId !== 0
                          ? String(watchedModeloId)
                          : ''
                      }
                      options={[
                        { value: '', label: 'Seleccionar...' },
                        ...combinedModelos.map((mod) => ({ value: String(mod.id), label: mod.nombre })),
                      ]}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : 0;
                        setValue('modelo_id', val, { shouldValidate: true });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCatalog((prev) => (prev === 'modelo' ? null : 'modelo'));
                      setNewCatalogName('');
                    }}
                    title="Agregar modelo"
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      addingCatalog === 'modelo'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    {addingCatalog === 'modelo' ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Input inline de alta rápida de catálogo */}
                {addingCatalog && (
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase px-1">
                      +{addingCatalog}:
                    </span>
                    <input
                      type="text"
                      value={newCatalogName}
                      onChange={(e) => setNewCatalogName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreateCatalog();
                        }
                      }}
                      autoFocus
                      className="flex-1 h-7 px-2 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleQuickCreateCatalog}
                      className="h-7 px-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Custodio y Fecha de Ingreso */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Select
                      id="edit-eq-func"
                      label="Custodio Asignado"
                      size="sm"
                      searchable
                      leftIcon={<User className="w-3.5 h-3.5 text-blue-500" />}
                      value={
                        watchedFuncionarioId !== undefined && watchedFuncionarioId !== null
                          ? String(watchedFuncionarioId)
                          : ''
                      }
                      options={[
                        { value: '', label: 'En Almacén' },
                        ...combinedFuncionarios.map((f) => ({
                          value: String(f.id),
                          label: f.nombre,
                        })),
                      ]}
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        setValue('funcionario_id', val, { shouldValidate: true });
                      }}
                    />
                  </div>

                  <div>
                    <Input
                      id="edit-eq-fecha"
                      label="Fecha Ingreso"
                      type="date"
                      size="sm"
                      leftIcon={<Calendar className="w-3.5 h-3.5 text-blue-500" />}
                      {...register('fecha_ingreso')}
                    />
                  </div>
                </div>

                {/* Estado Operativo como Barra de Progreso Segmentada */}
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 leading-tight">
                      Estado Operativo
                    </label>
                    <span className={`text-[10.5px] font-bold ${activeEstadoMeta.activeText}`}>
                      {activeEstadoMeta.label}
                    </span>
                  </div>

                  <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1 h-1.5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 p-0.5">
                      {ESTADO_OPERATIVO_LEVELS.map((level) => {
                        const isFilled = level.step <= activeEstadoMeta.step;
                        return (
                          <div
                            key={level.value}
                            className={`h-full rounded-full transition-all duration-200 ${
                              isFilled ? activeEstadoMeta.barColor : 'bg-transparent'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {ESTADO_OPERATIVO_LEVELS.map((level) => {
                        const isSelected = watchedEstado === level.value;
                        return (
                          <button
                            key={level.value}
                            type="button"
                            onClick={() =>
                              setValue('estado_operativo', level.value, { shouldValidate: true })
                            }
                            className={`py-1 px-1 rounded-lg text-[10px] font-semibold border transition-all text-center ${
                              isSelected
                                ? `${level.activeBg} ${level.activeText} shadow-2xs`
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            {level.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* COLUMNA 3: OBSERVACIONES DINÁMICAS (CERO EJEMPLOS / CERO CHIPS)     */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
              <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                <div className="w-5 h-5 rounded-md bg-amber-100/80 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-3.5 h-3.5" />
                </div>
                <span>Observaciones y Accesorios</span>
              </div>

              <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-hidden">
                <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="edit-eq-obs-input"
                      className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap truncate"
                    >
                      Observaciones
                    </label>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                      {observacionesList.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      id="edit-eq-obs-input"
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
                      className="flex-1 h-8 px-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={handleAddObservacion}
                      className="h-8 px-2.5 rounded-xl text-xs font-semibold shrink-0"
                    >
                      Agregar
                    </Button>
                  </div>

                  <div className="flex-1 border border-slate-200/80 dark:border-slate-800 rounded-xl bg-slate-50/40 dark:bg-slate-800/20 p-2 overflow-y-auto min-h-[180px] max-h-[240px]">
                    {observacionesList.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-[11px]">
                        <span>Sin observaciones registradas</span>
                      </div>
                    ) : (
                      <ul className="space-y-1">
                        {observacionesList.map((item, idx) => (
                          <li
                            key={`${item}-${idx}`}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 shadow-2xs"
                          >
                            <span className="break-words flex-1 leading-snug">{item}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveObservacion(idx)}
                              className="text-slate-400 hover:text-rose-500 shrink-0 p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie del Modal Fluent UI v9 */}
        <div className="bg-[#faf9f8] dark:bg-[#1f2120] px-4 py-2 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end gap-2 shrink-0">
          <button
            type="submit"
            disabled={isSubmitting || updateMutation.isPending}
            className="h-8 px-4 rounded-[4px] bg-[#0078d4] hover:bg-[#005faa] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSubmitting || updateMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
