// src/frontend/components/modules/visitas/VisitaCreateModal.tsx
// Modal de creación en 3 columnas compactas y cero scroll (Skills: compact-operational-modals, enterprise-ui-design)
// Col 1: Resumen de Agencia + Historial de Visitas Anteriores (con acceso directo al PDF)
// Col 2: Parámetros (Agencia, Fecha, Tipos combinables, Participantes A / Vía / De / Cc)
// Col 3: Switch Agente Arkora (Escaneo HW/SW) + Resumen en vivo de Precarga Automática

'use client';

import { useState, useMemo } from 'react';
import { Modal, Input, Select, Button, Badge, showToast } from '@/frontend/components/ui';
import { useAgencias } from '@/frontend/hooks/useFuncionarios';
import { useAuth } from '@/frontend/hooks/useAuth';
import {
  useCreateVisita,
  useVisitaHistorialAgencia,
  useVisitaPrecarga,
  useVisitaTelemetriaAgencia,
} from '@/frontend/hooks/useVisitas';
import { visitaService } from '@/frontend/services/visita.service';
import { buildReferenciaSugerida } from '@/backend/services/visita-precarga.helper';
import { VisitaAgenteReportPrintModal } from './VisitaAgenteReportPrintModal';
import {
  Building2,
  Calendar,
  Cpu,
  FileCheck2,
  History,
  Send,
  Settings,
  AlertTriangle,
  CheckCircle2,
  Printer,
  X,
  Wrench,
  RefreshCw,
} from 'lucide-react';
import type { Agencia } from '@/types/funcionario.types';
import type {
  VisitaAgenciaWithRelations,
  VisitaHistorialAgenciaItem,
  VisitaParticipanteItem,
} from '@/types/visita.types';

export interface VisitaCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (visita: VisitaAgenciaWithRelations) => void;
  onViewHistorialPdf?: (visitaId: number) => void;
}

