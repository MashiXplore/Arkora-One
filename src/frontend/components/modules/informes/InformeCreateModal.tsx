// src/frontend/components/modules/informes/InformeCreateModal.tsx
// Modal para emitir un Informe Técnico vinculado a una Orden de Servicio abierta
// Cumple con la Regla 12 y Regla 13 de AGENTS.md (Skill: compact-operational-modals)
// Skill: react-modernization, compact-operational-modals

'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createInformeSchema, type CreateInformeInput } from '@/backend/validators/orden.validator';
import { useCreateInforme, useOrdenes } from '@/frontend/hooks/useOrdenes';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import { InformePrintModal } from './InformePrintModal';
import {
  Wrench,
  Camera,
  UploadCloud,
  Check,
  Laptop,
  Monitor,
  Printer,
  Smartphone,
  HardDrive,
  User,
  Building2,
  Briefcase,
  Mail,
  FileText,
  Cpu,
  Plus,
  X,
  Eye,
  Send,
  UserCheck,
  ClipboardCheck,
  Settings,
} from 'lucide-react';
import type {
  OrdenWithRelations,
  CreateInformePayload,
  InformeWithRelations,
} from '@/types/orden.types';
import type { User as UserType } from '@/types/user.types';

const CUSTOM_TIPOS_INFORME_KEY = 'arkora_custom_tipos_informe';

const BASE_TIPOS_INFORME: string[] = [
  'Reparación Grave / Falla de Componentes',
  'Reemplazo y Cambio de Piezas',
  'Dictamen Técnico de Baja / Obsolescencia',
  'Mantenimiento Correctivo Especializado',
  'Informe de Diagnóstico y Evaluación',
];

export interface InformeCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultOrden?: OrdenWithRelations | null;
}

