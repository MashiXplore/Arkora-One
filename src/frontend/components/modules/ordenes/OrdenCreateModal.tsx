// src/frontend/components/modules/ordenes/OrdenCreateModal.tsx
// Modal único dinámico de 3 columnas sin scroll que unifica:
// Servicio Técnico + Asignación / Custodia + Bitácora Interna
// Skill: react-modernization, compact-operational-modals, enterprise-ui-design

'use client';

import { useState, useMemo, useCallback, type FormEvent } from 'react';
import { useCreateOrden } from '@/frontend/hooks/useOrdenes';
import { useEquipos, useUpdateEquipo } from '@/frontend/hooks/useEquipos';
import { useCreateBitacora } from '@/frontend/hooks/useBitacora';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useUsers } from '@/frontend/hooks/useUsers';
import { Modal, Input, Select, Button, showToast } from '@/frontend/components/ui';
import { OrdenPrintModal } from './OrdenPrintModal';
import { AsignacionPrintModal } from '@/frontend/components/modules/asignaciones/AsignacionPrintModal';
import type { AsignacionMovimiento } from '@/frontend/components/modules/asignaciones/AsignacionHistoryModal';
import {
  Laptop,
  User,
  Monitor,
  Printer,
  Smartphone,
  HardDrive,
  Building2,
  Briefcase,
  Mail,
  Wrench,
  Plus,
  Camera,
  Cpu,
  Check,
  Settings,
  Clock,
  AlertTriangle,
  X,
  Eye,
  Send,
  UserCheck,
  ClipboardCheck,
  CheckCircle2,
  ArrowRightLeft,
  BookOpen,
  Warehouse,
  ArrowRight,
  PackageOpen,
  Calendar,
} from 'lucide-react';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { User as UserType } from '@/types/user.types';
import type {
  CategoriaOperacionOrden,
  CreateOrdenPayload,
  OrdenWithRelations,
  Prioridad,
  TipoServicio,
} from '@/types/orden.types';
import type { EstadoBitacora, TipoEventoBitacora } from '@/types/bitacora.types';

const CUSTOM_TIPOS_STORAGE_KEY = 'arkora_custom_tipos_servicio';
const CUSTOM_MOTIVOS_STORAGE_KEY = 'arkora_custom_motivos_asignacion';

const BASE_TIPO_SERVICIO_OPTIONS: { value: TipoServicio; label: string }[] = [
  { value: 'reparacion', label: 'Reparación' },
  { value: 'instalacion', label: 'Instalación' },
  { value: 'diagnostico', label: 'Diagnóstico' },
  { value: 'mantenimiento_preventivo', label: 'Mant. Preventivo' },
  { value: 'mantenimiento_correctivo', label: 'Mant. Correctivo' },
];

const BASE_MOTIVOS_ASIGNACION: string[] = [
  'Dotación de nuevo funcionario',
  'Asignación operativa institucional',
  'Reasignación por cambio de agencia',
  'Sustitución temporal por soporte',
  'Asignación inicial (Equipo nuevo)',
  'Devolución por cese de funciones',
];

const AREAS_RETORNO_OPTIONS = [
  { value: 'soporte_ti', label: 'Soporte Técnico / TI' },
  { value: 'activos_fijos', label: 'Activos Fijos / Almacén Central' },
  { value: 'bodega_mantenimiento', label: 'Bodega de Mantenimiento' },
];

const BITACORA_DEFAULT_ESTADO: Record<TipoEventoBitacora, EstadoBitacora> = {
  recepcion_tecnico: 'activo',
  laboratorio: 'en_laboratorio',
  prestamo: 'prestado',
  trasvase_pieza: 'finalizado',
  cambio_repuesto: 'finalizado',
  observacion: 'finalizado',
};

const PRIORIDAD_LEVELS: {
  value: Prioridad;
  label: string;
  step: number;
  barColor: string;
  activeText: string;
  activeBg: string;
}[] = [
  {
    value: 'baja',
    label: 'Baja',
    step: 1,
    barColor: 'bg-[#107c10]',
    activeText: 'text-[#107c10] dark:text-emerald-300',
    activeBg: 'bg-[#dff6dd] dark:bg-emerald-950/60 border-[#a8e0a4] dark:border-emerald-700',
  },
  {
    value: 'media',
    label: 'Media',
    step: 2,
    barColor: 'bg-[#0078d4]',
    activeText: 'text-[#0078d4] dark:text-[#a3c9ff]',
    activeBg: 'bg-[#eff6fc] dark:bg-[#002e5a]/60 border-[#c7e0f4] dark:border-[#004883]',
  },
  {
    value: 'alta',
    label: 'Alta',
    step: 3,
    barColor: 'bg-[#d83b01]',
    activeText: 'text-[#d83b01] dark:text-amber-300',
    activeBg: 'bg-[#fff4ce] dark:bg-amber-950/60 border-[#f5d08a] dark:border-amber-700',
  },
  {
    value: 'urgente',
    label: 'Urgente',
    step: 4,
    barColor: 'bg-[#ba1a1a]',
    activeText: 'text-[#ba1a1a] dark:text-rose-300',
    activeBg: 'bg-[#fde7e9] dark:bg-rose-950/60 border-[#f1aeb5] dark:border-rose-700',
  },
];

const CATEGORIA_OPTIONS: {
  value: CategoriaOperacionOrden;
  label: string;
  icon: typeof Wrench;
}[] = [
  { value: 'servicio', label: 'Servicio Técnico', icon: Wrench },
  { value: 'asignacion', label: 'Asignación / Custodia', icon: ArrowRightLeft },
  { value: 'bitacora', label: 'Bitácora Interna', icon: BookOpen },
];

function loadSavedList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [];
  }
}

export interface OrdenCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategoria?: CategoriaOperacionOrden;
  defaultEquipoId?: number;
  defaultFuncionarioId?: number;
}

