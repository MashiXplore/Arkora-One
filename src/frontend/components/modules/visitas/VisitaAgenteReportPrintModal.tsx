// src/frontend/components/modules/visitas/VisitaAgenteReportPrintModal.tsx
// Vista previa y PDF real multipágina del reporte Hardware y Software del Agente Arkora por Agencia
// Regla 12 & 14: todos los hooks antes de cualquier retorno temprano; barra fija Vista Documento | Visor PDF Real

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import { Cpu, Download, Eye, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { AgenciaTelemetriaResumen } from '@/types/visita.types';

export interface VisitaAgenteReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetria: AgenciaTelemetriaResumen | null;
}

export function VisitaAgenteReportPrintModal({
  isOpen,
  onClose,
  telemetria,
}: VisitaAgenteReportPrintModalProps) {
  const { config } = useConfig();
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');
  const [pdfCache, setPdfCache] = useState<{ key: string; url: string } | null>(null);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const logoUrl = config.institucion.logoInformes || config.institucion.logoSistema;

  const fechaFormal = useMemo(() => {
    const dt = telemetria?.fecha_generacion ? new Date(telemetria.fecha_generacion) : new Date();
    return dt.toLocaleDateString('es-BO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }, [telemetria]);

  const currentCacheKey = `${telemetria?.agencia_id ?? 0}-${telemetria?.fecha_generacion ?? ''}-${
    logoUrl ?? ''
  }`;
  const pdfBlobUrl = pdfCache?.key === currentCacheKey ? pdfCache.url : null;

  useEffect(() => {
    const urlToRevoke = pdfCache?.url;
    return () => {
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [pdfCache]);

  const handleClose = () => {
    setViewMode('document');
    onClose();
  };

  if (!isOpen || !telemetria) return null;

  const elementId = `printable-agente-agencia-${telemetria.agencia_id}`;
  const filename = `Reporte-HW-SW-${telemetria.agencia_nombre.replace(/\s+/g, '-')}.pdf`;

  const handleViewPdf = async () => {
    try {
      if (pdfBlobUrl) {
        setViewMode('pdf');
        return;
      }
      setIsPdfLoading(true);
      const url = await generateElementPdfBlobUrl(elementId, {
        title: filename,
        format: 'letter',
        scale: 2.0,
        multiPage: true,
        showPageNumbers: true,
      });
      setPdfCache({ key: currentCacheKey, url });
      setViewMode('pdf');
    } catch {
      showToast.error('No se pudo generar el visor PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenNewTab = async () => {
    try {
      setIsPdfLoading(true);
      let url = pdfBlobUrl;
      if (!url) {
        url = await generateElementPdfBlobUrl(elementId, {
          title: filename,
          format: 'letter',
          scale: 2.0,
          multiPage: true,
          showPageNumbers: true,
        });
        setPdfCache({ key: currentCacheKey, url });
      }
      window.open(url, '_blank');
    } catch {
      showToast.error('No se pudo abrir el archivo PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        return;
      }
      await downloadElementAsPdf(elementId, filename, {
        format: 'letter',
        scale: 2.0,
        multiPage: true,
        showPageNumbers: true,
      });
      showToast.success('Reporte HW/SW descargado correctamente');
    } catch {
      showToast.error('Error al descargar el PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="3xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      {/* Cabecera directa */}
      <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            Reporte HW/SW Agente Arkora — {telemetria.agencia_nombre}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Barra fija */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#f4f3f2] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] shrink-0">
        <div className="flex items-center gap-1 bg-white dark:bg-[#1f2120] p-0.5 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130]">
          <Button
            type="button"
            variant={viewMode === 'document' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('document')}
            className="h-7"
          >
            Vista Documento
          </Button>
          <Button
            type="button"
            variant={viewMode === 'pdf' ? 'primary' : 'ghost'}
            size="sm"
            onClick={handleViewPdf}
            isLoading={isPdfLoading && viewMode !== 'pdf'}
            className="h-7"
          >
            Visor PDF Real
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Eye className="w-3.5 h-3.5" />}
            onClick={handleOpenNewTab}
            isLoading={isPdfLoading}
          >
            Abrir PDF
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={handleDownload}
            isLoading={isPdfLoading}
          >
            Descargar PDF
          </Button>
        </div>
      </div>

      {/* Contenido */}
      <div className="p-4 overflow-y-auto bg-[#faf9f8] dark:bg-[#141515] max-h-[75vh]">
        {viewMode === 'pdf' ? (
          <div className="w-full h-[68vh] rounded-[6px] overflow-hidden border border-[#edebe9] bg-slate-900">
            {pdfBlobUrl ? (
              <iframe src={pdfBlobUrl} title="Visor PDF Agente" className="w-full h-full border-0" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white text-xs">
                Generando PDF...
              </div>
            )}
          </div>
        ) : (
          <div id={elementId} className="space-y-4 max-w-[820px] mx-auto">
            <div
              data-pdf-sheet="true"
              className="bg-white text-slate-900 p-7 border rounded-xl shadow-xs text-xs space-y-5"
            >
              {/* Membrete institucional */}
              <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-3">
                  {logoUrl && (
                    <img
                      crossOrigin="anonymous"
                      src={logoUrl}
                      alt={config.institucion.nombre}
                      className="max-h-12 max-w-[140px] object-contain shrink-0"
                    />
                  )}
                  <div>
                    <div className="text-sm font-black uppercase text-slate-900 tracking-tight">
                      {config.institucion.nombre}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600">
                      {config.institucion.departamento}
                    </div>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded border border-slate-300 bg-slate-50 text-right shrink-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Agente Arkora TI
                  </div>
                  <div className="text-[11px] font-bold text-slate-900">
                    Fecha: {fechaFormal}
                  </div>
                </div>
              </div>

              <div className="text-center space-y-0.5">
                <h2 className="text-sm font-black uppercase text-slate-900">
                  REPORTE TÉCNICO DE HARDWARE Y SOFTWARE POR AGENCIA
                </h2>
                <div className="text-xs font-semibold text-slate-700">
                  Agencia: {telemetria.agencia_nombre} — Equipos Auditados: {telemetria.total_escaneados} de {telemetria.total_equipos_cpu}
                </div>
              </div>

              {/* Resumen HW */}
              <div className="space-y-2">
                <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                  1. Inventario Técnico Detectado (Hardware y Sistema Operativo)
                </div>

                {telemetria.items.length === 0 ? (
                  <div className="p-3 border border-slate-200 rounded text-slate-500 text-center">
                    No existen escaneos del Agente Arkora registrados para esta agencia.
                  </div>
                ) : (
                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Equipo / Tag</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Funcionario / Usuario</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Procesador y RAM</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Sistema Operativo / IP</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Discos</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetria.items.map((item) => (
                        <tr key={item.telemetria_id} className="align-top">
                          <td className="border border-slate-300 px-2 py-1.5">
                            <div className="font-mono font-bold text-blue-700">
                              {item.equipo_etiqueta || item.asset_tag_detectado}
                            </div>
                            <div className="text-[10px] text-slate-500">{item.hostname}</div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            <div className="font-semibold text-slate-900">
                              {item.funcionario_nombre || 'Sin custodio'}
                            </div>
                            {item.usuario_actual && (
                              <div className="text-[10px] text-slate-500">
                                Sesión: {item.usuario_actual}
                              </div>
                            )}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            <div>{item.cpu_modelo || 'N/D'}</div>
                            <div className="text-[10px] font-semibold text-slate-700">
                              {item.ram_total_gb} GB RAM
                            </div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            <div>{item.sistema_operativo}</div>
                            <div className="text-[10px] font-mono text-slate-500">
                              {item.ip_local || '-'}
                            </div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {item.discos.map((d, i) => (
                              <div key={i} className="text-[10px]">
                                {d.unidad} {d.capacidad_gb}GB ({d.estado_salud})
                              </div>
                            ))}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center">
                            {item.cumplimiento_ok ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                                <CheckCircle2 className="w-3 h-3" /> OK
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold">
                                <AlertTriangle className="w-3 h-3" /> Alerta
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Detalle Software por equipo */}
              {telemetria.items.length > 0 && (
                <div className="space-y-2">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                    2. Detalle de Software Instalado y Cumplimiento
                  </div>
                  <div className="space-y-2">
                    {telemetria.items.map((item) => (
                      <div key={item.telemetria_id} className="border border-slate-300 rounded p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-900 border-b border-slate-200 pb-1">
                          <span>
                            {item.equipo_etiqueta || item.hostname} — {item.funcionario_nombre || item.usuario_actual || 'Equipo'}
                          </span>
                          <span className="text-[10px] font-normal text-slate-500">
                            Escaneo: {new Date(item.fecha_escaneo).toLocaleDateString('es-BO')}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-0.5 text-[10px]">
                          {item.software.slice(0, 18).map((sw, idx) => (
                            <div key={idx} className="flex justify-between gap-1 border-b border-slate-100 py-0.5">
                              <span className="text-slate-800 break-words">{sw.nombre}</span>
                              <span className="font-mono text-slate-500 shrink-0">{sw.version}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Equipos sin agente */}
              {telemetria.equipos_sin_agente.length > 0 && (
                <div className="space-y-1.5">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                    3. Equipos de Inventario Sin Telemetría Registrada ({telemetria.equipos_sin_agente.length})
                  </div>
                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="border border-slate-300 px-2 py-1 text-left">Código Activo</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Tipo / Marca / Modelo</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Custodio Actual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetria.equipos_sin_agente.map((eq) => (
                        <tr key={eq.id}>
                          <td className="border border-slate-300 px-2 py-1 font-mono font-bold">
                            {eq.numero_etiqueta}
                          </td>
                          <td className="border border-slate-300 px-2 py-1">
                            {eq.tipo} · {eq.marca} {eq.modelo}
                          </td>
                          <td className="border border-slate-300 px-2 py-1">
                            {eq.funcionario_nombre || 'Sin asignar'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
