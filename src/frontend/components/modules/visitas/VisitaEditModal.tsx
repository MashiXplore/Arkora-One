// src/frontend/components/modules/visitas/VisitaEditModal.tsx
// Editor completo por pestañas para Informes de Visita a Agencia
// Skills: compact-operational-modals (cero scroll global, cero "Ej:", catálogo +, sin botón Cancelar)

'use client';

import { useState, useMemo } from 'react';
import {
  Modal,
  Tabs,
  Input,
  Select,
  Button,
  Badge,
  showToast,
} from '@/frontend/components/ui';
import {
  useVisitaById,
  useUpdateVisita,
  useEmitirVisita,
  useDevolverVisita,
  useCatalogoTrabajosVisita,
  useCreateCatalogoTrabajo,
  useVisitaTelemetriaAgencia,
} from '@/frontend/hooks/useVisitas';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { useIncidencias } from '@/frontend/hooks/useIncidencias';
import { visitaService } from '@/frontend/services/visita.service';
import {
  buildAntecedentesSugeridos,
  buildReferenciaSugerida,
} from '@/backend/services/visita-precarga.helper';
import { VisitaEquiposTab } from './VisitaEquiposTab';
import { VisitaAnexosTab } from './VisitaAnexosTab';
import { VisitaPrintModal } from './VisitaPrintModal';
import { VisitaCierreModal } from './VisitaCierreModal';
import { VisitaAgenteReportPrintModal } from './VisitaAgenteReportPrintModal';
import {
  FileText,
  Laptop,
  AlertTriangle,
  ListChecks,
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Printer,
  CheckCircle2,
  RotateCcw,
  Upload,
  FileCheck2,
  X,
} from 'lucide-react';
import type {
  AgenciaTelemetriaResumen,
  CategoriaTrabajoVisita,
  VisitaAgenciaWithRelations,
  VisitaEquipoItem,
  VisitaIncidenciaItem,
  VisitaParticipanteItem,
  VisitaRecomendacionItem,
  VisitaTrabajoItem,
} from '@/types/visita.types';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { IncidenciaWithRelations } from '@/types/incidencia.types';

export interface VisitaEditModalProps {
  isOpen: boolean;
  visita: VisitaAgenciaWithRelations | null;
  onClose: () => void;
}

type EditorTabId = 'desarrollo' | 'equipos' | 'incidencias' | 'recomendaciones' | 'anexos';

export function VisitaEditModal({ isOpen, visita, onClose }: VisitaEditModalProps) {
  const { data: liveRes } = useVisitaById(isOpen && visita ? visita.id : null);
  const currentVisita: VisitaAgenciaWithRelations | null =
    liveRes && 'data' in liveRes && liveRes.success ? liveRes.data : visita;

  const { data: telemetriaRes } = useVisitaTelemetriaAgencia(
    currentVisita?.agencia_id ?? null,
    Boolean(isOpen && currentVisita)
  );
  const telemetria = telemetriaRes && 'data' in telemetriaRes ? telemetriaRes.data : null;

  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isCierreOpen, setIsCierreOpen] = useState(false);
  const [isAgenteReportOpen, setIsAgenteReportOpen] = useState(false);

  if (!isOpen || !currentVisita) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="4xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <VisitaEditModalForm
          key={`${currentVisita.id}-${currentVisita.estado}-${String(currentVisita.updatedAt)}`}
          currentVisita={currentVisita}
          telemetria={telemetria}
          onClose={onClose}
          onOpenPrint={() => setIsPrintOpen(true)}
          onOpenCierre={() => setIsCierreOpen(true)}
          onOpenAgenteReport={() => setIsAgenteReportOpen(true)}
        />
      </Modal>

      <VisitaPrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        visita={currentVisita}
        liveTelemetria={telemetria}
      />

      <VisitaCierreModal
        isOpen={isCierreOpen}
        visita={currentVisita}
        onClose={() => setIsCierreOpen(false)}
      />

      <VisitaAgenteReportPrintModal
        isOpen={isAgenteReportOpen}
        onClose={() => setIsAgenteReportOpen(false)}
        telemetria={telemetria}
      />
    </>
  );
}

