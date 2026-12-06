// src/frontend/components/modules/visitas/VisitaPrintModal.tsx
// Visor de Documento Oficial y Exportador PDF Multipágina de Informe de Visita a Agencia (Regla 14)
// Cumple Regla 12.2: Todos los hooks (useMemo, useEffect) declarados antes del retorno temprano

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import { useConfig } from '@/frontend/hooks/useConfig';
import { visitaService } from '@/frontend/services/visita.service';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import { Download, Eye, FileText, X, CheckSquare, Square, FileCheck2 } from 'lucide-react';
import type {
  AgenciaTelemetriaResumen,
  VisitaAgenciaWithRelations,
  VisitaAnexoItem,
} from '@/types/visita.types';

export interface VisitaPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  visita: VisitaAgenciaWithRelations | null;
  liveTelemetria?: AgenciaTelemetriaResumen | null;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export function VisitaPrintModal({
  isOpen,
  onClose,
  visita,
  liveTelemetria,
}: VisitaPrintModalProps) {
  const { config } = useConfig();
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');
  const [pdfCache, setPdfCache] = useState<{ key: string; url: string } | null>(null);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const logoUrl = config.institucion.logoInformes || config.institucion.logoSistema;

  const fechaFormal = useMemo(() => {
    const dt = visita?.fecha_visita ? new Date(visita.fecha_visita) : new Date();
    return dt.toLocaleDateString('es-BO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }, [visita]);

  const participantesPorRol = useMemo(() => {
    const parts = visita?.participantes ?? [];
    return {
      para: parts.filter((p) => p.rol === 'para'),
      via: parts.filter((p) => p.rol === 'via'),
      de: parts.filter((p) => p.rol === 'de'),
      copia: parts.filter((p) => p.rol === 'copia'),
    };
  }, [visita]);

  const trabajosAgrupados = useMemo(() => {
    const list = visita?.trabajos ?? [];
    return {
      hardware: list.filter((t) => t.categoria === 'hardware'),
      software: list.filter((t) => t.categoria === 'software'),
      general: list.filter((t) => t.categoria === 'general'),
    };
  }, [visita]);

  const anexosPages = useMemo<VisitaAnexoItem[][]>(() => {
    const list = visita?.anexos ?? [];
    return chunkArray(list, 2);
  }, [visita]);

  const agenteData = useMemo<AgenciaTelemetriaResumen | null>(() => {
    if (!visita?.incluir_reporte_agente) return null;
    if (visita.reporte_agente_json) {
      try {
        return JSON.parse(visita.reporte_agente_json) as AgenciaTelemetriaResumen;
      } catch {
        return liveTelemetria ?? null;
      }
    }
    return liveTelemetria ?? null;
  }, [visita, liveTelemetria]);

  const currentCacheKey = `${visita?.id ?? 0}-${visita?.updatedAt ?? ''}-${logoUrl ?? ''}`;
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

  if (!isOpen || !visita) return null;

  const elementId = `printable-visita-${visita.id}`;
  const cleanCode = visita.codigo.replace(/[/\\]/g, '-');
  const filename = `Informe-Visita-${cleanCode}.pdf`;

  const handleViewPdfReal = async () => {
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
      showToast.error('No se pudo generar la vista PDF');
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

  const handleDownloadPdf = async () => {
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
      showToast.success('PDF descargado correctamente');
    } catch {
      showToast.error('Error al descargar el archivo PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const renderMembrete = (subLabel?: string) => (
    <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
      <div className="flex items-center gap-3">
        {logoUrl ? (
          <img
            crossOrigin="anonymous"
            src={logoUrl}
            alt={config.institucion.nombre}
            className="max-h-12 max-w-[140px] object-contain shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-[#0d2a4a] text-white font-black text-lg flex items-center justify-center shrink-0">
            {config.institucion.nombre.charAt(0)}
          </div>
        )}
        <div>
          <div className="text-sm font-black uppercase text-slate-900 tracking-tight leading-tight">
            {config.institucion.nombre}
          </div>
          <div className="text-[11px] font-semibold text-slate-600 leading-tight">
            {config.institucion.departamento}
          </div>
          {subLabel && (
            <div className="text-[10px] font-bold text-slate-500 uppercase">{subLabel}</div>
          )}
        </div>
      </div>

      <div className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-right shrink-0">
        <div className="text-[11px] font-black font-mono text-[#0d2a4a]">
          {visita.codigo}
        </div>
        <div className="text-[11px] font-semibold text-slate-800">
          Fecha: {fechaFormal}
        </div>
      </div>
    </div>
  );

  const muestraEquipos =
    visita.incluye_mant_hardware || visita.incluye_act_software || visita.incluye_revision;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="3xl"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      {/* Cabecera */}
      <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            Informe de Visita — {visita.codigo}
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

      {/* Barra fija de controles */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#f4f3f2] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] shrink-0">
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
            onClick={handleViewPdfReal}
            isLoading={isPdfLoading && viewMode !== 'pdf'}
            className="h-7"
          >
            Visor PDF Real
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {visita.pdf_firmado_ruta && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<FileCheck2 className="w-3.5 h-3.5 text-[#107c10]" />}
              onClick={() =>
                window.open(visitaService.getArchivoUrl(visita.pdf_firmado_ruta as string), '_blank')
              }
            >
              Ver PDF Firmado
            </Button>
          )}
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
            onClick={handleDownloadPdf}
            isLoading={isPdfLoading}
          >
            Descargar PDF
          </Button>
        </div>
      </div>

      {/* Cuerpo del Visor */}
      <div className="p-4 overflow-y-auto bg-[#faf9f8] dark:bg-[#141515] max-h-[75vh]">
        {viewMode === 'pdf' ? (
          <div className="w-full h-[68vh] rounded-[6px] overflow-hidden border border-[#edebe9] bg-slate-900">
            {pdfBlobUrl ? (
              <iframe src={pdfBlobUrl} title="Visor PDF Informe" className="w-full h-full border-0" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white text-xs">
                Generando PDF...
              </div>
            )}
          </div>
        ) : (
          <div id={elementId} className="space-y-5 max-w-[820px] mx-auto">
            {/* HOJA PRINCIPAL DEL INFORME */}
            <div
              data-pdf-sheet="true"
              className="bg-white text-slate-900 p-8 border rounded-xl shadow-xs text-xs space-y-5"
            >
              {renderMembrete()}

              <div className="text-center space-y-1">
                <h2 className="text-sm font-black uppercase tracking-wide text-[#0d2a4a]">
                  INFORME TÉCNICO DE VISITA A AGENCIA
                </h2>
                <div className="text-[11px] font-bold text-slate-600 uppercase">
                  {visita.agencia.nombre}
                  {visita.agencia.sucursal?.nombre ? ` — Sucursal ${visita.agencia.sucursal.nombre}` : ''}
                </div>
              </div>

              {/* Encabezado Memorándum A / Vía / De / Cc / Ref */}
              <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
                <table className="w-full border-collapse">
                  <tbody>
                    {participantesPorRol.para.length > 0 && (
                      <tr className="border-b border-slate-200">
                        <td className="w-20 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 align-top">
                          A:
                        </td>
                        <td className="px-3 py-1.5">
                          {participantesPorRol.para.map((p, idx) => (
                            <div key={idx}>
                              <strong className="text-slate-900">{p.nombre}</strong>
                              {p.cargo && <span className="text-slate-600"> — {p.cargo}</span>}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                    {participantesPorRol.via.length > 0 && (
                      <tr className="border-b border-slate-200">
                        <td className="w-20 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 align-top">
                          VÍA:
                        </td>
                        <td className="px-3 py-1.5">
                          {participantesPorRol.via.map((p, idx) => (
                            <div key={idx}>
                              <strong className="text-slate-900">{p.nombre}</strong>
                              {p.cargo && <span className="text-slate-600"> — {p.cargo}</span>}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                    {participantesPorRol.de.length > 0 && (
                      <tr className="border-b border-slate-200">
                        <td className="w-20 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 align-top">
                          DE:
                        </td>
                        <td className="px-3 py-1.5">
                          {participantesPorRol.de.map((p, idx) => (
                            <div key={idx}>
                              <strong className="text-slate-900">{p.nombre}</strong>
                              {p.cargo && <span className="text-slate-600"> — {p.cargo}</span>}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                    {participantesPorRol.copia.length > 0 && (
                      <tr className="border-b border-slate-200">
                        <td className="w-20 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 align-top">
                          CC:
                        </td>
                        <td className="px-3 py-1.5">
                          {participantesPorRol.copia.map((p, idx) => (
                            <div key={idx}>
                              <span className="font-semibold text-slate-800">{p.nombre}</span>
                              {p.cargo && <span className="text-slate-600"> — {p.cargo}</span>}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="w-20 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 align-top">
                        REF.:
                      </td>
                      <td className="px-3 py-1.5 font-bold text-slate-900 uppercase">
                        {visita.referencia || `Visita Técnica - ${visita.agencia.nombre}`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 1. Antecedentes */}
              <div className="space-y-1.5">
                <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                  1. Antecedentes
                </div>
                <p className="text-slate-800 leading-relaxed whitespace-pre-line px-1">
                  {visita.antecedentes?.trim()
                    ? visita.antecedentes
                    : 'Primer informe técnico registrado para esta agencia dentro del sistema.'}
                </p>
              </div>

              {/* 2. Desarrollo */}
              <div className="space-y-3">
                <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                  2. Desarrollo
                </div>

                {/* 2.1 Introducción */}
                <div className="space-y-1 px-1">
                  <div className="font-bold text-slate-900 text-xs">2.1 Introducción</div>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                    {visita.introduccion || 'Sin descripción de introducción.'}
                  </p>
                </div>

                {/* 2.2 Trabajos Realizados */}
                {visita.trabajos.length > 0 && (
                  <div className="space-y-1.5 px-1">
                    <div className="font-bold text-slate-900 text-xs">2.2 Trabajos Realizados</div>
                    <div className="grid grid-cols-1 gap-2">
                      {trabajosAgrupados.hardware.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-700 underline mb-0.5">
                            Mantenimiento Preventivo de Hardware:
                          </div>
                          <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
                            {trabajosAgrupados.hardware.map((t, i) => (
                              <li key={i}>{t.descripcion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {trabajosAgrupados.software.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-700 underline mb-0.5">
                            Actualización y Soporte de Software:
                          </div>
                          <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
                            {trabajosAgrupados.software.map((t, i) => (
                              <li key={i}>{t.descripcion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {trabajosAgrupados.general.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-700 underline mb-0.5">
                            Actividades Generales de Inspección:
                          </div>
                          <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
                            {trabajosAgrupados.general.map((t, i) => (
                              <li key={i}>{t.descripcion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2.3 Detalle de Equipos Atendidos */}
                {muestraEquipos && visita.equipos.length > 0 && (
                  <div className="space-y-1.5 px-1">
                    <div className="font-bold text-slate-900 text-xs">
                      2.3 Detalle de Equipos Atendidos ({visita.equipos.length})
                    </div>
                    <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-slate-300 px-1.5 py-1 text-center w-7">N°</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Funcionario</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Cód. CPU</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Cód. Pantalla</th>
                          <th className="border border-slate-300 px-1.5 py-1 text-center w-12">HW</th>
                          <th className="border border-slate-300 px-1.5 py-1 text-center w-12">SW</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">
                            Detalle / Observaciones
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visita.equipos.map((eq, idx) => (
                          <tr key={idx} className="align-top">
                            <td className="border border-slate-300 px-1.5 py-1 text-center font-semibold">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-300 px-2 py-1">
                              <div className="font-semibold text-slate-900">
                                {eq.funcionario_nombre}
                              </div>
                              {eq.funcionario_cargo && (
                                <div className="text-[9.5px] text-slate-500">
                                  {eq.funcionario_cargo}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 font-mono font-bold text-slate-800">
                              {eq.cpu_codigo || '—'}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 font-mono font-bold text-slate-800">
                              {eq.pantalla_codigo || '—'}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-center">
                              {eq.mant_hardware ? (
                                <CheckSquare className="w-3.5 h-3.5 text-emerald-700 inline" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-slate-300 inline" />
                              )}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-center">
                              {eq.act_software ? (
                                <CheckSquare className="w-3.5 h-3.5 text-blue-700 inline" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-slate-300 inline" />
                              )}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 space-y-0.5">
                              {eq.detalle_software && (
                                <div className="text-slate-800">
                                  <strong>SW:</strong> {eq.detalle_software}
                                </div>
                              )}
                              {eq.observacion && (
                                <div className="text-slate-700">{eq.observacion}</div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 2.4 Incidencias Atendidas */}
                {visita.incluye_incidencia && visita.incidencias.length > 0 && (
                  <div className="space-y-1.5 px-1">
                    <div className="font-bold text-slate-900 text-xs">
                      2.4 Incidencias Atendidas en Sitio ({visita.incidencias.length})
                    </div>
                    <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-slate-300 px-1.5 py-1 text-center w-7">N°</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Motivo de Visita</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Activo / Equipo</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Diagnóstico y Solución</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visita.incidencias.map((inc, idx) => (
                          <tr key={idx} className="align-top">
                            <td className="border border-slate-300 px-1.5 py-1 text-center font-semibold">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 font-semibold text-slate-900">
                              {inc.motivo}
                            </td>
                            <td className="border border-slate-300 px-2 py-1">
                              {inc.equipo ? (
                                <span className="font-mono font-bold text-slate-800">
                                  {inc.equipo.numero_etiqueta}
                                </span>
                              ) : (
                                <span>{inc.activo_descripcion || 'No especificado'}</span>
                              )}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 space-y-0.5">
                              {inc.diagnostico && (
                                <div>
                                  <strong>Diagnóstico:</strong> {inc.diagnostico}
                                </div>
                              )}
                              {inc.solucion && (
                                <div>
                                  <strong>Solución:</strong> {inc.solucion}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 3. Recomendaciones y/u Observaciones */}
              {visita.recomendaciones.length > 0 && (
                <div className="space-y-1.5">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                    3. Recomendaciones y/u Observaciones
                  </div>
                  <ol className="list-decimal pl-5 space-y-1 text-slate-800 leading-relaxed px-1">
                    {visita.recomendaciones.map((rec, idx) => (
                      <li key={idx}>{rec.texto}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Firmas oficiales (De / Vía) */}
              <div className="pt-8 grid grid-cols-2 gap-8 text-center">
                <div className="pt-6 border-t border-slate-400">
                  <div className="font-bold text-slate-900 text-xs">
                    {participantesPorRol.de[0]?.nombre || visita.tecnico.name}
                  </div>
                  <div className="text-[10px] text-slate-600 uppercase">
                    {participantesPorRol.de[0]?.cargo || 'Elaborado por — Soporte TI'}
                  </div>
                </div>
                <div className="pt-6 border-t border-slate-400">
                  <div className="font-bold text-slate-900 text-xs">
                    {participantesPorRol.via[0]?.nombre ||
                      participantesPorRol.para[0]?.nombre ||
                      'Supervisión / Jefatura'}
                  </div>
                  <div className="text-[10px] text-slate-600 uppercase">
                    {participantesPorRol.via[0]?.cargo ||
                      participantesPorRol.para[0]?.cargo ||
                      'Visto Bueno / Recepción Conforme'}
                  </div>
                </div>
              </div>
            </div>

            {/* HOJAS DE ANEXOS FOTOGRÁFICOS (2 Anexos por hoja Carta para no partir fotos) */}
            {anexosPages.map((group, pageIdx) => (
              <div
                key={`anexo-page-${pageIdx}`}
                data-pdf-sheet="true"
                className="bg-white text-slate-900 p-8 border rounded-xl shadow-xs text-xs space-y-5"
              >
                {renderMembrete(`Anexos Fotográficos (${pageIdx + 1}/${anexosPages.length})`)}

                <div className="space-y-4">
                  {group.map((anexo, aIdx) => {
                    const globalIdx = pageIdx * 2 + aIdx + 1;
                    const gridCols =
                      anexo.fotos.length === 1
                        ? 'grid-cols-1 max-w-md mx-auto'
                        : anexo.fotos.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-3';

                    return (
                      <div
                        key={anexo.id}
                        className="border border-slate-300 rounded-lg p-3.5 space-y-2.5"
                      >
                        <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                          Anexo {globalIdx}: {anexo.titulo}
                        </div>
                        {anexo.descripcion && (
                          <p className="text-slate-700 leading-snug text-xs">{anexo.descripcion}</p>
                        )}
                        <div className={`grid ${gridCols} gap-3`}>
                          {anexo.fotos.map((foto, fIdx) => (
                            <div
                              key={foto.id}
                              className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 flex items-center justify-center h-52 p-1"
                            >
                              <img
                                crossOrigin="anonymous"
                                src={visitaService.getArchivoUrl(foto.ruta_imagen)}
                                alt={`${anexo.titulo} - Foto ${fIdx + 1}`}
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* HOJA DE ANEXO AGENTE ARKORA HW/SW (si está incluido) */}
            {agenteData && (
              <div
                data-pdf-sheet="true"
                className="bg-white text-slate-900 p-8 border rounded-xl shadow-xs text-xs space-y-4"
              >
                {renderMembrete('Anexo Técnico: Agente Arkora HW/SW')}
                <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                  Reporte de Hardware y Software — {agenteData.agencia_nombre}
                </div>
                {agenteData.items.length === 0 ? (
                  <p className="text-slate-600">
                    No existen equipos con telemetría registrada en esta agencia.
                  </p>
                ) : (
                  <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border border-slate-300 px-2 py-1 text-left">Código / Host</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Procesador / RAM</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Sistema Operativo</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Almacenamiento</th>
                        <th className="border border-slate-300 px-2 py-1 text-left">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {agenteData.items.map((item) => (
                        <tr key={item.telemetria_id} className="align-top">
                          <td className="border border-slate-300 px-2 py-1">
                            <div className="font-mono font-bold text-blue-700">
                              {item.equipo_etiqueta || item.asset_tag_detectado}
                            </div>
                            <div className="text-[9.5px] text-slate-500">{item.hostname}</div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1">
                            <div>{item.cpu_modelo || 'N/D'}</div>
                            <div className="text-[9.5px] font-semibold">{item.ram_total_gb} GB RAM</div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1">{item.sistema_operativo}</td>
                          <td className="border border-slate-300 px-2 py-1">
                            {item.discos.map((d, i) => (
                              <div key={i} className="text-[9.5px]">
                                {d.unidad} {d.capacidad_gb}GB ({d.estado_salud})
                              </div>
                            ))}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 font-bold">
                            {item.cumplimiento_ok ? 'Conforme' : 'Con Alertas'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