export function InformeCreateModal({
  isOpen,
  onClose,
  defaultOrden,
}: InformeCreateModalProps) {
  const createMutation = useCreateInforme();
  const { data: usersData } = useUsers({ pageSize: 100 });
  const { data: ordenesData } = useOrdenes({ pageSize: 150 });

  const [photoOption, setPhotoOption] = useState<'equipo' | 'nueva' | 'ninguna'>('equipo');
  const [newPhotoPreview, setNewPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estado para clasificaciones personalizadas (+ botón)
  const [customTipos, setCustomTipos] = useState<string[]>([]);
  const [isAddingTipo, setIsAddingTipo] = useState<boolean>(false);
  const [nuevoTipoInput, setNuevoTipoInput] = useState<string>('');

  // Estado para vista previa
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(CUSTOM_TIPOS_INFORME_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setCustomTipos(
              parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            );
          }
        }
      } catch {
        // Ignorar errores de lectura en localStorage
      }
    }
  }, []);

  const users = useMemo(
    () =>
      usersData && 'data' in usersData && Array.isArray(usersData.data)
        ? (usersData.data as UserType[])
        : [],
    [usersData]
  );

  const ordenes = useMemo(
    () =>
      ordenesData && 'data' in ordenesData && Array.isArray(ordenesData.data)
        ? (ordenesData.data as OrdenWithRelations[])
        : [],
    [ordenesData]
  );

  // Solo órdenes abiertas sin informe previo
  const availableOrdenes = useMemo(
    () =>
      ordenes.filter((o) => {
        const isClosed =
          o.estado === 'finalizado' || o.estado === 'entregado' || o.estado === 'cancelado';
        if (isClosed) return false;
        if (o.informe && (!defaultOrden || o.id !== defaultOrden.id)) return false;
        return true;
      }),
    [ordenes, defaultOrden]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateInformeInput>({
    resolver: zodResolver(createInformeSchema),
    defaultValues: {
      tipo_informe: BASE_TIPOS_INFORME[0],
      titulo: '',
      diagnostico_final: '',
      solucion_aplicada: '',
      fecha: new Date(),
      user_id: 1,
    },
  });

  const selectedOrdenId = watch('orden_id');
  const selectedUserId = watch('user_id');
  const selectedTipoInforme = watch('tipo_informe');
  const watchedTitulo = watch('titulo') || '';
  const watchedDiagnostico = watch('diagnostico_final') || '';
  const watchedSolucion = watch('solucion_aplicada') || '';

  const currentOrden = useMemo(
    () => defaultOrden || ordenes.find((o) => o.id === Number(selectedOrdenId)) || null,
    [defaultOrden, ordenes, selectedOrdenId]
  );

  const existingEquipoImg = currentOrden?.equipo?.imagen || null;

  useEffect(() => {
    if (existingEquipoImg) {
      setPhotoOption('equipo');
    } else {
      setPhotoOption((prev) => (prev === 'equipo' ? 'nueva' : prev));
    }
  }, [existingEquipoImg]);

  useEffect(() => {
    if (selectedOrdenId && !defaultOrden) {
      const found = ordenes.find((o) => o.id === Number(selectedOrdenId));
      if (found) {
        setValue(
          'titulo',
          `Informe Técnico - Orden ${found.numero_orden} (${found.equipo.numero_etiqueta})`
        );
        if (found.id_tecnico) {
          setValue('user_id', found.id_tecnico);
        }
        if (found.funcionario?.agencia?.id) {
          setValue('agencia_id', found.funcionario.agencia.id);
        }
      }
    }
  }, [selectedOrdenId, defaultOrden, ordenes, setValue]);

  const isDefaultOrdenClosed =
    defaultOrden &&
    (defaultOrden.estado === 'finalizado' ||
      defaultOrden.estado === 'entregado' ||
      defaultOrden.estado === 'cancelado');

  useEffect(() => {
    if (defaultOrden && isOpen) {
      if (isDefaultOrdenClosed) {
        showToast.error('Esta orden ya está cerrada y no puede convertirse en informe técnico.');
        onClose();
        return;
      }

      setValue('orden_id', defaultOrden.id);
      setValue(
        'titulo',
        `Informe Técnico - Orden ${defaultOrden.numero_orden} (${defaultOrden.equipo.numero_etiqueta})`
      );
      if (defaultOrden.id_tecnico) {
        setValue('user_id', defaultOrden.id_tecnico);
      }
      if (defaultOrden.funcionario?.agencia?.id) {
        setValue('agencia_id', defaultOrden.funcionario.agencia.id);
      }
    }
  }, [defaultOrden, isOpen, isDefaultOrdenClosed, setValue, onClose]);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast.error('La imagen no debe superar los 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPhotoPreview(reader.result as string);
        setPhotoOption('nueva');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleModalClose = () => {
    reset();
    setNewPhotoPreview(null);
    setPhotoOption('equipo');
    setIsAddingTipo(false);
    setNuevoTipoInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  const handleSaveCustomTipo = () => {
    const clean = nuevoTipoInput.trim();
    if (!clean) return;

    const existsBase = BASE_TIPOS_INFORME.find((t) => t.toLowerCase() === clean.toLowerCase());
    if (existsBase) {
      setValue('tipo_informe', existsBase, { shouldValidate: true });
      setNuevoTipoInput('');
      setIsAddingTipo(false);
      return;
    }

    const existsCustom = customTipos.find((t) => t.toLowerCase() === clean.toLowerCase());
    if (existsCustom) {
      setValue('tipo_informe', existsCustom, { shouldValidate: true });
      setNuevoTipoInput('');
      setIsAddingTipo(false);
      return;
    }

    const next = [...customTipos, clean];
    setCustomTipos(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_TIPOS_INFORME_KEY, JSON.stringify(next));
    }
    setValue('tipo_informe', clean, { shouldValidate: true });
    setNuevoTipoInput('');
    setIsAddingTipo(false);
  };

  const onSubmit = async (data: CreateInformeInput) => {
    try {
      const payload: CreateInformePayload = {
        ...data,
        foto_opcion: photoOption,
        nueva_foto_equipo: photoOption === 'nueva' ? newPhotoPreview : null,
      };

      const res = await createMutation.mutateAsync(payload);
      if (res.success) {
        showToast.success('Informe técnico generado exitosamente');
        handleModalClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al emitir informe');
      }
    } catch {
      showToast.error('Error al procesar la solicitud');
    }
  };

  // Opciones limpias de un solo dato (Regla 13.1)
  const ordenOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...availableOrdenes.map((o) => ({
        value: String(o.id),
        label: o.numero_orden,
      })),
    ],
    [availableOrdenes]
  );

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

  const tipoInformeOptions = useMemo(
    () => [
      ...BASE_TIPOS_INFORME.map((t) => ({ value: t, label: t })),
      ...customTipos.map((t) => ({ value: t, label: t })),
    ],
    [customTipos]
  );

  const renderEquipmentIcon = (tipoNombre?: string) => {
    const t = (tipoNombre || '').toLowerCase();
    if (t.includes('monitor') || t.includes('pantalla')) {
      return <Monitor className="w-10 h-10 text-blue-500 opacity-80" />;
    }
    if (t.includes('impresora') || t.includes('printer')) {
      return <Printer className="w-10 h-10 text-indigo-500 opacity-80" />;
    }
    if (t.includes('celular') || t.includes('movil') || t.includes('telefono')) {
      return <Smartphone className="w-10 h-10 text-emerald-500 opacity-80" />;
    }
    if (t.includes('servidor') || t.includes('server')) {
      return <HardDrive className="w-10 h-10 text-purple-500 opacity-80" />;
    }
    return <Laptop className="w-10 h-10 text-blue-600 dark:text-blue-400 opacity-80" />;
  };

  // Objeto temporal para Vista Previa
  const previewInforme = useMemo<InformeWithRelations>(() => {
    const now = new Date();
    const activeTech = users.find((u) => u.id === Number(selectedUserId));
    const displayImg =
      photoOption === 'nueva'
        ? newPhotoPreview
        : photoOption === 'equipo'
        ? existingEquipoImg
        : null;

    return {
      id: 0,
      tipo_informe: selectedTipoInforme || BASE_TIPOS_INFORME[0],
      titulo: watchedTitulo || 'Informe Técnico Preliminar',
      descripcion: null,
      diagnostico_final: watchedDiagnostico || null,
      solucion_aplicada: watchedSolucion || null,
      fecha: now,
      archivo_ruta: null,
      user_id: Number(selectedUserId) || 1,
      orden_id: currentOrden?.id || 0,
      agencia_id: currentOrden?.funcionario?.agencia?.id || null,
      createdAt: now,
      updatedAt: now,
      tecnico: activeTech
        ? {
            id: activeTech.id,
            name: activeTech.name,
            username: activeTech.username,
            email: activeTech.email,
          }
        : {
            id: 1,
            name: 'Técnico TI',
            username: 'soporte.ti',
            email: 'soporte@diaconia.com',
          },
      agencia: currentOrden?.funcionario?.agencia
        ? {
            id: currentOrden.funcionario.agencia.id,
            nombre: currentOrden.funcionario.agencia.nombre,
          }
        : null,
      orden: currentOrden
        ? {
            id: currentOrden.id,
            numero_orden: currentOrden.numero_orden,
            fecha: currentOrden.fecha,
            tipo_servicio: currentOrden.tipo_servicio,
            prioridad: currentOrden.prioridad,
            estado: currentOrden.estado,
            equipo: {
              ...currentOrden.equipo,
              imagen: displayImg,
            },
            funcionario: currentOrden.funcionario,
          }
        : {
            id: 0,
            numero_orden: 'ORD-0000',
            fecha: now,
            tipo_servicio: 'reparacion',
            prioridad: 'baja',
            estado: 'en_proceso',
            equipo: {
              id: 0,
              numero_etiqueta: '00-00000',
              numero_serie: 'S/N',
              imagen: displayImg,
              marca: { id: 0, nombre: 'Genérica' },
              modelo: { id: 0, nombre: 'General' },
              tipo_equipo: { id: 0, nombre: 'Equipo TI' },
            },
            funcionario: {
              id: 0,
              nombre: 'Solicitante no seleccionado',
            },
          },
    };
  }, [
    users,
    selectedUserId,
    photoOption,
    newPhotoPreview,
    existingEquipoImg,
    selectedTipoInforme,
    watchedTitulo,
    watchedDiagnostico,
    watchedSolucion,
    currentOrden,
  ]);

  const activePreviewImage =
    photoOption === 'nueva'
      ? newPhotoPreview
      : photoOption === 'equipo'
      ? existingEquipoImg
      : null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleModalClose}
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
          {/* Cabecera directa sin descripción */}
          <div className="bg-white dark:bg-slate-900 px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <FileText className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Nuevo Informe Técnico
              </h3>
            </div>

            <button
              type="button"
              onClick={handleModalClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Contenedor Grid 3 Columnas */}
          <div className="bg-slate-100/70 dark:bg-slate-950 p-3 sm:p-3.5 flex-1 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch h-full">
              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 1: ACTIVO TI & SOLICITANTE                                  */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-blue-100/80 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Monitor className="w-3.5 h-3.5" />
                  </div>
                  <span>Activo TI & Solicitante</span>
                </div>

                <div className="p-3 space-y-3 flex-1 flex flex-col justify-start">
                  {currentOrden ? (
                    <>
                      {/* Fila 1: Ficha del Activo TI */}
                      <div className="bg-slate-50/60 dark:bg-slate-800/30 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                        <div className="grid grid-cols-12 gap-2.5 items-center">
                          <div className="col-span-5 relative h-24 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800 p-1 flex items-center justify-center overflow-hidden shadow-2xs">
                            {activePreviewImage ? (
                              <img
                                src={activePreviewImage}
                                alt={currentOrden.equipo.numero_etiqueta}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
                                {renderEquipmentIcon(currentOrden.equipo.tipo_equipo?.nombre)}
                              </div>
                            )}
                            <span className="absolute bottom-1 left-1 bg-slate-900/70 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                              <Camera className="w-2.5 h-2.5" /> 1/1
                            </span>
                          </div>

                          <div className="col-span-7 space-y-1 text-xs min-w-0">
                            <span className="inline-block px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/60">
                              {currentOrden.numero_orden}
                            </span>

                            <p className="font-mono text-base font-black text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                              {currentOrden.equipo.numero_etiqueta}
                            </p>

                            <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10.5px]">
                              <div className="flex items-start gap-1.5">
                                <Monitor className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                                <div className="min-w-0 leading-snug">
                                  <span className="text-slate-400 block text-[9.5px]">
                                    Tipo y Marca
                                  </span>
                                  <strong className="text-slate-800 dark:text-slate-200 break-words">
                                    {currentOrden.equipo.tipo_equipo?.nombre || 'Equipo'} ·{' '}
                                    {currentOrden.equipo.marca?.nombre || 'S/M'}
                                  </strong>
                                </div>
                              </div>

                              <div className="flex items-start gap-1.5">
                                <Cpu className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                                <div className="min-w-0 leading-snug">
                                  <span className="text-slate-400 block text-[9.5px]">Serie</span>
                                  <strong className="font-mono text-slate-800 dark:text-slate-200 text-[10px] break-all">
                                    {currentOrden.equipo.numero_serie || 'Sin serie'}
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
                              {currentOrden.equipo.modelo?.nombre || 'General'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Fila 2: Solicitante Institucional */}
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Solicitante Institucional</span>
                        </div>

                        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/60 dark:border-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <User className="w-5 h-5" />
                          </div>

                          <div className="space-y-0.5 text-xs min-w-0 flex-1">
                            <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 break-words leading-snug">
                              {currentOrden.funcionario.nombre}
                            </p>

                            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                              <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {currentOrden.funcionario.cargo?.nombre || 'Funcionario'} ·{' '}
                                {currentOrden.funcionario.departamento_area || 'Área'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {currentOrden.funcionario.agencia?.nombre || 'Sede Central'}
                              </span>
                            </div>

                            {(currentOrden.funcionario.correo ||
                              currentOrden.funcionario.telefono) && (
                              <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">
                                  {currentOrden.funcionario.correo ||
                                    currentOrden.funcionario.telefono}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-center text-slate-400">
                      <Laptop className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-1" />
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        Sin orden seleccionada
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 2: PARÁMETROS DE EMISIÓN                                    */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-indigo-100/80 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Settings className="w-3.5 h-3.5" />
                  </div>
                  <span>Parámetros de Emisión</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-start">
                  {/* Orden de Servicio (solo código de orden) */}
                  <div>
                    <Select
                      id="informe-orden"
                      label="Orden de Servicio Activa *"
                      size="sm"
                      searchable
                      leftIcon={<Wrench className="w-3.5 h-3.5 text-blue-500" />}
                      options={ordenOptions}
                      value={selectedOrdenId ? String(selectedOrdenId) : ''}
                      onChange={(e) =>
                        setValue(
                          'orden_id',
                          (e.target.value ? Number(e.target.value) : undefined) as number,
                          { shouldValidate: true }
                        )
                      }
                      disabled={Boolean(defaultOrden)}
                      error={errors.orden_id?.message}
                    />
                  </div>

                  {/* Técnico Evaluador (solo nombre) */}
                  <div>
                    <Select
                      id="informe-tecnico"
                      label="Técnico Evaluador *"
                      size="sm"
                      searchable={false}
                      clearable={false}
                      leftIcon={<UserCheck className="w-3.5 h-3.5 text-blue-500" />}
                      options={tecnicoOptions}
                      value={selectedUserId ? String(selectedUserId) : ''}
                      onChange={(e) =>
                        setValue('user_id', Number(e.target.value), { shouldValidate: true })
                      }
                      error={errors.user_id?.message}
                    />
                  </div>

                  {/* Clasificación del Informe con clearable={false} + Botón + */}
                  <div className="space-y-1.5">
                    <div className="flex items-end gap-1.5">
                      <div className="flex-1 min-w-0">
                        <Select
                          id="informe-tipo"
                          label="Clasificación del Informe *"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          leftIcon={<FileText className="w-3.5 h-3.5 text-blue-500" />}
                          options={tipoInformeOptions}
                          value={selectedTipoInforme || BASE_TIPOS_INFORME[0]}
                          onChange={(e) =>
                            setValue('tipo_informe', e.target.value, { shouldValidate: true })
                          }
                          error={errors.tipo_informe?.message}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddingTipo((prev) => !prev)}
                        title="Agregar clasificación"
                        className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          isAddingTipo
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300'
                        }`}
                      >
                        {isAddingTipo ? (
                          <X className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {isAddingTipo && (
                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <input
                          type="text"
                          value={nuevoTipoInput}
                          onChange={(e) => setNuevoTipoInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveCustomTipo();
                            }
                          }}
                          autoFocus
                          className="flex-1 h-7 px-2 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={handleSaveCustomTipo}
                          className="h-7 px-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Título del Documento */}
                  <div>
                    <Input
                      id="informe-titulo"
                      label="Título del Documento *"
                      size="sm"
                      autoComplete="off"
                      error={errors.titulo?.message}
                      {...register('titulo')}
                    />
                  </div>

                  {/* Selector Segmentado de Evidencia Fotográfica */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-blue-500" />
                      <span>Fotografía en Documento</span>
                    </label>

                    <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-[10.5px]">
                      {existingEquipoImg && (
                        <button
                          type="button"
                          onClick={() => setPhotoOption('equipo')}
                          className={`py-1 px-1.5 rounded-lg font-semibold transition-all text-center flex items-center justify-center gap-1 ${
                            photoOption === 'equipo'
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          <Laptop className="w-3 h-3 shrink-0" />
                          <span className="truncate">Del Equipo</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setPhotoOption('nueva');
                          fileInputRef.current?.click();
                        }}
                        className={`py-1 px-1.5 rounded-lg font-semibold transition-all text-center flex items-center justify-center gap-1 ${
                          !existingEquipoImg ? 'col-span-2' : ''
                        } ${
                          photoOption === 'nueva'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                        }`}
                      >
                        <UploadCloud className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {newPhotoPreview ? 'Cambiar Foto' : 'Subir Foto'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPhotoOption('ninguna')}
                        className={`py-1 px-1.5 rounded-lg font-semibold transition-all text-center ${
                          photoOption === 'ninguna'
                            ? 'bg-slate-700 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                        }`}
                      >
                        Sin Foto
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════════════════════════ */}
              {/* COLUMNA 3: DICTAMEN Y SOLUCIÓN TÉCNICA                              */}
              {/* ═══════════════════════════════════════════════════════════════════ */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
                <div className="bg-slate-50/90 dark:bg-slate-800/80 px-3.5 py-2.5 border-b border-slate-200/90 dark:border-slate-800 flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs shrink-0">
                  <div className="w-5 h-5 rounded-md bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                  </div>
                  <span>Dictamen y Solución Técnica</span>
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-hidden">
                  {/* Diagnóstico Final */}
                  <div className="flex-1 flex flex-col space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="informe-diagnostico"
                        className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap truncate"
                      >
                        Diagnóstico Técnico Final <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {watchedDiagnostico.length}
                      </span>
                    </div>
                    <textarea
                      id="informe-diagnostico"
                      {...register('diagnostico_final')}
                      autoComplete="off"
                      className="w-full flex-1 min-h-[100px] px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none leading-relaxed"
                    />
                    {errors.diagnostico_final && (
                      <span className="text-[10px] text-rose-500 block">
                        {errors.diagnostico_final.message}
                      </span>
                    )}
                  </div>

                  {/* Solución Técnica */}
                  <div className="flex-1 flex flex-col space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="informe-solucion"
                        className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap truncate"
                      >
                        Solución Aplicada / Repuestos <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {watchedSolucion.length}
                      </span>
                    </div>
                    <textarea
                      id="informe-solucion"
                      {...register('solucion_aplicada')}
                      autoComplete="off"
                      className="w-full flex-1 min-h-[100px] px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none leading-relaxed"
                    />
                    {errors.solucion_aplicada && (
                      <span className="text-[10px] text-rose-500 block">
                        {errors.solucion_aplicada.message}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pie de Acción Fijo */}
          <div className="bg-white dark:bg-slate-900 px-5 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600" />}
              onClick={() => setIsPrintPreviewOpen(true)}
              className="rounded-xl px-3.5 h-8 text-xs font-semibold text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50"
            >
              Vista Previa
            </Button>

            <Button
              variant="primary"
              size="sm"
              type="submit"
              isLoading={isSubmitting || createMutation.isPending}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="rounded-xl px-4 h-8 text-xs font-bold shadow-xs"
            >
              Emitir Informe
            </Button>
          </div>
        </form>
      </Modal>

      <InformePrintModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        informe={previewInforme}
      />
    </>
  );
}