export function OrdenCreateModal({
  isOpen,
  onClose,
  defaultCategoria = 'servicio',
  defaultEquipoId,
  defaultFuncionarioId,
}: OrdenCreateModalProps) {
  const createOrdenMutation = useCreateOrden();
  const updateEquipoMutation = useUpdateEquipo();
  const createBitacoraMutation = useCreateBitacora();

  const { data: funcionariosData } = useFuncionarios({ pageSize: 250 });
  const { data: equiposData } = useEquipos({ pageSize: 250 });
  const { data: usersData } = useUsers({ pageSize: 100 });

  const funcionarios = useMemo(
    () =>
      funcionariosData && 'data' in funcionariosData && Array.isArray(funcionariosData.data)
        ? (funcionariosData.data as FuncionarioWithRelations[])
        : [],
    [funcionariosData]
  );

  const equipos = useMemo(
    () =>
      equiposData && 'data' in equiposData && Array.isArray(equiposData.data)
        ? (equiposData.data as EquipoWithRelations[])
        : [],
    [equiposData]
  );

  const users = useMemo(
    () =>
      usersData && 'data' in usersData && Array.isArray(usersData.data)
        ? (usersData.data as UserType[])
        : [],
    [usersData]
  );

  // ── Estado unificado compartido ─────────────────────────────────────────────
  const [categoria, setCategoria] = useState<CategoriaOperacionOrden>(defaultCategoria);
  const [selectedEquipoId, setSelectedEquipoId] = useState<string>(
    defaultEquipoId ? String(defaultEquipoId) : ''
  );
  const [selectedFuncionarioId, setSelectedFuncionarioId] = useState<string>(
    defaultFuncionarioId ? String(defaultFuncionarioId) : ''
  );
  const [selectedTecnicoId, setSelectedTecnicoId] = useState<string>('');
  const [observacionInput, setObservacionInput] = useState('');
  const [observaciones, setObservaciones] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // ── Campos específicos: Servicio Técnico ────────────────────────────────────
  const [customTipos, setCustomTipos] = useState<string[]>(() =>
    loadSavedList(CUSTOM_TIPOS_STORAGE_KEY)
  );
  const [selectedTipoServicio, setSelectedTipoServicio] = useState<string>('reparacion');
  const [isAddingTipo, setIsAddingTipo] = useState(false);
  const [nuevoTipoInput, setNuevoTipoInput] = useState('');
  const [prioridad, setPrioridad] = useState<Prioridad>('baja');
  const [fechaEstimada, setFechaEstimada] = useState('');
  const [diagnosticoInicial, setDiagnosticoInicial] = useState('');
  const [cerrarDirectamente, setCerrarDirectamente] = useState(false);
  const [solucionAplicada, setSolucionAplicada] = useState('');

  // ── Campos específicos: Asignación / Custodia ───────────────────────────────
  const [tipoAccionAsignacion, setTipoAccionAsignacion] = useState<'asignar' | 'devolver'>(
    'asignar'
  );
  const [selectedAgenciaFiltro, setSelectedAgenciaFiltro] = useState('');
  const [receptorId, setReceptorId] = useState('');
  const [areaRetorno, setAreaRetorno] = useState('soporte_ti');
  const [customMotivos, setCustomMotivos] = useState<string[]>(() =>
    loadSavedList(CUSTOM_MOTIVOS_STORAGE_KEY)
  );
  const [motivoAsignacion, setMotivoAsignacion] = useState(BASE_MOTIVOS_ASIGNACION[0]);
  const [isAddingMotivo, setIsAddingMotivo] = useState(false);
  const [nuevoMotivoInput, setNuevoMotivoInput] = useState('');
  const [fechaAsignacion, setFechaAsignacion] = useState(() =>
    new Date().toISOString().split('T')[0]
  );
  const [generarActaPdf, setGenerarActaPdf] = useState(true);

  // ── Campos específicos: Bitácora Interna ────────────────────────────────────
  const [tipoEventoBit, setTipoEventoBit] = useState<TipoEventoBitacora>('recepcion_tecnico');
  const [estadoBit, setEstadoBit] = useState<EstadoBitacora>('activo');
  const [equipoDestinoId, setEquipoDestinoId] = useState('');
  const [tituloBit, setTituloBit] = useState('');
  const [componenteBit, setComponenteBit] = useState('');
  const [descripcionBit, setDescripcionBit] = useState('');
  const [fechaRetornoBit, setFechaRetornoBit] = useState('');

  // ── Modales de Vista Previa PDF ─────────────────────────────────────────────
  const [isOrdenPreviewOpen, setIsOrdenPreviewOpen] = useState(false);
  const [isActaPreviewOpen, setIsActaPreviewOpen] = useState(false);
  const [equipoActaGuardado, setEquipoActaGuardado] = useState<EquipoWithRelations | null>(null);

  const clearError = useCallback((key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    setCategoria(defaultCategoria);
    setSelectedEquipoId(defaultEquipoId ? String(defaultEquipoId) : '');
    setSelectedFuncionarioId(defaultFuncionarioId ? String(defaultFuncionarioId) : '');
    setSelectedTecnicoId('');
    setObservacionInput('');
    setObservaciones([]);
    setFieldErrors({});

    setSelectedTipoServicio('reparacion');
    setIsAddingTipo(false);
    setNuevoTipoInput('');
    setPrioridad('baja');
    setFechaEstimada('');
    setDiagnosticoInicial('');
    setCerrarDirectamente(false);
    setSolucionAplicada('');

    setTipoAccionAsignacion('asignar');
    setSelectedAgenciaFiltro('');
    setReceptorId('');
    setAreaRetorno('soporte_ti');
    setMotivoAsignacion(BASE_MOTIVOS_ASIGNACION[0]);
    setIsAddingMotivo(false);
    setNuevoMotivoInput('');
    setFechaAsignacion(new Date().toISOString().split('T')[0]);
    setGenerarActaPdf(true);

    setTipoEventoBit('recepcion_tecnico');
    setEstadoBit('activo');
    setEquipoDestinoId('');
    setTituloBit('');
    setComponenteBit('');
    setDescripcionBit('');
    setFechaRetornoBit('');
    setEquipoActaGuardado(null);
  }, [defaultCategoria, defaultEquipoId, defaultFuncionarioId]);

  const handleClose = () => {
    resetAll();
    onClose();
  };

  // Entidades resueltas para vista previa (Columna 1)
  const activeEquipo = useMemo(
    () => (selectedEquipoId ? equipos.find((e) => String(e.id) === selectedEquipoId) || null : null),
    [equipos, selectedEquipoId]
  );

  const activeEquipoDestino = useMemo(
    () => (equipoDestinoId ? equipos.find((e) => String(e.id) === equipoDestinoId) || null : null),
    [equipos, equipoDestinoId]
  );

  const selectedFuncionario = useMemo(
    () =>
      selectedFuncionarioId
        ? funcionarios.find((f) => String(f.id) === selectedFuncionarioId) || null
        : null,
    [funcionarios, selectedFuncionarioId]
  );

  const selectedReceptor = useMemo(
    () => (receptorId ? funcionarios.find((f) => String(f.id) === receptorId) || null : null),
    [funcionarios, receptorId]
  );

  // Selectores minimalistas (Regla 13.1: solo dato principal)
  const equipoOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...equipos.map((eq) => ({ value: String(eq.id), label: eq.numero_etiqueta })),
    ],
    [equipos]
  );

  const agenciasOptions = useMemo(() => {
    const map = new Map<number, string>();
    funcionarios.forEach((f) => {
      if (f.agencia?.id && f.agencia?.nombre) {
        map.set(f.agencia.id, f.agencia.nombre);
      }
    });
    return [
      { value: '', label: 'Todas las agencias' },
      ...Array.from(map.entries()).map(([id, nombre]) => ({ value: String(id), label: nombre })),
    ];
  }, [funcionarios]);

  const funcionarioOptions = useMemo(() => {
    let list = funcionarios.filter((f) => f.estado);
    if (categoria === 'asignacion' && selectedAgenciaFiltro) {
      list = list.filter((f) => String(f.agenciaId) === selectedAgenciaFiltro);
    }
    return [
      { value: '', label: categoria === 'bitacora' ? 'Sin funcionario' : 'Seleccionar...' },
      ...list.map((f) => ({ value: String(f.id), label: f.nombre })),
    ];
  }, [funcionarios, categoria, selectedAgenciaFiltro]);

  const receptorOptions = useMemo(
    () => [
      { value: '', label: 'Seleccionar...' },
      ...funcionarios
        .filter((f) => f.estado)
        .map((f) => ({ value: String(f.id), label: f.nombre })),
    ],
    [funcionarios]
  );

  const tecnicoOptions = useMemo(
    () => [
      { value: '', label: 'Sin asignar' },
      ...users.filter((u) => u.isActive).map((u) => ({ value: String(u.id), label: u.name })),
    ],
    [users]
  );

  const tipoServicioOptions = useMemo(
    () => [
      ...BASE_TIPO_SERVICIO_OPTIONS,
      ...customTipos.map((t) => ({ value: `custom:${t}`, label: t })),
    ],
    [customTipos]
  );

  const motivosOptions = useMemo(
    () => [
      ...BASE_MOTIVOS_ASIGNACION.map((m) => ({ value: m, label: m })),
      ...customMotivos.map((m) => ({ value: m, label: m })),
    ],
    [customMotivos]
  );

  const handleSaveCustomTipo = () => {
    const clean = nuevoTipoInput.trim();
    if (!clean) return;
    const baseMatch = BASE_TIPO_SERVICIO_OPTIONS.find(
      (o) => o.label.toLowerCase() === clean.toLowerCase()
    );
    if (baseMatch) {
      setSelectedTipoServicio(baseMatch.value);
    } else if (customTipos.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      const existing = customTipos.find((t) => t.toLowerCase() === clean.toLowerCase())!;
      setSelectedTipoServicio(`custom:${existing}`);
    } else {
      const next = [...customTipos, clean];
      setCustomTipos(next);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CUSTOM_TIPOS_STORAGE_KEY, JSON.stringify(next));
      }
      setSelectedTipoServicio(`custom:${clean}`);
    }
    setNuevoTipoInput('');
    setIsAddingTipo(false);
  };

  const handleSaveCustomMotivo = () => {
    const clean = nuevoMotivoInput.trim();
    if (!clean) return;
    const baseMatch = BASE_MOTIVOS_ASIGNACION.find(
      (m) => m.toLowerCase() === clean.toLowerCase()
    );
    if (baseMatch) {
      setMotivoAsignacion(baseMatch);
    } else if (customMotivos.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      const existing = customMotivos.find((m) => m.toLowerCase() === clean.toLowerCase())!;
      setMotivoAsignacion(existing);
    } else {
      const next = [...customMotivos, clean];
      setCustomMotivos(next);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CUSTOM_MOTIVOS_STORAGE_KEY, JSON.stringify(next));
      }
      setMotivoAsignacion(clean);
    }
    setNuevoMotivoInput('');
    setIsAddingMotivo(false);
  };

  const handleAddObservacion = () => {
    const clean = observacionInput.trim();
    if (!clean) return;
    setObservaciones((prev) => [...prev, clean]);
    setObservacionInput('');
  };

  const handleRemoveObservacion = (idx: number) => {
    setObservaciones((prev) => prev.filter((_, i) => i !== idx));
  };

  const renderEquipmentIcon = (tipoNombre?: string) => {
    const t = (tipoNombre || '').toLowerCase();
    if (t.includes('monitor') || t.includes('pantalla')) {
      return <Monitor className="w-9 h-9 text-[#0078d4] opacity-80" />;
    }
    if (t.includes('impresora') || t.includes('printer')) {
      return <Printer className="w-9 h-9 text-indigo-500 opacity-80" />;
    }
    if (t.includes('celular') || t.includes('movil') || t.includes('telefono')) {
      return <Smartphone className="w-9 h-9 text-[#107c10] opacity-80" />;
    }
    if (t.includes('servidor') || t.includes('server')) {
      return <HardDrive className="w-9 h-9 text-[#8764b8] opacity-80" />;
    }
    return <Laptop className="w-9 h-9 text-[#0078d4] opacity-80" />;
  };

  // ── Objetos de Vista Previa PDF ─────────────────────────────────────────────
  const previewOrden = useMemo<OrdenWithRelations>(() => {
    const now = new Date();
    const customLabel = selectedTipoServicio.startsWith('custom:')
      ? selectedTipoServicio.slice('custom:'.length)
      : undefined;
    const baseTipo: TipoServicio = selectedTipoServicio.startsWith('custom:')
      ? 'reparacion'
      : (selectedTipoServicio as TipoServicio);

    const specs: Record<string, unknown> = {};
    if (observaciones.length > 0) specs.observaciones = observaciones;
    if (customLabel) specs.tipo_servicio_personalizado = customLabel;
    if (cerrarDirectamente && solucionAplicada.trim()) {
      specs.solucion_aplicada = solucionAplicada.trim();
    }

    return {
      id: 0,
      numero_orden: 'ORD-BORRADOR',
      fecha: now,
      estado: cerrarDirectamente ? 'finalizado' : 'creado',
      tipo_servicio: baseTipo,
      prioridad,
      diagnostico_inicial: diagnosticoInicial || null,
      fecha_estimada_entrega: fechaEstimada ? new Date(fechaEstimada) : null,
      especificaciones: Object.keys(specs).length > 0 ? specs : null,
      id_recepcion: 1,
      id_tecnico: selectedTecnicoId ? Number(selectedTecnicoId) : null,
      id_equipo: activeEquipo?.id || 0,
      id_funcionario: selectedFuncionario?.id || 0,
      createdAt: now,
      updatedAt: now,
      recepcionista: {
        id: 1,
        name: 'Ventanilla TI',
        username: 'soporte.ti',
        email: 'soporte@diaconia.com',
      },
      tecnico: selectedTecnicoId
        ? users.find((u) => String(u.id) === selectedTecnicoId) || null
        : null,
      equipo: activeEquipo
        ? {
            id: activeEquipo.id,
            numero_etiqueta: activeEquipo.numero_etiqueta,
            numero_serie: activeEquipo.numero_serie,
            imagen: activeEquipo.imagen,
            marca: activeEquipo.marca || { id: 0, nombre: 'S/M' },
            modelo: activeEquipo.modelo || { id: 0, nombre: 'S/M' },
            tipo_equipo: activeEquipo.tipo_equipo || { id: 0, nombre: 'Equipo TI' },
          }
        : {
            id: 0,
            numero_etiqueta: '00-00000',
            numero_serie: 'S/N',
            marca: { id: 0, nombre: 'Genérica' },
            modelo: { id: 0, nombre: 'General' },
            tipo_equipo: { id: 0, nombre: 'Equipo Informático' },
          },
      funcionario: selectedFuncionario
        ? {
            id: selectedFuncionario.id,
            nombre: selectedFuncionario.nombre,
            correo: selectedFuncionario.correo,
            telefono: selectedFuncionario.telefono,
            departamento_area: selectedFuncionario.departamento_area,
            agencia: selectedFuncionario.agencia,
            cargo: selectedFuncionario.cargo,
          }
        : { id: 0, nombre: 'Solicitante no especificado' },
    };
  }, [
    selectedTipoServicio,
    observaciones,
    cerrarDirectamente,
    solucionAplicada,
    prioridad,
    diagnosticoInicial,
    fechaEstimada,
    selectedTecnicoId,
    activeEquipo,
    selectedFuncionario,
    users,
  ]);

  const previewActaEquipo = useMemo<EquipoWithRelations | null>(() => {
    if (equipoActaGuardado) return equipoActaGuardado;
    if (!activeEquipo) return null;
    const isDevolucion = tipoAccionAsignacion === 'devolver';
    return {
      ...activeEquipo,
      observaciones:
        observaciones.length > 0 ? observaciones.join(' · ') : activeEquipo.observaciones,
      funcionario_id: isDevolucion
        ? null
        : selectedFuncionario?.id ?? activeEquipo.funcionario_id,
      funcionario: isDevolucion
        ? selectedReceptor || null
        : selectedFuncionario || activeEquipo.funcionario,
    };
  }, [
    equipoActaGuardado,
    activeEquipo,
    tipoAccionAsignacion,
    observaciones,
    selectedFuncionario,
    selectedReceptor,
  ]);

  // ── Envío unificado según categoría seleccionada ────────────────────────────
  const isSubmitting =
    createOrdenMutation.isPending ||
    updateEquipoMutation.isPending ||
    createBitacoraMutation.isPending;

  const handleFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!selectedEquipoId) {
      errs.equipo = 'Debe seleccionar un equipo';
    }

    if (categoria === 'servicio') {
      if (!selectedFuncionarioId) errs.funcionario = 'Debe seleccionar un funcionario';
      if (cerrarDirectamente && !solucionAplicada.trim()) {
        errs.solucion = 'Registre la solución aplicada para cerrar';
      }
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        showToast.error(Object.values(errs)[0]);
        return;
      }

      try {
        const customLabel = selectedTipoServicio.startsWith('custom:')
          ? selectedTipoServicio.slice('custom:'.length)
          : undefined;
        const baseTipo: TipoServicio = selectedTipoServicio.startsWith('custom:')
          ? 'reparacion'
          : (selectedTipoServicio as TipoServicio);

        const specs: Record<string, unknown> = {};
        if (observaciones.length > 0) specs.observaciones = observaciones;
        if (customLabel) specs.tipo_servicio_personalizado = customLabel;
        if (cerrarDirectamente && solucionAplicada.trim()) {
          specs.solucion_aplicada = solucionAplicada.trim();
        }

        const payload: CreateOrdenPayload = {
          estado: cerrarDirectamente ? 'finalizado' : 'creado',
          tipo_servicio: baseTipo,
          prioridad,
          diagnostico_inicial: diagnosticoInicial.trim() || null,
          fecha_estimada_entrega: fechaEstimada ? new Date(fechaEstimada) : null,
          especificaciones: Object.keys(specs).length > 0 ? specs : undefined,
          id_recepcion: 1,
          id_tecnico: selectedTecnicoId ? Number(selectedTecnicoId) : null,
          id_equipo: Number(selectedEquipoId),
          id_funcionario: Number(selectedFuncionarioId),
        };

        const res = await createOrdenMutation.mutateAsync(payload);
        if (res.success) {
          showToast.success(
            cerrarDirectamente
              ? 'Orden registrada y cerrada exitosamente'
              : 'Orden de servicio registrada exitosamente'
          );
          handleClose();
        } else {
          showToast.error(res.error?.message ?? 'Error al registrar orden');
        }
      } catch {
        showToast.error('Error al procesar la orden');
      }
      return;
    }

    if (categoria === 'asignacion') {
      const isDevolucion = tipoAccionAsignacion === 'devolver';
      if (!isDevolucion && !selectedFuncionarioId) {
        errs.funcionario = 'Seleccione el funcionario custodio';
      }
      if (isDevolucion && !receptorId) {
        errs.receptor = 'Seleccione el receptor en almacén';
      }
      if (!motivoAsignacion.trim()) {
        errs.motivo = 'Seleccione o ingrese un motivo';
      }
      if (Object.keys(errs).length > 0 || !activeEquipo) {
        setFieldErrors(errs);
        showToast.error(Object.values(errs)[0] ?? 'Complete los campos obligatorios');
        return;
      }

      try {
        let currentHistorial: AsignacionMovimiento[] = [];
        let parsedSpecs: Record<string, unknown> = {};
        if (activeEquipo.especificaciones) {
          try {
            parsedSpecs =
              typeof activeEquipo.especificaciones === 'string'
                ? (JSON.parse(activeEquipo.especificaciones) as Record<string, unknown>)
                : { ...activeEquipo.especificaciones };
            if (Array.isArray(parsedSpecs.historial_asignaciones)) {
              currentHistorial = parsedSpecs.historial_asignaciones as AsignacionMovimiento[];
            }
          } catch {
            currentHistorial = [];
          }
        }

        const isReasignacion = Boolean(activeEquipo.funcionario_id && !isDevolucion);
        const areaNombre =
          AREAS_RETORNO_OPTIONS.find((a) => a.value === areaRetorno)?.label ||
          'Almacén Central TI';
        const finalObs = observaciones.length > 0 ? observaciones.join(' · ') : undefined;

        const nuevoMovimiento: AsignacionMovimiento = {
          id: `asig-${Date.now()}`,
          fecha: fechaAsignacion,
          tipo: isDevolucion
            ? 'devolucion_almacen'
            : isReasignacion
              ? 'reasignacion'
              : 'asignacion',
          funcionario_nombre: isDevolucion
            ? `Recibido por: ${selectedReceptor?.nombre || 'Técnico TI'} (${areaNombre})`
            : selectedFuncionario?.nombre || 'Funcionario Asignado',
          cargo_nombre: isDevolucion
            ? selectedReceptor?.cargo?.nombre || 'Receptor de Stock'
            : selectedFuncionario?.cargo?.nombre ||
              selectedFuncionario?.departamento_area ||
              undefined,
          agencia_nombre: isDevolucion ? areaNombre : selectedFuncionario?.agencia?.nombre,
          motivo: isDevolucion
            ? `Devolución a ${areaNombre} - ${motivoAsignacion}`
            : motivoAsignacion,
          observaciones: finalObs,
        };

        const updatedSpecs = {
          ...parsedSpecs,
          historial_asignaciones: [...currentHistorial, nuevoMovimiento],
          ultimo_movimiento: nuevoMovimiento,
        };

        const res = await updateEquipoMutation.mutateAsync({
          id: activeEquipo.id,
          data: {
            funcionario_id: isDevolucion ? null : Number(selectedFuncionarioId),
            observaciones: finalObs ?? activeEquipo.observaciones,
            especificaciones: updatedSpecs,
          },
        });

        if (res.success) {
          showToast.success(
            isDevolucion
              ? 'Equipo devuelto a almacén TI'
              : isReasignacion
                ? 'Equipo reasignado correctamente'
                : 'Equipo asignado correctamente'
          );

          if (generarActaPdf) {
            setEquipoActaGuardado({
              ...activeEquipo,
              observaciones: finalObs ?? activeEquipo.observaciones,
              funcionario_id: isDevolucion ? null : Number(selectedFuncionarioId),
              funcionario: isDevolucion ? selectedReceptor || null : selectedFuncionario || null,
              especificaciones: updatedSpecs,
            });
            setIsActaPreviewOpen(true);
          } else {
            handleClose();
          }
        } else {
          showToast.error(res.error?.message ?? 'Error al registrar la asignación');
        }
      } catch {
        showToast.error('Error al procesar el movimiento de custodia');
      }
      return;
    }

    // categoria === 'bitacora'
    const isTrasvase = tipoEventoBit === 'trasvase_pieza';
    const needsComponente = isTrasvase || tipoEventoBit === 'cambio_repuesto';

    if (isTrasvase && !equipoDestinoId) {
      errs.equipoDestino = 'Seleccione el equipo destino';
    }
    if (isTrasvase && equipoDestinoId && equipoDestinoId === selectedEquipoId) {
      errs.equipoDestino = 'El equipo destino debe ser distinto al origen';
    }
    if (tipoEventoBit === 'prestamo' && !selectedFuncionarioId) {
      errs.funcionario = 'Seleccione el funcionario prestatario';
    }
    if (!tituloBit.trim() || tituloBit.trim().length < 3) {
      errs.titulo = 'Ingrese un título (mín. 3 caracteres)';
    }
    if (needsComponente && !componenteBit.trim()) {
      errs.componente = 'Especifique la pieza o componente';
    }
    if (!descripcionBit.trim() || descripcionBit.trim().length < 5) {
      errs.descripcion = 'Ingrese una descripción técnica (mín. 5 caracteres)';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      showToast.error(Object.values(errs)[0]);
      return;
    }

    try {
      const res = await createBitacoraMutation.mutateAsync({
        tipo_evento: tipoEventoBit,
        estado: estadoBit,
        titulo: tituloBit.trim(),
        descripcion: descripcionBit.trim(),
        componente: componenteBit.trim() || null,
        observaciones: observaciones.length > 0 ? observaciones.join('\n') : null,
        fecha_retorno_estimada: fechaRetornoBit ? new Date(fechaRetornoBit) : null,
        equipo_id: Number(selectedEquipoId),
        equipo_destino_id: isTrasvase && equipoDestinoId ? Number(equipoDestinoId) : null,
        funcionario_id: selectedFuncionarioId ? Number(selectedFuncionarioId) : null,
        tecnico_id: selectedTecnicoId ? Number(selectedTecnicoId) : null,
      });

      if (res.success) {
        showToast.success('Movimiento registrado en bitácora');
        handleClose();
      } else {
        showToast.error(res.error?.message ?? 'Error al registrar movimiento');
      }
    } catch {
      showToast.error('Error al procesar el registro');
    }
  };

  const activePrioridadMeta =
    PRIORIDAD_LEVELS.find((p) => p.value === prioridad) || PRIORIDAD_LEVELS[0];
  const isTrasvase = categoria === 'bitacora' && tipoEventoBit === 'trasvase_pieza';
  const showComponente =
    categoria === 'bitacora' &&
    (tipoEventoBit === 'trasvase_pieza' || tipoEventoBit === 'cambio_repuesto');
  const showFechaRetorno =
    categoria === 'bitacora' && (tipoEventoBit === 'prestamo' || tipoEventoBit === 'laboratorio');

  const previewPerson =
    categoria === 'asignacion' && tipoAccionAsignacion === 'devolver'
      ? selectedReceptor
      : selectedFuncionario;

  const submitLabel =
    categoria === 'servicio'
      ? 'Crear Orden'
      : categoria === 'asignacion'
        ? tipoAccionAsignacion === 'devolver'
          ? 'Confirmar Devolución'
          : 'Registrar Asignación'
        : 'Registrar Movimiento';

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="4xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <form
          onSubmit={handleFormSubmit}
          aria-labelledby="modal-unified-orden-title"
          autoComplete="off"
          noValidate
          className="flex flex-col text-xs h-full"
        >
          {/* Cabecera directa con selector de tipo de operación integrado */}
          <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] dark:text-[#a3c9ff] shrink-0">
                {categoria === 'servicio' ? (
                  <Wrench className="w-4 h-4" />
                ) : categoria === 'asignacion' ? (
                  <ArrowRightLeft className="w-4 h-4" />
                ) : (
                  <BookOpen className="w-4 h-4" />
                )}
              </div>
              <h3
                id="modal-unified-orden-title"
                className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tracking-tight"
              >
                Nueva Orden de Servicio
              </h3>
            </div>

            {/* Selector segmentado de operación (radio group accesible) */}
            <fieldset className="border-0 p-0 m-0">
              <legend className="sr-only">Tipo de operación</legend>
              <div
                role="radiogroup"
                aria-label="Tipo de operación"
                className="inline-flex items-center gap-1 p-0.5 rounded-[6px] bg-[#f4f3f2] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]"
              >
                {CATEGORIA_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const checked = categoria === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold cursor-pointer transition-all select-none ${
                        checked
                          ? 'bg-[#0078d4] text-white shadow-2xs'
                          : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-white/70 dark:hover:bg-[#1f2120]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="categoria_operacion"
                        value={opt.value}
                        checked={checked}
                        onChange={() => {
                          setCategoria(opt.value);
                          setFieldErrors({});
                        }}
                        className="sr-only"
                      />
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar modal"
              className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#1a1c1c] dark:text-[#a19f9d] dark:hover:text-white hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Contenedor Grid 3 Columnas (Cero scroll) */}
          <div className="bg-[#faf9f8] dark:bg-[#141515] p-3 flex-1 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch h-full">
              {/* ══════════ COLUMNA 1: ACTIVO TI & SOLICITANTE / DESTINO ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <Monitor className="w-3.5 h-3.5 text-[#0078d4]" />
                  <span>
                    {isTrasvase
                      ? 'Equipos del Trasvase'
                      : categoria === 'asignacion'
                        ? 'Activo TI y Custodia'
                        : 'Activo TI e Involucrado'}
                  </span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-start">
                  {/* Tarjeta Equipo Principal */}
                  {activeEquipo ? (
                    <div className="bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5 relative h-20 rounded-[4px] border border-[#edebe9] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] p-1 flex items-center justify-center overflow-hidden">
                          {activeEquipo.imagen ? (
                            <img
                              src={activeEquipo.imagen}
                              alt={activeEquipo.numero_etiqueta}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            renderEquipmentIcon(activeEquipo.tipo_equipo?.nombre)
                          )}
                          <span className="absolute bottom-1 left-1 bg-slate-900/70 text-white text-[9px] font-semibold px-1 py-0.5 rounded-[3px] flex items-center gap-0.5">
                            <Camera className="w-2.5 h-2.5" /> 1/1
                          </span>
                        </div>

                        <div className="col-span-7 space-y-1 min-w-0">
                          <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold uppercase rounded-[4px] bg-[#eff6fc] text-[#0078d4] dark:bg-[#002e5a]/60 dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
                            {isTrasvase ? 'ORIGEN' : 'ACTIVO TI'}
                          </span>
                          <p className="font-mono text-sm font-black text-[#1a1c1c] dark:text-[#f1f0ef] leading-none">
                            {activeEquipo.numero_etiqueta}
                          </p>
                          <div className="text-[10.5px] text-[#605e5c] dark:text-[#c0c7d4] leading-snug">
                            <strong className="text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                              {activeEquipo.tipo_equipo?.nombre || 'Equipo'} ·{' '}
                              {activeEquipo.marca?.nombre || 'S/M'}
                            </strong>
                            <div className="font-mono text-[10px] text-[#605e5c] dark:text-[#a19f9d] break-all">
                              S/N: {activeEquipo.numero_serie || 'Sin serie'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-start gap-1.5 text-[11px]">
                        <Laptop className="w-3.5 h-3.5 text-[#0078d4] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 leading-snug">
                          <span className="text-[#605e5c] dark:text-[#a19f9d] mr-1">Modelo:</span>
                          <strong className="text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                            {activeEquipo.modelo?.nombre || 'General'}
                          </strong>
                        </div>
                      </div>

                      {categoria === 'asignacion' && (
                        <div className="pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between text-[10.5px]">
                          <span className="text-[#605e5c] dark:text-[#a19f9d]">Custodia actual:</span>
                          {activeEquipo.funcionario ? (
                            <span className="font-semibold text-[#107c10] dark:text-emerald-400 truncate max-w-[140px]">
                              {activeEquipo.funcionario.nombre}
                            </span>
                          ) : (
                            <span className="font-semibold text-[#0078d4] dark:text-[#a3c9ff] flex items-center gap-1">
                              <PackageOpen className="w-3 h-3" /> En Almacén
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-[6px] border border-dashed border-[#c0c7d4] dark:border-[#3c4043] bg-[#faf9f8] dark:bg-[#252726]/40 flex flex-col items-center justify-center text-center h-28 text-[#605e5c] dark:text-[#a19f9d]">
                      <Laptop className="w-7 h-7 mb-1 opacity-40" />
                      <span className="text-[11px] font-medium">
                        {isTrasvase ? 'Sin equipo origen' : 'Sin equipo seleccionado'}
                      </span>
                    </div>
                  )}

                  {/* Tarjeta Secundaria: Equipo Destino (Trasvase) o Funcionario / Receptor */}
                  {isTrasvase ? (
                    <div className="space-y-1.5">
                      <div className="flex justify-center">
                        <span className="w-6 h-6 rounded-full bg-[#fde7e9] dark:bg-rose-950/60 text-[#ba1a1a] dark:text-rose-400 flex items-center justify-center">
                          <ArrowRight className="w-3.5 h-3.5 rotate-90" />
                        </span>
                      </div>
                      {activeEquipoDestino ? (
                        <div className="bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#a8e0a4] dark:border-emerald-800 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9.5px] font-bold uppercase text-[#107c10] dark:text-emerald-400">
                              Equipo Destino
                            </span>
                            <span className="font-mono text-xs font-black text-[#107c10] dark:text-emerald-400">
                              {activeEquipoDestino.numero_etiqueta}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                            {activeEquipoDestino.tipo_equipo?.nombre} ·{' '}
                            {activeEquipoDestino.marca?.nombre} {activeEquipoDestino.modelo?.nombre}
                          </div>
                          <div className="text-[10px] font-mono text-[#605e5c] dark:text-[#a19f9d]">
                            S/N: {activeEquipoDestino.numero_serie || 'Sin serie'}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded-[6px] border border-dashed border-[#c0c7d4] dark:border-[#3c4043] bg-[#faf9f8] dark:bg-[#252726]/40 text-center text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
                          Sin equipo destino
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                        <User className="w-3.5 h-3.5 text-[#0078d4]" />
                        <span>
                          {categoria === 'asignacion'
                            ? tipoAccionAsignacion === 'devolver'
                              ? 'Receptor en Almacén'
                              : 'Nuevo Custodio'
                            : categoria === 'bitacora'
                              ? 'Funcionario Relacionado'
                              : 'Solicitante Institucional'}
                        </span>
                      </div>

                      {previewPerson ? (
                        <div className="flex items-center gap-2.5 p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                          <div className="w-9 h-9 rounded-full bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] text-[#0078d4] dark:text-[#a3c9ff] flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <p className="font-bold text-xs text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
                              {previewPerson.nombre}
                            </p>
                            <div className="flex items-center gap-1 text-[10.5px] text-[#605e5c] dark:text-[#a19f9d] truncate">
                              <Briefcase className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {previewPerson.cargo?.nombre || 'Funcionario'} ·{' '}
                                {previewPerson.departamento_area || 'Área'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[10.5px] text-[#605e5c] dark:text-[#a19f9d] truncate">
                              <Building2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {previewPerson.agencia?.nombre || 'Sede Central'}
                              </span>
                            </div>
                            {(previewPerson.correo || previewPerson.telefono) && (
                              <div className="flex items-center gap-1 text-[10px] text-[#605e5c] dark:text-[#a19f9d] truncate">
                                <Mail className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {previewPerson.correo || previewPerson.telefono}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726]/40 border border-dashed border-[#c0c7d4] dark:border-[#3c4043] text-center text-[#605e5c] dark:text-[#a19f9d] text-[10.5px]">
                          {categoria === 'bitacora'
                            ? 'Movimiento interno TI'
                            : 'Sin funcionario seleccionado'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ══════════ COLUMNA 2: PARÁMETROS DINÁMICOS POR OPERACIÓN ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <Settings className="w-3.5 h-3.5 text-[#0078d4]" />
                  <span>
                    {categoria === 'servicio'
                      ? 'Parámetros del Servicio'
                      : categoria === 'asignacion'
                        ? 'Parámetros de Custodia'
                        : 'Parámetros del Movimiento'}
                  </span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-start">
                  {/* ── CAMPOS: SERVICIO TÉCNICO ── */}
                  {categoria === 'servicio' && (
                    <>
                      <Select
                        id="orden-funcionario-select"
                        label="Funcionario Solicitante *"
                        size="sm"
                        searchable
                        leftIcon={<User className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={funcionarioOptions}
                        value={selectedFuncionarioId}
                        onChange={(e) => {
                          setSelectedFuncionarioId(String(e.target.value));
                          clearError('funcionario');
                        }}
                        error={fieldErrors.funcionario}
                      />

                      <Select
                        id="orden-equipo-select"
                        label="Equipo Institucional *"
                        size="sm"
                        searchable
                        leftIcon={<Monitor className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={equipoOptions}
                        value={selectedEquipoId}
                        onChange={(e) => {
                          setSelectedEquipoId(String(e.target.value));
                          clearError('equipo');
                        }}
                        error={fieldErrors.equipo}
                      />

                      <div className="space-y-1.5">
                        <div className="flex items-end gap-1.5">
                          <div className="flex-1 min-w-0">
                            <Select
                              id="orden-tipo-servicio"
                              label="Tipo de Servicio *"
                              size="sm"
                              searchable={false}
                              clearable={false}
                              leftIcon={<Wrench className="w-3.5 h-3.5 text-[#0078d4]" />}
                              options={tipoServicioOptions}
                              value={selectedTipoServicio}
                              onChange={(e) => setSelectedTipoServicio(String(e.target.value))}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsAddingTipo((p) => !p)}
                            title="Agregar tipo de servicio"
                            className={`h-8 w-8 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                              isAddingTipo
                                ? 'bg-[#0078d4] text-white border-[#0078d4]'
                                : 'bg-[#faf9f8] dark:bg-[#252726] text-[#605e5c] dark:text-[#c0c7d4] border-[#c0c7d4] dark:border-[#3c4043] hover:border-[#0078d4] hover:text-[#0078d4]'
                            }`}
                          >
                            {isAddingTipo ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {isAddingTipo && (
                          <div className="flex items-center gap-1.5 p-1.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                            <input
                              type="text"
                              value={nuevoTipoInput}
                              onChange={(e) => setNuevoTipoInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                  e.preventDefault();
                                  handleSaveCustomTipo();
                                }
                              }}
                              className="flex-1 h-7 px-2 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4]"
                            />
                            <button
                              type="button"
                              onClick={handleSaveCustomTipo}
                              className="h-7 px-2 rounded-[4px] bg-[#0078d4] hover:bg-[#005faa] text-white text-[11px] font-semibold flex items-center shrink-0"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Prioridad como barra segmentada interactiva (Regla 13.2) */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                            Prioridad <span className="text-[#ba1a1a]">*</span>
                          </span>
                          <span className={`text-[10.5px] font-bold ${activePrioridadMeta.activeText}`}>
                            {activePrioridadMeta.label}
                          </span>
                        </div>
                        <div className="p-1.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1.5">
                          <div className="grid grid-cols-4 gap-1 h-2 rounded-full overflow-hidden bg-[#edebe9] dark:bg-[#2f3130] p-0.5">
                            {PRIORIDAD_LEVELS.map((lvl) => (
                              <div
                                key={lvl.value}
                                className={`h-full rounded-full transition-all duration-200 ${
                                  lvl.step <= activePrioridadMeta.step
                                    ? activePrioridadMeta.barColor
                                    : 'bg-transparent'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {PRIORIDAD_LEVELS.map((lvl) => {
                              const isSelected = prioridad === lvl.value;
                              return (
                                <button
                                  key={lvl.value}
                                  type="button"
                                  onClick={() => setPrioridad(lvl.value)}
                                  className={`py-1 px-1 rounded-[4px] text-[10.5px] font-semibold border transition-all text-center ${
                                    isSelected
                                      ? `${lvl.activeBg} ${lvl.activeText}`
                                      : 'border-transparent text-[#605e5c] dark:text-[#a19f9d] hover:bg-white dark:hover:bg-[#1f2120]'
                                  }`}
                                >
                                  {lvl.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          id="orden-tecnico"
                          label="Técnico Responsable"
                          size="sm"
                          searchable={false}
                          leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#0078d4]" />}
                          options={tecnicoOptions}
                          value={selectedTecnicoId}
                          onChange={(e) => setSelectedTecnicoId(String(e.target.value))}
                        />
                        <Input
                          id="orden-fecha-estimada"
                          type="date"
                          label="Fecha Estimada"
                          size="sm"
                          leftIcon={<Clock className="w-3.5 h-3.5 text-[#0078d4]" />}
                          value={fechaEstimada}
                          onChange={(e) => setFechaEstimada(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  {/* ── CAMPOS: ASIGNACIÓN / CUSTODIA ── */}
                  {categoria === 'asignacion' && (
                    <>
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[6px] bg-[#f4f3f2] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                        <button
                          type="button"
                          onClick={() => {
                            setTipoAccionAsignacion('asignar');
                            setFieldErrors({});
                          }}
                          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[4px] text-[11px] font-semibold transition-all ${
                            tipoAccionAsignacion === 'asignar'
                              ? 'bg-[#0078d4] text-white shadow-2xs'
                              : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c]'
                          }`}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Asignar / Mover</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTipoAccionAsignacion('devolver');
                            setFieldErrors({});
                          }}
                          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[4px] text-[11px] font-semibold transition-all ${
                            tipoAccionAsignacion === 'devolver'
                              ? 'bg-[#d83b01] text-white shadow-2xs'
                              : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c]'
                          }`}
                        >
                          <Warehouse className="w-3.5 h-3.5" />
                          <span>Devolver Almacén</span>
                        </button>
                      </div>

                      <Select
                        id="asig-equipo-select"
                        label="Equipo Institucional *"
                        size="sm"
                        searchable
                        leftIcon={<Monitor className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={equipoOptions}
                        value={selectedEquipoId}
                        onChange={(e) => {
                          setSelectedEquipoId(String(e.target.value));
                          clearError('equipo');
                        }}
                        error={fieldErrors.equipo}
                      />

                      {tipoAccionAsignacion === 'asignar' ? (
                        <>
                          <Select
                            id="asig-agencia-filter"
                            label="Filtrar por Agencia"
                            size="sm"
                            searchable={false}
                            leftIcon={<Building2 className="w-3.5 h-3.5 text-[#605e5c]" />}
                            options={agenciasOptions}
                            value={selectedAgenciaFiltro}
                            onChange={(e) => setSelectedAgenciaFiltro(String(e.target.value))}
                          />
                          <Select
                            id="asig-funcionario-select"
                            label="Nuevo Custodio *"
                            size="sm"
                            searchable
                            leftIcon={<User className="w-3.5 h-3.5 text-[#0078d4]" />}
                            options={funcionarioOptions}
                            value={selectedFuncionarioId}
                            onChange={(e) => {
                              setSelectedFuncionarioId(String(e.target.value));
                              clearError('funcionario');
                            }}
                            error={fieldErrors.funcionario}
                          />
                        </>
                      ) : (
                        <>
                          <Select
                            id="asig-area-retorno"
                            label="Área de Retorno *"
                            size="sm"
                            searchable={false}
                            clearable={false}
                            leftIcon={<Warehouse className="w-3.5 h-3.5 text-[#d83b01]" />}
                            options={AREAS_RETORNO_OPTIONS}
                            value={areaRetorno}
                            onChange={(e) => setAreaRetorno(String(e.target.value))}
                          />
                          <Select
                            id="asig-receptor-select"
                            label="Receptor en Almacén *"
                            size="sm"
                            searchable
                            leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#107c10]" />}
                            options={receptorOptions}
                            value={receptorId}
                            onChange={(e) => {
                              setReceptorId(String(e.target.value));
                              clearError('receptor');
                            }}
                            error={fieldErrors.receptor}
                          />
                        </>
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-end gap-1.5">
                          <div className="flex-1 min-w-0">
                            <Select
                              id="asig-motivo"
                              label="Motivo *"
                              size="sm"
                              searchable={false}
                              clearable={false}
                              options={motivosOptions}
                              value={motivoAsignacion}
                              onChange={(e) => {
                                setMotivoAsignacion(String(e.target.value));
                                clearError('motivo');
                              }}
                              error={fieldErrors.motivo}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsAddingMotivo((p) => !p)}
                            title="Agregar motivo"
                            className={`h-8 w-8 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                              isAddingMotivo
                                ? 'bg-[#0078d4] text-white border-[#0078d4]'
                                : 'bg-[#faf9f8] dark:bg-[#252726] text-[#605e5c] border-[#c0c7d4] dark:border-[#3c4043] hover:border-[#0078d4] hover:text-[#0078d4]'
                            }`}
                          >
                            {isAddingMotivo ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {isAddingMotivo && (
                          <div className="flex items-center gap-1.5 p-1.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                            <input
                              type="text"
                              value={nuevoMotivoInput}
                              onChange={(e) => setNuevoMotivoInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                  e.preventDefault();
                                  handleSaveCustomMotivo();
                                }
                              }}
                              className="flex-1 h-7 px-2 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4]"
                            />
                            <button
                              type="button"
                              onClick={handleSaveCustomMotivo}
                              className="h-7 px-2 rounded-[4px] bg-[#0078d4] hover:bg-[#005faa] text-white text-[11px] font-semibold flex items-center shrink-0"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <Input
                        id="asig-fecha"
                        type="date"
                        label="Fecha de Movimiento *"
                        size="sm"
                        leftIcon={<Calendar className="w-3.5 h-3.5 text-[#0078d4]" />}
                        value={fechaAsignacion}
                        onChange={(e) => setFechaAsignacion(e.target.value)}
                      />
                    </>
                  )}

                  {/* ── CAMPOS: BITÁCORA INTERNA ── */}
                  {categoria === 'bitacora' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          id="bit-tipo"
                          label="Tipo de Flujo *"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          value={tipoEventoBit}
                          options={[
                            { value: 'recepcion_tecnico', label: 'Recepción a Técnico' },
                            { value: 'laboratorio', label: 'En Laboratorio' },
                            { value: 'prestamo', label: 'Préstamo Temporal' },
                            { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
                            { value: 'cambio_repuesto', label: 'Cambio Repuesto' },
                            { value: 'observacion', label: 'Observación' },
                          ]}
                          onChange={(e) => {
                            const nextTipo = e.target.value as TipoEventoBitacora;
                            setTipoEventoBit(nextTipo);
                            setEstadoBit(BITACORA_DEFAULT_ESTADO[nextTipo]);
                            if (nextTipo !== 'trasvase_pieza') setEquipoDestinoId('');
                            clearError('equipoDestino');
                            clearError('componente');
                          }}
                        />

                        <Select
                          id="bit-estado"
                          label="Estado *"
                          size="sm"
                          searchable={false}
                          clearable={false}
                          value={estadoBit}
                          options={[
                            { value: 'activo', label: 'Activo' },
                            { value: 'en_laboratorio', label: 'En Laboratorio' },
                            { value: 'prestado', label: 'Prestado' },
                            { value: 'devuelto', label: 'Devuelto' },
                            { value: 'finalizado', label: 'Finalizado' },
                          ]}
                          onChange={(e) => setEstadoBit(e.target.value as EstadoBitacora)}
                        />
                      </div>

                      <Select
                        id="bit-equipo"
                        label={isTrasvase ? 'Equipo Origen *' : 'Equipo TI *'}
                        size="sm"
                        searchable
                        leftIcon={<Laptop className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={equipoOptions}
                        value={selectedEquipoId}
                        onChange={(e) => {
                          setSelectedEquipoId(String(e.target.value));
                          clearError('equipo');
                        }}
                        error={fieldErrors.equipo}
                      />

                      {isTrasvase && (
                        <Select
                          id="bit-equipo-destino"
                          label="Equipo Destino *"
                          size="sm"
                          searchable
                          leftIcon={<Laptop className="w-3.5 h-3.5 text-[#107c10]" />}
                          options={equipoOptions}
                          value={equipoDestinoId}
                          onChange={(e) => {
                            setEquipoDestinoId(String(e.target.value));
                            clearError('equipoDestino');
                          }}
                          error={fieldErrors.equipoDestino}
                        />
                      )}

                      <Select
                        id="bit-tecnico"
                        label="Técnico Responsable"
                        size="sm"
                        searchable={false}
                        leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#107c10]" />}
                        options={tecnicoOptions}
                        value={selectedTecnicoId}
                        onChange={(e) => setSelectedTecnicoId(String(e.target.value))}
                      />

                      <Select
                        id="bit-funcionario"
                        label={
                          tipoEventoBit === 'prestamo'
                            ? 'Funcionario Prestatario *'
                            : 'Funcionario Relacionado'
                        }
                        size="sm"
                        searchable
                        leftIcon={<User className="w-3.5 h-3.5 text-[#0078d4]" />}
                        options={funcionarioOptions}
                        value={selectedFuncionarioId}
                        onChange={(e) => {
                          setSelectedFuncionarioId(String(e.target.value));
                          clearError('funcionario');
                        }}
                        error={fieldErrors.funcionario}
                      />

                      {showFechaRetorno && (
                        <Input
                          id="bit-fecha-retorno"
                          label="Fecha Estimada de Retorno"
                          type="date"
                          size="sm"
                          value={fechaRetornoBit}
                          onChange={(e) => setFechaRetornoBit(e.target.value)}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* ══════════ COLUMNA 3: DETALLE, DIAGNÓSTICO Y OBSERVACIONES ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 text-[#1a1c1c] dark:text-[#f1f0ef] font-bold text-xs shrink-0">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#d83b01]" />
                  <span>
                    {categoria === 'servicio'
                      ? 'Diagnóstico y Recepción'
                      : categoria === 'asignacion'
                        ? 'Resumen y Observaciones'
                        : 'Detalle Técnico y Notas'}
                  </span>
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-hidden">
                  {/* Servicio: Falla Reportada */}
                  {categoria === 'servicio' && (
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="orden-diagnostico"
                          className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                        >
                          Falla Reportada
                        </label>
                        <div className="flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-[#d83b01]" />
                          <span className="text-[10px] text-[#605e5c] font-mono">
                            {diagnosticoInicial.length} / 1000
                          </span>
                        </div>
                      </div>
                      <textarea
                        id="orden-diagnostico"
                        maxLength={1000}
                        value={diagnosticoInicial}
                        onChange={(e) => setDiagnosticoInicial(e.target.value)}
                        className={`w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4] resize-none leading-relaxed ${
                          cerrarDirectamente ? 'h-[68px]' : 'h-[108px]'
                        }`}
                      />
                    </div>
                  )}

                  {/* Asignación: Flujo de cambio de custodia */}
                  {categoria === 'asignacion' && (
                    <div className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#605e5c] dark:text-[#a19f9d]">Origen:</span>
                        <strong className="text-[#1a1c1c] dark:text-[#f1f0ef] truncate max-w-[165px]">
                          {activeEquipo?.funcionario?.nombre || 'Almacén TI'}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130]">
                        <span className="text-[#605e5c] dark:text-[#a19f9d]">Destino:</span>
                        <strong className="text-[#0078d4] dark:text-[#a3c9ff] truncate max-w-[165px]">
                          {tipoAccionAsignacion === 'devolver'
                            ? AREAS_RETORNO_OPTIONS.find((a) => a.value === areaRetorno)?.label
                            : selectedFuncionario?.nombre || 'Por definir'}
                        </strong>
                      </div>
                    </div>
                  )}

                  {/* Bitácora: Título, Pieza/Componente y Descripción */}
                  {categoria === 'bitacora' && (
                    <>
                      <Input
                        id="bit-titulo"
                        label="Título del Evento *"
                        size="sm"
                        value={tituloBit}
                        onChange={(e) => {
                          setTituloBit(e.target.value);
                          clearError('titulo');
                        }}
                        error={fieldErrors.titulo}
                      />

                      {showComponente && (
                        <Input
                          id="bit-componente"
                          label="Pieza / Componente *"
                          size="sm"
                          leftIcon={<Cpu className="w-3.5 h-3.5 text-[#d83b01]" />}
                          value={componenteBit}
                          onChange={(e) => {
                            setComponenteBit(e.target.value);
                            clearError('componente');
                          }}
                          error={fieldErrors.componente}
                        />
                      )}

                      <div className="space-y-1">
                        <label
                          htmlFor="bit-descripcion"
                          className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                        >
                          Descripción Técnica <span className="text-[#ba1a1a]">*</span>
                        </label>
                        <textarea
                          id="bit-descripcion"
                          rows={showComponente ? 2 : 3}
                          value={descripcionBit}
                          onChange={(e) => {
                            setDescripcionBit(e.target.value);
                            clearError('descripcion');
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4] resize-none"
                        />
                        {fieldErrors.descripcion && (
                          <span className="text-[10px] font-medium text-[#ba1a1a]">
                            {fieldErrors.descripcion}
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  {/* Lista dinámica de observaciones (compartida por las 3 operaciones) */}
                  <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                    <label
                      htmlFor="unified-obs-input"
                      className="text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
                    >
                      Observaciones
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="unified-obs-input"
                        type="text"
                        value={observacionInput}
                        onChange={(e) => setObservacionInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            handleAddObservacion();
                          }
                        }}
                        className="flex-1 h-8 px-2.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4]"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={handleAddObservacion}
                      >
                        Agregar
                      </Button>
                    </div>

                    {observaciones.length > 0 && (
                      <ul
                        className={`space-y-1 overflow-y-auto pr-0.5 ${
                          cerrarDirectamente || showComponente ? 'max-h-[64px]' : 'max-h-[115px]'
                        }`}
                      >
                        {observaciones.map((obs, idx) => (
                          <li
                            key={`${obs}-${idx}`}
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef]"
                          >
                            <span className="break-words flex-1 leading-snug">{obs}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveObservacion(idx)}
                              aria-label="Eliminar observación"
                              className="text-[#605e5c] hover:text-[#ba1a1a] shrink-0 p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Solución Aplicada (solo Servicio Técnico + Cierre directo) */}
                  {categoria === 'servicio' && cerrarDirectamente && (
                    <div className="space-y-1 shrink-0 pt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                      <label
                        htmlFor="orden-solucion"
                        className="flex items-center gap-1.5 text-[11px] font-bold text-[#107c10] dark:text-emerald-400"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Solución Aplicada <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <textarea
                        id="orden-solucion"
                        value={solucionAplicada}
                        onChange={(e) => {
                          setSolucionAplicada(e.target.value);
                          clearError('solucion');
                        }}
                        className="w-full h-[60px] px-2.5 py-1.5 text-xs rounded-[4px] border border-[#a8e0a4] dark:border-emerald-700 bg-[#dff6dd]/30 dark:bg-emerald-950/20 text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#107c10] resize-none leading-snug"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Pie compacto unificado */}
          <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between gap-3 shrink-0">
            {/* Switch contextual izquierdo */}
            <div>
              {categoria === 'servicio' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={cerrarDirectamente}
                  onClick={() => setCerrarDirectamente((p) => !p)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      cerrarDirectamente ? 'bg-[#107c10]' : 'bg-[#c0c7d4] dark:bg-[#3c4043]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        cerrarDirectamente ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                  <span className="text-xs font-semibold text-[#404752] dark:text-[#c0c7d4]">
                    Cerrar servicio
                  </span>
                </button>
              )}

              {categoria === 'asignacion' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={generarActaPdf}
                  onClick={() => setGenerarActaPdf((p) => !p)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      generarActaPdf ? 'bg-[#0078d4]' : 'bg-[#c0c7d4] dark:bg-[#3c4043]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        generarActaPdf ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                  <span className="text-xs font-semibold text-[#404752] dark:text-[#c0c7d4]">
                    Generar Acta PDF al guardar
                  </span>
                </button>
              )}
            </div>

            {/* Botones de acción derecha */}
            <div className="flex items-center gap-2">
              {categoria === 'servicio' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="w-3.5 h-3.5 text-[#0078d4]" />}
                  onClick={() => setIsOrdenPreviewOpen(true)}
                >
                  Vista Previa
                </Button>
              )}

              {categoria === 'asignacion' && activeEquipo && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="w-3.5 h-3.5 text-[#0078d4]" />}
                  onClick={() => setIsActaPreviewOpen(true)}
                >
                  Vista Previa
                </Button>
              )}

              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={<Send className="w-3.5 h-3.5" />}
                isLoading={isSubmitting}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <OrdenPrintModal
        isOpen={isOrdenPreviewOpen}
        onClose={() => setIsOrdenPreviewOpen(false)}
        orden={previewOrden}
      />

      <AsignacionPrintModal
        isOpen={isActaPreviewOpen}
        onClose={() => {
          setIsActaPreviewOpen(false);
          if (equipoActaGuardado) {
            handleClose();
          }
        }}
        equipo={previewActaEquipo}
      />
    </>
  );
}