interface VisitaEditModalFormProps {
  currentVisita: VisitaAgenciaWithRelations;
  telemetria: AgenciaTelemetriaResumen | null;
  onClose: () => void;
  onOpenPrint: () => void;
  onOpenCierre: () => void;
  onOpenAgenteReport: () => void;
}

function VisitaEditModalForm({
  currentVisita,
  telemetria,
  onClose,
  onOpenPrint,
  onOpenCierre,
  onOpenAgenteReport,
}: VisitaEditModalFormProps) {
  const updateMutation = useUpdateVisita();
  const emitirMutation = useEmitirVisita();
  const devolverMutation = useDevolverVisita();
  const { data: catalogoRes } = useCatalogoTrabajosVisita();
  const createCatalogoMutation = useCreateCatalogoTrabajo();
  const { data: eqData } = useEquipos({ pageSize: 500 });
  const { data: incModuloData } = useIncidencias({ pageSize: 100 });

  const catalogo = useMemo(
    () =>
      catalogoRes && 'data' in catalogoRes && Array.isArray(catalogoRes.data)
        ? catalogoRes.data
        : [],
    [catalogoRes]
  );

  const allEquipos: EquipoWithRelations[] = useMemo(
    () =>
      eqData && 'data' in eqData && Array.isArray(eqData.data)
        ? (eqData.data as EquipoWithRelations[])
        : [],
    [eqData]
  );

  const moduloIncidencias: IncidenciaWithRelations[] = useMemo(
    () =>
      incModuloData && 'data' in incModuloData && Array.isArray(incModuloData.data)
        ? (incModuloData.data as IncidenciaWithRelations[])
        : [],
    [incModuloData]
  );

  const [activeTab, setActiveTab] = useState<EditorTabId>('desarrollo');

  const pParaInit = currentVisita.participantes.find((p) => p.rol === 'para');
  const pViaInit = currentVisita.participantes.find((p) => p.rol === 'via');
  const pDeInit = currentVisita.participantes.find((p) => p.rol === 'de');
  const pCcInit = currentVisita.participantes.find((p) => p.rol === 'copia');

  const [fechaVisita, setFechaVisita] = useState(() =>
    new Date(currentVisita.fecha_visita).toISOString().split('T')[0]
  );
  const [incluyeHW, setIncluyeHW] = useState(currentVisita.incluye_mant_hardware);
  const [incluyeSW, setIncluyeSW] = useState(currentVisita.incluye_act_software);
  const [incluyeRev, setIncluyeRev] = useState(currentVisita.incluye_revision);
  const [incluyeInc, setIncluyeInc] = useState(currentVisita.incluye_incidencia);
  const [referencia, setReferencia] = useState(currentVisita.referencia ?? '');
  const [antecedentes, setAntecedentes] = useState(currentVisita.antecedentes ?? '');
  const [introduccion, setIntroduccion] = useState(currentVisita.introduccion ?? '');
  const [incluirAgente, setIncluirAgente] = useState(currentVisita.incluir_reporte_agente);

  const [paraNombre, setParaNombre] = useState(pParaInit?.nombre ?? '');
  const [paraCargo, setParaCargo] = useState(pParaInit?.cargo ?? '');
  const [viaNombre, setViaNombre] = useState(pViaInit?.nombre ?? '');
  const [viaCargo, setViaCargo] = useState(pViaInit?.cargo ?? '');
  const [deNombre, setDeNombre] = useState(pDeInit?.nombre ?? '');
  const [deCargo, setDeCargo] = useState(pDeInit?.cargo ?? '');
  const [ccNombre, setCcNombre] = useState(pCcInit?.nombre ?? '');
  const [ccCargo, setCcCargo] = useState(pCcInit?.cargo ?? '');

  const [equipos, setEquipos] = useState<VisitaEquipoItem[]>(() =>
    currentVisita.equipos.map((e, i) => ({ ...e, orden: i }))
  );
  const [trabajos, setTrabajos] = useState<VisitaTrabajoItem[]>(() =>
    currentVisita.trabajos.map((t, i) => ({ ...t, orden: i }))
  );
  const [recomendaciones, setRecomendaciones] = useState<VisitaRecomendacionItem[]>(() =>
    currentVisita.recomendaciones.map((r, i) => ({ ...r, orden: i }))
  );
  const [incidencias, setIncidencias] = useState<VisitaIncidenciaItem[]>(() =>
    currentVisita.incidencias.map((inc, i) => ({ ...inc, orden: i }))
  );

  // Controles en línea de catálogo de trabajos (+ alta rápida)
  const [selectedTrabajoId, setSelectedTrabajoId] = useState('');
  const [showQuickTrabajo, setShowQuickTrabajo] = useState(false);
  const [quickTrabajoNombre, setQuickTrabajoNombre] = useState('');
  const [quickTrabajoCat, setQuickTrabajoCat] = useState<CategoriaTrabajoVisita>('hardware');

  // Controles de nueva recomendación
  const [newRecText, setNewRecText] = useState('');

  // Controles de nueva incidencia en sitio
  const [incMotivo, setIncMotivo] = useState('');
  const [incEquipoId, setIncEquipoId] = useState('');
  const [incActivoDesc, setIncActivoDesc] = useState('');
  const [incDiagnostico, setIncDiagnostico] = useState('');
  const [incSolucion, setIncSolucion] = useState('');
  const [incModuloId, setIncModuloId] = useState('');

  const isReadOnly = currentVisita.estado !== 'borrador';

  const buildParticipantesPayload = (): VisitaParticipanteItem[] => {
    const list: VisitaParticipanteItem[] = [];
    if (paraNombre.trim()) {
      list.push({ rol: 'para', nombre: paraNombre.trim(), cargo: paraCargo.trim() || null, orden: 0 });
    }
    if (viaNombre.trim()) {
      list.push({ rol: 'via', nombre: viaNombre.trim(), cargo: viaCargo.trim() || null, orden: 1 });
    }
    if (deNombre.trim()) {
      list.push({ rol: 'de', nombre: deNombre.trim(), cargo: deCargo.trim() || null, orden: 2 });
    }
    if (ccNombre.trim()) {
      list.push({ rol: 'copia', nombre: ccNombre.trim(), cargo: ccCargo.trim() || null, orden: 3 });
    }
    return list;
  };

  const persistCurrentDraft = async (): Promise<VisitaAgenciaWithRelations | null> => {
    const res = await updateMutation.mutateAsync({
      id: currentVisita.id,
      payload: {
        fecha_visita: fechaVisita,
        incluye_mant_hardware: incluyeHW,
        incluye_act_software: incluyeSW,
        incluye_revision: incluyeRev,
        incluye_incidencia: incluyeInc,
        referencia:
          referencia.trim() ||
          buildReferenciaSugerida(currentVisita.agencia.nombre, {
            incluye_mant_hardware: incluyeHW,
            incluye_act_software: incluyeSW,
            incluye_revision: incluyeRev,
            incluye_incidencia: incluyeInc,
          }),
        antecedentes: antecedentes.trim() || null,
        introduccion: introduccion.trim() || null,
        incluir_reporte_agente: incluirAgente,
        escanear_agente: incluirAgente,
        participantes: buildParticipantesPayload(),
        equipos: equipos.map((e, i) => ({ ...e, orden: i })),
        trabajos: trabajos.map((t, i) => ({ ...t, orden: i })),
        recomendaciones: recomendaciones.map((r, i) => ({ ...r, orden: i })),
        incidencias: incidencias.map((inc, i) => ({
          motivo: inc.motivo,
          equipo_id: inc.equipo_id,
          activo_descripcion: inc.activo_descripcion,
          diagnostico: inc.diagnostico,
          solucion: inc.solucion,
          incidencia_id: inc.incidencia_id,
          orden: i,
        })),
      },
    });

    if (res.success && res.data) {
      return res.data;
    }
    if (!res.success) {
      showToast.error(res.error?.message ?? 'Error al guardar borrador');
    }
    return null;
  };

  const handleSaveDraft = async () => {
    const saved = await persistCurrentDraft();
    if (saved) {
      showToast.success('Borrador guardado correctamente');
    }
  };

  const handleOpenPreview = async () => {
    if (!isReadOnly) {
      const saved = await persistCurrentDraft();
      if (!saved) return;
    }
    onOpenPrint();
  };

  const handleEmitir = async () => {
    const saved = await persistCurrentDraft();
    if (!saved) return;

    const res = await emitirMutation.mutateAsync(currentVisita.id);
    if (res.success && res.data) {
      showToast.success(`Informe emitido con código ${res.data.codigo}`);
    } else if (!res.success) {
      showToast.error(res.error?.message ?? 'No se pudo emitir el informe');
    }
  };

  const handleDevolver = async () => {
    const res = await devolverMutation.mutateAsync(currentVisita.id);
    if (res.success) {
      showToast.success('Informe devuelto a estado Borrador para edición');
    } else if (!res.success) {
      showToast.error(res.error?.message ?? 'No se pudo devolver a borrador');
    }
  };

  const handleAddTrabajoFromSelect = (catalogoIdStr?: string) => {
    const targetId = catalogoIdStr ?? selectedTrabajoId;
    const item = catalogo.find((c) => String(c.id) === targetId);
    if (!item) return;

    if (trabajos.some((t) => t.descripcion.toLowerCase() === item.nombre.toLowerCase())) {
      showToast.error('Ese trabajo ya está en la lista');
      return;
    }

    setTrabajos((prev) => [
      ...prev,
      {
        categoria: item.categoria,
        descripcion: item.nombre,
        orden: prev.length,
      },
    ]);
    setSelectedTrabajoId('');
  };

  const handleQuickCreateTrabajo = async () => {
    if (!quickTrabajoNombre.trim()) {
      showToast.error('Escribe el nombre del trabajo');
      return;
    }

    const res = await createCatalogoMutation.mutateAsync({
      nombre: quickTrabajoNombre.trim(),
      categoria: quickTrabajoCat,
    });

    if (res.success && res.data) {
      showToast.success('Trabajo agregado al catálogo e informe');
      setTrabajos((prev) => [
        ...prev,
        {
          categoria: res.data.categoria,
          descripcion: res.data.nombre,
          orden: prev.length,
        },
      ]);
      setQuickTrabajoNombre('');
      setShowQuickTrabajo(false);
    } else if (!res.success) {
      showToast.error(res.error?.message ?? 'Error al agregar al catálogo');
    }
  };

  const handleAddRecomendacion = () => {
    const clean = newRecText.trim();
    if (!clean) return;
    setRecomendaciones((prev) => [...prev, { texto: clean, orden: prev.length }]);
    setNewRecText('');
  };

  const handleMoveRecomendacion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= recomendaciones.length) return;
    const copy = [...recomendaciones];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setRecomendaciones(copy.map((r, i) => ({ ...r, orden: i })));
  };

  const handleAddIncidenciaItem = () => {
    if (!incMotivo.trim()) {
      showToast.error('Indica el motivo de la visita por incidencia');
      return;
    }

    const eqObj = incEquipoId ? allEquipos.find((e) => String(e.id) === incEquipoId) : undefined;
    const incModObj = incModuloId
      ? moduloIncidencias.find((i) => String(i.id) === incModuloId)
      : undefined;

    setIncidencias((prev) => [
      ...prev,
      {
        motivo: incMotivo.trim(),
        equipo_id: eqObj?.id ?? null,
        activo_descripcion: incActivoDesc.trim() || null,
        diagnostico: incDiagnostico.trim() || null,
        solucion: incSolucion.trim() || null,
        incidencia_id: incModObj?.id ?? null,
        orden: prev.length,
        equipo: eqObj
          ? {
              id: eqObj.id,
              numero_etiqueta: eqObj.numero_etiqueta,
              tipo_equipo: eqObj.tipo_equipo ? { nombre: eqObj.tipo_equipo.nombre } : undefined,
              marca: eqObj.marca ? { nombre: eqObj.marca.nombre } : undefined,
              modelo: eqObj.modelo ? { nombre: eqObj.modelo.nombre } : undefined,
            }
          : null,
        incidencia: incModObj
          ? {
              id: incModObj.id,
              codigo: incModObj.codigo,
              titulo: incModObj.titulo,
              estado: incModObj.estado,
            }
          : null,
      },
    ]);

    setIncMotivo('');
    setIncEquipoId('');
    setIncActivoDesc('');
    setIncDiagnostico('');
    setIncSolucion('');
    setIncModuloId('');
  };

  const estadoBadge =
    currentVisita.estado === 'cerrado' ? (
      <Badge variant="success">Cerrado (Solo Lectura)</Badge>
    ) : currentVisita.estado === 'emitido' ? (
      <Badge variant="info">Emitido</Badge>
    ) : currentVisita.estado === 'anulado' ? (
      <Badge variant="danger">Anulado</Badge>
    ) : (
      <Badge variant="warning">Borrador</Badge>
    );

  return (
    <>
      {/* Cabecera directa */}
      <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Informe {currentVisita.codigo}
            </h3>
            <span className="text-xs font-semibold text-[#605e5c] dark:text-[#a19f9d]">
              · {currentVisita.agencia.nombre}
            </span>
            {estadoBadge}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Pestañas compactas */}
      <div className="px-4 py-2 bg-[#faf9f8] dark:bg-[#141515] border-b border-[#edebe9] dark:border-[#2f3130] shrink-0">
        <Tabs
          size="sm"
          variant="pills"
          activeTab={activeTab}
          onChange={(t) => setActiveTab(t as EditorTabId)}
          tabs={[
            {
              id: 'desarrollo',
              label: 'Desarrollo y Trabajos',
              icon: <FileText className="w-3.5 h-3.5" />,
            },
            {
              id: 'equipos',
              label: 'Equipos',
              badge: equipos.length,
              icon: <Laptop className="w-3.5 h-3.5" />,
            },
            {
              id: 'incidencias',
              label: 'Incidencias',
              badge: incidencias.length,
              icon: <AlertTriangle className="w-3.5 h-3.5" />,
            },
            {
              id: 'recomendaciones',
              label: 'Recomendaciones',
              badge: recomendaciones.length,
              icon: <ListChecks className="w-3.5 h-3.5" />,
            },
            {
              id: 'anexos',
              label: 'Anexos & Agente',
              badge: currentVisita.anexos.length,
              icon: <ImageIcon className="w-3.5 h-3.5" />,
            },
          ]}
        />
      </div>

      {/* Contenido de la pestaña activa */}
      <div className="p-3.5 bg-[#faf9f8] dark:bg-[#141515] flex-1 overflow-y-auto text-xs">
        {activeTab === 'desarrollo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Columna Izquierda */}
            <div className="lg:col-span-7 bg-white dark:bg-[#1f2120] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Input
                  size="sm"
                  label="Para (A:) *"
                  disabled={isReadOnly}
                  value={paraNombre}
                  onChange={(e) => setParaNombre(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Cargo (A:)"
                  disabled={isReadOnly}
                  value={paraCargo}
                  onChange={(e) => setParaCargo(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Vía"
                  disabled={isReadOnly}
                  value={viaNombre}
                  onChange={(e) => setViaNombre(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Cargo (Vía)"
                  disabled={isReadOnly}
                  value={viaCargo}
                  onChange={(e) => setViaCargo(e.target.value)}
                />
                <Input
                  size="sm"
                  label="De *"
                  disabled={isReadOnly}
                  value={deNombre}
                  onChange={(e) => setDeNombre(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Cargo (De)"
                  disabled={isReadOnly}
                  value={deCargo}
                  onChange={(e) => setDeCargo(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Cc"
                  disabled={isReadOnly}
                  value={ccNombre}
                  onChange={(e) => setCcNombre(e.target.value)}
                />
                <Input
                  size="sm"
                  label="Cargo (Cc)"
                  disabled={isReadOnly}
                  value={ccCargo}
                  onChange={(e) => setCcCargo(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <div className="sm:col-span-3">
                  <Input
                    size="sm"
                    label="Referencia del Informe"
                    disabled={isReadOnly}
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                  />
                </div>
                <Input
                  size="sm"
                  label="Fecha Visita"
                  type="date"
                  disabled={isReadOnly}
                  value={fechaVisita}
                  onChange={(e) => setFechaVisita(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef]">
                    1. Antecedentes{' '}
                    {currentVisita.visita_anterior && (
                      <span className="text-[#0078d4] font-normal">
                        (Informe previo: {currentVisita.visita_anterior.codigo})
                      </span>
                    )}
                  </label>
                  {!isReadOnly && currentVisita.visita_anterior && (
                    <button
                      type="button"
                      onClick={() => {
                        setAntecedentes(
                          buildAntecedentesSugeridos(
                            {
                              codigo: currentVisita.visita_anterior!.codigo,
                              fecha_visita: currentVisita.visita_anterior!.fecha_visita,
                              incluye_mant_hardware: true,
                              incluye_act_software: false,
                              incluye_revision: false,
                              incluye_incidencia: false,
                            },
                            currentVisita.agencia.nombre
                          )
                        );
                      }}
                      className="text-[10px] font-semibold text-[#0078d4] hover:underline"
                    >
                      Regenerar automático
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={antecedentes}
                  onChange={(e) => setAntecedentes(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef]">
                  2.1 Introducción *
                </label>
                <textarea
                  rows={3}
                  disabled={isReadOnly}
                  value={introduccion}
                  onChange={(e) => setIntroduccion(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] resize-none"
                />
              </div>
            </div>

            {/* Columna Derecha */}
            <div className="lg:col-span-5 bg-white dark:bg-[#1f2120] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col justify-between space-y-2.5">
              <div className="space-y-2.5">
                <div>
                  <span className="font-semibold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] block mb-1">
                    Tipos de Trabajo Incluidos
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={incluyeHW}
                        onChange={(e) => setIncluyeHW(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#0078d4]"
                      />
                      Mant. Hardware
                    </label>
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={incluyeSW}
                        onChange={(e) => setIncluyeSW(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#8764b8]"
                      />
                      Act. Software
                    </label>
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={incluyeRev}
                        onChange={(e) => setIncluyeRev(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#d83b01]"
                      />
                      Ingreso Revisión
                    </label>
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={incluyeInc}
                        onChange={(e) => setIncluyeInc(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#ba1a1a]"
                      />
                      Por Incidencia
                    </label>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="space-y-1.5 pt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-end gap-1.5">
                      <div className="flex-1">
                        <Select
                          label="2.2 Trabajos Realizados (Catálogo)"
                          size="sm"
                          searchable
                          placeholder="Seleccionar trabajo..."
                          value={selectedTrabajoId}
                          onChange={(e) => {
                            const val = String(e.target.value);
                            setSelectedTrabajoId(val);
                            if (val) handleAddTrabajoFromSelect(val);
                          }}
                          options={catalogo.map((c) => ({
                            value: String(c.id),
                            label: c.nombre,
                          }))}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowQuickTrabajo((p) => !p)}
                        className="w-8 px-0 shrink-0"
                        title="Crear nuevo trabajo en el catálogo"
                      >
                        <Plus className="w-4 h-4 text-[#0078d4]" />
                      </Button>
                    </div>

                    {showQuickTrabajo && (
                      <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Input
                            size="sm"
                            value={quickTrabajoNombre}
                            onChange={(e) => setQuickTrabajoNombre(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleQuickCreateTrabajo();
                              }
                            }}
                          />
                          <select
                            value={quickTrabajoCat}
                            onChange={(e) =>
                              setQuickTrabajoCat(e.target.value as CategoriaTrabajoVisita)
                            }
                            className="h-8 px-2 rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-xs"
                          >
                            <option value="hardware">HW</option>
                            <option value="software">SW</option>
                            <option value="general">General</option>
                          </select>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={createCatalogoMutation.isPending}
                            onClick={handleQuickCreateTrabajo}
                          >
                            Guardar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="h-44 overflow-y-auto border border-[#edebe9] dark:border-[#2f3130] rounded-[4px] p-1.5 space-y-1 bg-[#faf9f8] dark:bg-[#252726]">
                  {trabajos.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-[#605e5c] dark:text-[#a19f9d] text-[11px]">
                      Sin trabajos agregados
                    </div>
                  ) : (
                    trabajos.map((tr, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Badge
                            variant={
                              tr.categoria === 'hardware'
                                ? 'info'
                                : tr.categoria === 'software'
                                ? 'neutral'
                                : 'warning'
                            }
                            size="sm"
                          >
                            {tr.categoria === 'hardware'
                              ? 'HW'
                              : tr.categoria === 'software'
                              ? 'SW'
                              : 'GRAL'}
                          </Badge>
                          <span className="text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] break-words">
                            {tr.descripcion}
                          </span>
                        </div>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setTrabajos((prev) =>
                                prev
                                  .filter((_, i) => i !== idx)
                                  .map((x, j) => ({ ...x, orden: j }))
                              )
                            }
                            className="text-[#605e5c] hover:text-[#ba1a1a] shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'equipos' && (
          <VisitaEquiposTab
            visitaId={currentVisita.id}
            agenciaId={currentVisita.agencia_id}
            equipos={equipos}
            onChange={setEquipos}
            incluyeMantHardware={incluyeHW}
            incluyeActSoftware={incluyeSW}
            incluyeRevision={incluyeRev}
            isReadOnly={isReadOnly}
          />
        )}

        {activeTab === 'incidencias' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {!isReadOnly && (
              <div className="lg:col-span-5 bg-white dark:bg-[#1f2120] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
                <div className="font-bold uppercase text-[11px] text-[#605e5c] border-b border-[#edebe9] dark:border-[#2f3130] pb-1">
                  Registrar Incidencia de Visita
                </div>

                <Input
                  size="sm"
                  label="Motivo de Visita *"
                  value={incMotivo}
                  onChange={(e) => setIncMotivo(e.target.value)}
                />

                <div className="grid grid-cols-2 gap-2">
                  <Select
                    size="sm"
                    label="Equipo Inventariado"
                    searchable
                    placeholder="Ninguno"
                    value={incEquipoId}
                    onChange={(e) => setIncEquipoId(String(e.target.value))}
                    options={[
                      { value: '', label: 'Ninguno' },
                      ...allEquipos.map((eq) => ({
                        value: String(eq.id),
                        label: eq.numero_etiqueta,
                      })),
                    ]}
                  />

                  <Select
                    size="sm"
                    label="Incidencia Vinculada"
                    searchable
                    placeholder="Opcional"
                    value={incModuloId}
                    onChange={(e) => setIncModuloId(String(e.target.value))}
                    options={[
                      { value: '', label: 'Sin vínculo' },
                      ...moduloIncidencias.map((im) => ({
                        value: String(im.id),
                        label: im.codigo,
                      })),
                    ]}
                  />
                </div>

                <Input
                  size="sm"
                  label="Otro Activo / Punto Afectado"
                  value={incActivoDesc}
                  onChange={(e) => setIncActivoDesc(e.target.value)}
                />

                <Input
                  size="sm"
                  label="Diagnóstico"
                  value={incDiagnostico}
                  onChange={(e) => setIncDiagnostico(e.target.value)}
                />

                <Input
                  size="sm"
                  label="Solución Aplicada"
                  value={incSolucion}
                  onChange={(e) => setIncSolucion(e.target.value)}
                />

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={handleAddIncidenciaItem}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Agregar Incidencia
                </Button>
              </div>
            )}

            <div
              className={`${
                isReadOnly ? 'lg:col-span-12' : 'lg:col-span-7'
              } bg-white dark:bg-[#1f2120] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-2`}
            >
              <div className="font-bold uppercase text-[11px] text-[#605e5c] border-b border-[#edebe9] dark:border-[#2f3130] pb-1">
                Incidencias Atendidas ({incidencias.length})
              </div>

              <div className="max-h-[280px] overflow-y-auto space-y-2 pr-1">
                {incidencias.length === 0 ? (
                  <div className="py-10 text-center text-[#605e5c] dark:text-[#a19f9d]">
                    No hay incidencias registradas en esta visita.
                  </div>
                ) : (
                  incidencias.map((inc, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                          {idx + 1}. {inc.motivo}
                        </div>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setIncidencias((prev) =>
                                prev
                                  .filter((_, i) => i !== idx)
                                  .map((x, j) => ({ ...x, orden: j }))
                              )
                            }
                            className="text-[#605e5c] hover:text-[#ba1a1a]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[11px]">
                        {inc.equipo && (
                          <Badge variant="info" size="sm">
                            {inc.equipo.numero_etiqueta}
                          </Badge>
                        )}
                        {inc.activo_descripcion && (
                          <Badge variant="warning" size="sm">
                            {inc.activo_descripcion}
                          </Badge>
                        )}
                        {inc.incidencia && (
                          <Badge variant="neutral" size="sm">
                            Ticket {inc.incidencia.codigo}
                          </Badge>
                        )}
                      </div>
                      {inc.diagnostico && (
                        <div className="text-[11px] text-[#404752] dark:text-[#c0c7d4]">
                          <strong>Diagnóstico:</strong> {inc.diagnostico}
                        </div>
                      )}
                      {inc.solucion && (
                        <div className="text-[11px] text-[#107c10]">
                          <strong>Solución:</strong> {inc.solucion}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'recomendaciones' && (
          <div className="bg-white dark:bg-[#1f2120] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] space-y-3">
            {!isReadOnly && (
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    size="sm"
                    label="Nueva Recomendación u Observación"
                    value={newRecText}
                    onChange={(e) => setNewRecText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRecomendacion();
                      }
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleAddRecomendacion}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Agregar
                </Button>
              </div>
            )}

            <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-1">
              {recomendaciones.length === 0 ? (
                <div className="py-10 text-center text-[#605e5c] dark:text-[#a19f9d]">
                  Sin recomendaciones ni observaciones agregadas.
                </div>
              ) : (
                recomendaciones.map((rec, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]"
                  >
                    <span className="w-5 h-5 rounded-[4px] bg-[#eff6fc] text-[#0078d4] font-bold flex items-center justify-center text-[11px] shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={rec.texto}
                      onChange={(e) => {
                        const copy = [...recomendaciones];
                        copy[idx] = { ...copy[idx], texto: e.target.value };
                        setRecomendaciones(copy);
                      }}
                      className="flex-1 bg-transparent text-xs text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none border-b border-transparent focus:border-[#0078d4] py-0.5"
                    />
                    {!isReadOnly && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveRecomendacion(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-[#605e5c] hover:text-[#0078d4] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveRecomendacion(idx, 1)}
                          disabled={idx === recomendaciones.length - 1}
                          className="p-1 text-[#605e5c] hover:text-[#0078d4] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRecomendaciones((prev) =>
                              prev
                                .filter((_, i) => i !== idx)
                                .map((r, j) => ({ ...r, orden: j }))
                            )
                          }
                          className="p-1 text-[#605e5c] hover:text-[#ba1a1a]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'anexos' && (
          <VisitaAnexosTab
            visitaId={currentVisita.id}
            anexos={currentVisita.anexos}
            isReadOnly={isReadOnly}
            incluirReporteAgente={incluirAgente}
            onToggleIncluirAgente={setIncluirAgente}
            telemetria={telemetria}
            onOpenAgenteReport={onOpenAgenteReport}
          />
        )}
      </div>

      {/* Pie de acciones según estado */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#1f2120] border-t border-[#edebe9] dark:border-[#2f3130] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] font-medium">
          {currentVisita.estado === 'cerrado' && currentVisita.fecha_cierre
            ? `Cerrado el ${new Date(currentVisita.fecha_cierre).toLocaleDateString('es-BO')}`
            : currentVisita.estado === 'emitido'
            ? 'Listo para imprimir, firmar y cerrar'
            : 'Estado editable en Borrador'}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {currentVisita.estado === 'borrador' && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenPreview}
                isLoading={updateMutation.isPending}
                leftIcon={<Printer className="w-3.5 h-3.5" />}
              >
                Vista Previa PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveDraft}
                isLoading={updateMutation.isPending}
                leftIcon={<Save className="w-3.5 h-3.5" />}
              >
                Guardar Borrador
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleEmitir}
                isLoading={updateMutation.isPending || emitirMutation.isPending}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                Emitir Informe
              </Button>
            </>
          )}

          {currentVisita.estado === 'emitido' && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDevolver}
                isLoading={devolverMutation.isPending}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Devolver a Borrador
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenPrint}
                leftIcon={<Printer className="w-3.5 h-3.5" />}
              >
                Vista Previa PDF
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onOpenCierre}
                leftIcon={<Upload className="w-3.5 h-3.5" />}
              >
                Subir PDF Firmado y Cerrar
              </Button>
            </>
          )}

          {currentVisita.estado === 'cerrado' && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenPrint}
                leftIcon={<Printer className="w-3.5 h-3.5" />}
              >
                Ver Informe PDF
              </Button>
              {currentVisita.pdf_firmado_ruta && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    window.open(
                      visitaService.getArchivoUrl(currentVisita.pdf_firmado_ruta as string),
                      '_blank'
                    )
                  }
                  leftIcon={<FileCheck2 className="w-3.5 h-3.5" />}
                >
                  Ver PDF Firmado
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