export function VisitaCreateModal({
  isOpen,
  onClose,
  onCreated,
  onViewHistorialPdf,
}: VisitaCreateModalProps) {
  const { session } = useAuth();
  const { data: agenciasData } = useAgencias();
  const createMutation = useCreateVisita();

  const agencias: Agencia[] = useMemo(
    () =>
      agenciasData && 'success' in agenciasData && agenciasData.success && Array.isArray(agenciasData.data)
        ? agenciasData.data
        : [],
    [agenciasData]
  );

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [agenciaId, setAgenciaId] = useState<number | null>(null);
  const [fechaVisita, setFechaVisita] = useState<string>(todayStr);
  const [incluyeHW, setIncluyeHW] = useState<boolean>(true);
  const [incluyeSW, setIncluyeSW] = useState<boolean>(false);
  const [incluyeRev, setIncluyeRev] = useState<boolean>(false);
  const [incluyeInc, setIncluyeInc] = useState<boolean>(false);

  const [paraNombreEdit, setParaNombreEdit] = useState<string | null>(null);
  const [paraCargoEdit, setParaCargoEdit] = useState<string | null>(null);
  const [viaNombreEdit, setViaNombreEdit] = useState<string | null>(null);
  const [viaCargoEdit, setViaCargoEdit] = useState<string | null>(null);
  const [deNombreEdit, setDeNombreEdit] = useState<string | null>(null);
  const [deCargo, setDeCargo] = useState('Soporte Técnico TI');
  const [ccNombreEdit, setCcNombreEdit] = useState<string | null>(null);
  const [ccCargoEdit, setCcCargoEdit] = useState<string | null>(null);

  const [escanearAgente, setEscanearAgente] = useState<boolean>(false);
  const [isAgentePreviewOpen, setIsAgentePreviewOpen] = useState(false);

  const { data: precargaRes, isFetching: isFetchingPrecarga } = useVisitaPrecarga({
    agenciaId,
    fecha: fechaVisita,
    hw: incluyeHW,
    sw: incluyeSW,
    rev: incluyeRev,
    inc: incluyeInc,
  });

  const { data: historialRes } = useVisitaHistorialAgencia(agenciaId);
  const { data: telemetriaRes } = useVisitaTelemetriaAgencia(agenciaId, escanearAgente);

  const precarga = precargaRes && 'data' in precargaRes ? precargaRes.data : null;
  const historial: VisitaHistorialAgenciaItem[] =
    historialRes && 'data' in historialRes && Array.isArray(historialRes.data)
      ? historialRes.data
      : [];
  const telemetria = telemetriaRes && 'data' in telemetriaRes ? telemetriaRes.data : null;

  // Valores derivados sin useEffect (precarga de visita anterior y sesión actual)
  const pParaSug = precarga?.participantesSugeridos?.find((p) => p.rol === 'para');
  const pViaSug = precarga?.participantesSugeridos?.find((p) => p.rol === 'via');
  const pCopiaSug = precarga?.participantesSugeridos?.find((p) => p.rol === 'copia');

  const paraNombre = paraNombreEdit ?? pParaSug?.nombre ?? '';
  const paraCargo = paraCargoEdit ?? pParaSug?.cargo ?? '';
  const viaNombre = viaNombreEdit ?? pViaSug?.nombre ?? '';
  const viaCargo = viaCargoEdit ?? pViaSug?.cargo ?? '';
  const deNombre = deNombreEdit ?? session?.name ?? '';
  const ccNombre = ccNombreEdit ?? pCopiaSug?.nombre ?? '';
  const ccCargo = ccCargoEdit ?? pCopiaSug?.cargo ?? '';

  const handleResetAndClose = () => {
    setAgenciaId(null);
    setFechaVisita(todayStr);
    setIncluyeHW(true);
    setIncluyeSW(false);
    setIncluyeRev(false);
    setIncluyeInc(false);
    setParaNombreEdit(null);
    setParaCargoEdit(null);
    setViaNombreEdit(null);
    setViaCargoEdit(null);
    setDeNombreEdit(null);
    setCcNombreEdit(null);
    setCcCargoEdit(null);
    setEscanearAgente(false);
    onClose();
  };

  const handleAgenciaSelect = (newId: number | null) => {
    setAgenciaId(newId);
    setParaNombreEdit(null);
    setParaCargoEdit(null);
    setViaNombreEdit(null);
    setViaCargoEdit(null);
    setCcNombreEdit(null);
    setCcCargoEdit(null);
  };

  const selectedAgencia = useMemo(
    () => agencias.find((a) => a.id === agenciaId) ?? null,
    [agencias, agenciaId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agenciaId) {
      showToast.error('Selecciona una agencia');
      return;
    }
    if (!incluyeHW && !incluyeSW && !incluyeRev && !incluyeInc) {
      showToast.error('Selecciona al menos un tipo de trabajo');
      return;
    }
    if (!paraNombre.trim()) {
      showToast.error('Ingresa el destinatario (Para / A)');
      return;
    }
    if (!deNombre.trim()) {
      showToast.error('Ingresa quién elabora el informe (De)');
      return;
    }

    const participantes: VisitaParticipanteItem[] = [
      { rol: 'para', nombre: paraNombre.trim(), cargo: paraCargo.trim() || null, orden: 0 },
      ...(viaNombre.trim()
        ? [{ rol: 'via' as const, nombre: viaNombre.trim(), cargo: viaCargo.trim() || null, orden: 1 }]
        : []),
      { rol: 'de', nombre: deNombre.trim(), cargo: deCargo.trim() || null, orden: 2 },
      ...(ccNombre.trim()
        ? [{ rol: 'copia' as const, nombre: ccNombre.trim(), cargo: ccCargo.trim() || null, orden: 3 }]
        : []),
    ];

    const referencia = buildReferenciaSugerida(selectedAgencia?.nombre ?? 'Agencia', {
      incluye_mant_hardware: incluyeHW,
      incluye_act_software: incluyeSW,
      incluye_revision: incluyeRev,
      incluye_incidencia: incluyeInc,
    });

    try {
      const res = await createMutation.mutateAsync({
        agencia_id: agenciaId,
        fecha_visita: fechaVisita,
        incluye_mant_hardware: incluyeHW,
        incluye_act_software: incluyeSW,
        incluye_revision: incluyeRev,
        incluye_incidencia: incluyeInc,
        referencia,
        antecedentes: precarga?.antecedentesSugeridos || null,
        introduccion: precarga?.introduccionSugerida || null,
        visita_anterior_id: precarga?.visitaAnterior?.id ?? null,
        escanear_agente: escanearAgente,
        incluir_reporte_agente: escanearAgente,
        participantes,
        equipos: (precarga?.equiposSugeridos ?? []).map((eq, idx) => ({
          funcionario_id: eq.funcionario_id,
          funcionario_nombre: eq.funcionario_nombre,
          funcionario_cargo: eq.funcionario_cargo,
          cpu_equipo_id: eq.cpu_equipo_id,
          cpu_codigo: eq.cpu_codigo,
          pantalla_equipo_id: eq.pantalla_equipo_id,
          pantalla_codigo: eq.pantalla_codigo,
          mant_hardware: eq.mant_hardware,
          act_software: eq.act_software,
          revision: eq.revision,
          detalle_software: eq.detalle_software,
          observacion: eq.observacion,
          cambio_detectado: eq.cambio_detectado,
          orden: idx,
        })),
        trabajos: precarga?.trabajosSugeridos ?? [],
        recomendaciones: precarga?.recomendacionesSugeridas ?? [],
        incidencias: [],
      });

      if (res.success && res.data) {
        showToast.success('Borrador de visita creado con precarga automática');
        const createdData = res.data;
        handleResetAndClose();
        onCreated(createdData);
      } else if (!res.success) {
        showToast.error(res.error?.message ?? 'No se pudo crear la visita');
      }
    } catch {
      showToast.error('Error inesperado al crear la visita');
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleResetAndClose}
        size="4xl"
        hideHeader={true}
        contentClassName="p-0 overflow-hidden flex flex-col"
      >
        <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col text-xs h-full" noValidate>
          {/* Cabecera directa sin subtítulos */}
          <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                Nueva Visita a Agencia
              </h3>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Grid 3 Columnas Cero Scroll */}
          <div className="bg-[#faf9f8] dark:bg-[#141515] p-3.5 space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
              {/* ══════════ COLUMNA 1: AGENCIA E HISTORIAL DE VISITAS ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 font-bold text-[#1a1c1c] dark:text-[#f1f0ef] text-xs">
                  <History className="w-3.5 h-3.5 text-[#0078d4]" />
                  <span>Agencia &amp; Historial de Visitas</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                  {selectedAgencia ? (
                    <div className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1">
                      <div className="font-bold text-sm text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
                        {selectedAgencia.nombre}
                      </div>
                      <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] break-words">
                        {selectedAgencia.sucursal?.nombre || 'Sucursal Central'}
                        {selectedAgencia.direccion ? ` · ${selectedAgencia.direccion}` : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-[6px] border border-dashed border-[#c0c7d4] dark:border-[#404752] text-center text-[#605e5c] dark:text-[#a19f9d]">
                      Selecciona una agencia para ver su historial
                    </div>
                  )}

                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d]">
                      <span>Visitas Anteriores</span>
                      <Badge variant="neutral" size="sm">
                        {historial.length}
                      </Badge>
                    </div>

                    <div className="h-52 overflow-y-auto space-y-1.5 pr-1">
                      {historial.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-center text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                          {agenciaId ? 'Sin visitas previas (Primer informe)' : 'Sin selección'}
                        </div>
                      ) : (
                        historial.map((h) => (
                          <div
                            key={h.id}
                            className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-bold text-[#0078d4] text-[11px]">
                                {h.codigo}
                              </span>
                              <span className="text-[10px] text-[#605e5c]">
                                {new Date(h.fecha_visita).toLocaleDateString('es-BO', {
                                  timeZone: 'UTC',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 flex-wrap">
                              <div className="flex items-center gap-1 flex-wrap">
                                {h.incluye_mant_hardware && (
                                  <Badge variant="info" size="sm">
                                    HW
                                  </Badge>
                                )}
                                {h.incluye_act_software && (
                                  <Badge variant="neutral" size="sm">
                                    SW
                                  </Badge>
                                )}
                                {h.incluye_incidencia && (
                                  <Badge variant="danger" size="sm">
                                    Inc.
                                  </Badge>
                                )}
                                <Badge
                                  variant={h.estado === 'cerrado' ? 'success' : 'warning'}
                                  size="sm"
                                >
                                  {h.estado}
                                </Badge>
                              </div>

                              <div className="flex items-center gap-1">
                                {h.pdf_firmado_ruta ? (
                                  <a
                                    href={visitaService.getArchivoUrl(h.pdf_firmado_ruta)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] font-semibold text-[#107c10] hover:underline flex items-center gap-0.5"
                                  >
                                    <FileCheck2 className="w-3 h-3" /> PDF
                                  </a>
                                ) : (
                                  onViewHistorialPdf && (
                                    <button
                                      type="button"
                                      onClick={() => onViewHistorialPdf(h.id)}
                                      className="text-[10px] font-semibold text-[#0078d4] hover:underline"
                                    >
                                      Ver
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ══════════ COLUMNA 2: PARÁMETROS Y PARTICIPANTES ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 font-bold text-[#1a1c1c] dark:text-[#f1f0ef] text-xs">
                  <Settings className="w-3.5 h-3.5 text-[#8764b8]" />
                  <span>Parámetros &amp; Destinatarios</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1">
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-7">
                      <Select
                        label="Agencia *"
                        size="sm"
                        searchable
                        clearable={false}
                        options={agencias.map((a) => ({
                          value: String(a.id),
                          label: a.nombre,
                        }))}
                        value={agenciaId ? String(agenciaId) : ''}
                        onChange={(e) =>
                          handleAgenciaSelect(e.target.value ? Number(e.target.value) : null)
                        }
                      />
                    </div>
                    <div className="col-span-5">
                      <Input
                        label="Fecha Visita *"
                        size="sm"
                        type="date"
                        leftIcon={<Calendar className="w-3.5 h-3.5 text-[#605e5c]" />}
                        value={fechaVisita}
                        onChange={(e) => setFechaVisita(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Aviso V7: otra visita misma fecha */}
                  {precarga && precarga.visitasMismaFecha.length > 0 && (
                    <div className="px-2.5 py-1.5 rounded-[4px] bg-[#fff4ce] border border-[#f2d57e] text-[#d83b01] text-[11px] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Ya existe {precarga.visitasMismaFecha[0].codigo} registrada en esta fecha.
                      </span>
                    </div>
                  )}

                  {/* Tipos combinables */}
                  <div className="space-y-1">
                    <span className="font-semibold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] block">
                      Tipos de Trabajo *
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] cursor-pointer text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={incluyeHW}
                          onChange={(e) => setIncluyeHW(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#0078d4]"
                        />
                        Mant. Hardware
                      </label>
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] cursor-pointer text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={incluyeSW}
                          onChange={(e) => setIncluyeSW(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#8764b8]"
                        />
                        Act. Software
                      </label>
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] cursor-pointer text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={incluyeRev}
                          onChange={(e) => setIncluyeRev(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#d83b01]"
                        />
                        Ingreso Revisión
                      </label>
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] cursor-pointer text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={incluyeInc}
                          onChange={(e) => setIncluyeInc(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#ba1a1a]"
                        />
                        Por Incidencia
                      </label>
                    </div>
                  </div>

                  {/* Participantes del Informe */}
                  <div className="space-y-1.5 pt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        label="Para (A:) *"
                        size="sm"
                        value={paraNombre}
                        onChange={(e) => setParaNombreEdit(e.target.value)}
                      />
                      <Input
                        label="Cargo (A:)"
                        size="sm"
                        value={paraCargo}
                        onChange={(e) => setParaCargoEdit(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        label="Vía (Supervisa)"
                        size="sm"
                        value={viaNombre}
                        onChange={(e) => setViaNombreEdit(e.target.value)}
                      />
                      <Input
                        label="Cargo (Vía)"
                        size="sm"
                        value={viaCargo}
                        onChange={(e) => setViaCargoEdit(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        label="De (Elabora) *"
                        size="sm"
                        value={deNombre}
                        onChange={(e) => setDeNombreEdit(e.target.value)}
                      />
                      <Input
                        label="Cargo (De)"
                        size="sm"
                        value={deCargo}
                        onChange={(e) => setDeCargo(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        label="Con Copia (Cc:)"
                        size="sm"
                        value={ccNombre}
                        onChange={(e) => setCcNombreEdit(e.target.value)}
                      />
                      <Input
                        label="Cargo (Cc:)"
                        size="sm"
                        value={ccCargo}
                        onChange={(e) => setCcCargoEdit(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ══════════ COLUMNA 3: AGENTE ARKORA & PRECARGA ══════════ */}
              <div className="bg-white dark:bg-[#1f2120] rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden">
                <div className="bg-[#f4f3f2] dark:bg-[#252726] px-3 py-2 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2 font-bold text-[#1a1c1c] dark:text-[#f1f0ef] text-xs">
                  <Wrench className="w-3.5 h-3.5 text-[#107c10]" />
                  <span>Precarga &amp; Agente Arkora</span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                  {/* Switch On/Off Escaneo Agente Arkora */}
                  <div className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                        <Cpu className="w-3.5 h-3.5 text-[#0078d4]" />
                        Escanear equipos de agencia
                      </span>
                      <label className="inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={escanearAgente}
                          onChange={(e) => setEscanearAgente(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4.5 bg-[#c0c7d4] dark:bg-[#404752] peer-checked:bg-[#0078d4] rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-3.5" />
                      </label>
                    </div>

                    {escanearAgente && agenciaId && (
                      <div className="space-y-1.5 pt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                        {telemetria ? (
                          <>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#605e5c]">Escaneados (Agente):</span>
                              <strong className="text-[#0078d4]">
                                {telemetria.total_escaneados} / {telemetria.total_equipos_cpu}
                              </strong>
                            </div>
                            {telemetria.equipos_sin_agente.length > 0 && (
                              <div className="text-[10px] text-[#d83b01]">
                                {telemetria.equipos_sin_agente.length} equipos sin reporte de agente
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full"
                              onClick={() => setIsAgentePreviewOpen(true)}
                              leftIcon={<Printer className="w-3.5 h-3.5 text-[#0078d4]" />}
                            >
                              Reporte HW/SW
                            </Button>
                          </>
                        ) : (
                          <div className="text-[11px] text-[#605e5c] flex items-center gap-1.5">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Consultando telemetría...
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Estado de Precarga Automática */}
                  <div className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-2 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-[#605e5c]">
                        Resumen de Precarga
                      </span>
                      {isFetchingPrecarga && (
                        <RefreshCw className="w-3 h-3 animate-spin text-[#0078d4]" />
                      )}
                    </div>

                    {!agenciaId ? (
                      <div className="text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                        Selecciona una agencia para calcular equipos y antecedentes.
                      </div>
                    ) : precarga ? (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-[#605e5c]">Origen:</span>
                          {precarga.esPrimerInforme ? (
                            <Badge variant="info" size="sm">
                              Primer Informe
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              Base: {precarga.visitaAnterior?.codigo}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#605e5c]">Equipos a cargar:</span>
                          <strong className="text-[#1a1c1c] dark:text-[#f1f0ef]">
                            {precarga.resumenCambios.totalEquipos}
                          </strong>
                        </div>

                        {!precarga.esPrimerInforme && (
                          <>
                            <div className="flex items-center justify-between">
                              <span className="text-[#605e5c]">Cambios en inventario:</span>
                              <Badge
                                variant={
                                  precarga.resumenCambios.cambiosDetectados > 0
                                    ? 'warning'
                                    : 'success'
                                }
                                size="sm"
                              >
                                {precarga.resumenCambios.cambiosDetectados}
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[#605e5c]">Trabajos heredados:</span>
                              <strong>{precarga.trabajosSugeridos.length}</strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[#605e5c]">Recomendaciones:</span>
                              <strong>{precarga.recomendacionesSugeridas.length}</strong>
                            </div>
                          </>
                        )}

                        {precarga.esPrimerInforme && (
                          <div className="pt-1 text-[10.5px] text-[#0078d4] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Listado armado desde inventario actual de la agencia.</span>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* Pie limpio sin Cancelar */}
            <div className="flex justify-end pt-2 border-t border-[#edebe9] dark:border-[#2f3130]">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={createMutation.isPending}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                Crear Borrador y Continuar
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <VisitaAgenteReportPrintModal
        isOpen={isAgentePreviewOpen}
        onClose={() => setIsAgentePreviewOpen(false)}
        telemetria={telemetria}
      />
    </>
  );
}
