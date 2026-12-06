// src/frontend/components/modules/incidencias/EquipoHistorialPrintModal.tsx
// Visor e Impresión PDF Tamaño Carta de la Hoja de Vida / Histórico 360° de un Activo TI (Regla 14)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import { Download, ExternalLink, FileText, Eye } from 'lucide-react';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  openElementPdfPreview,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import type { EquipoHistorialResumen, FuenteHistorialEquipo } from '@/types/incidencia.types';

export interface EquipoHistorialPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  historial: EquipoHistorialResumen | null;
}

const fuenteLabelMap: Record<FuenteHistorialEquipo, string> = {
  asignacion: 'Asignación / Custodia',
  orden: 'Orden de Servicio',
  informe: 'Informe Técnico',
  incidencia: 'Incidencia',
  bitacora: 'Bitácora Técnica',
  telemetria: 'Telemetría Agente',
};

export function EquipoHistorialPrintModal({
  isOpen,
  onClose,
  historial,
}: EquipoHistorialPrintModalProps) {
  const { config } = useConfig();
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const elementId = 'equipo-historial-pdf-sheet';

  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, historial?.equipo.id]);

  const fechaFormal = useMemo(() => {
    return new Date().toLocaleDateString('es-BO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }, []);

  if (!isOpen || !historial) return null;

  const { equipo, contadores, eventos } = historial;
  const inst = config.institucion;
  const logoUrl = inst.logoInformes || inst.logoSistema;

  const handleSwitchToPdf = async () => {
    setViewMode('pdf');
    if (pdfBlobUrl) return;
    setIsPdfLoading(true);
    try {
      const url = await generateElementPdfBlobUrl(elementId, { orientation: 'portrait' });
      setPdfBlobUrl(url);
    } catch {
      showToast.error('No se pudo renderizar el visor PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenPdf = async () => {
    try {
      await openElementPdfPreview(elementId, { orientation: 'portrait' });
    } catch {
      showToast.error('No se pudo abrir la vista previa PDF');
    }
  };

  const handleDownloadPdf = async () => {
    const filename = `Hoja_Vida_${equipo.numero_etiqueta}.pdf`;
    try {
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
      } else {
        await downloadElementAsPdf(elementId, filename, { orientation: 'portrait' });
      }
      showToast.success('PDF descargado correctamente');
    } catch {
      showToast.error('Error al descargar PDF');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Hoja de Vida — ${equipo.numero_etiqueta}`}
      size="4xl"
    >
      <div className="space-y-3">
        {/* Barra superior fija de controles */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('document')}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'document'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Vista Documento
            </button>
            <button
              type="button"
              onClick={handleSwitchToPdf}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'pdf'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Visor PDF Real
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenPdf}
              leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
            >
              Abrir PDF
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadPdf}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Descargar PDF
            </Button>
          </div>
        </div>

        {/* Visor de PDF Real */}
        {viewMode === 'pdf' && (
          <div className="w-full h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 overflow-hidden flex items-center justify-center">
            {isPdfLoading || !pdfBlobUrl ? (
              <span className="text-xs text-slate-300">Generando documento PDF tamaño carta...</span>
            ) : (
              <iframe src={pdfBlobUrl} className="w-full h-full" title="Hoja de Vida PDF" />
            )}
          </div>
        )}

        {/* Vista Documento (también fuente del PDF) */}
        <div className={viewMode === 'pdf' ? 'sr-only' : 'max-h-[65vh] overflow-y-auto pr-1'}>
          <div
            id={elementId}
            className="bg-white text-slate-900 p-8 border rounded-xl shadow-xs text-xs space-y-5"
          >
            {/* Membrete unificado */}
            <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt={inst.nombre}
                    className="max-h-12 max-w-[140px] object-contain"
                  />
                )}
                <div>
                  <div className="font-black text-sm uppercase tracking-wide text-slate-900">
                    {inst.nombre}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {inst.subtitulo || 'Infraestructura y Soporte Técnico TI'}
                  </div>
                </div>
              </div>

              <div className="text-right border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50">
                <div className="font-bold text-[11px] uppercase text-slate-800">
                  Hoja de Vida de Activo TI
                </div>
                <div className="text-[10px] text-slate-600">Fecha: {fechaFormal}</div>
              </div>
            </div>

            {/* Ficha del Equipo */}
            <div className="space-y-2">
              <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                Identificación del Activo y Custodia Vigente
              </div>
              <div className="grid grid-cols-3 gap-3 border border-slate-200 rounded-lg p-3">
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Código de Activo</span>
                  <strong className="font-mono text-sm text-slate-900">{equipo.numero_etiqueta}</strong>
                  <div className="text-[10px] text-slate-600 mt-0.5">
                    S/N: {equipo.numero_serie || 'N/A'}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Tipo, Marca y Modelo</span>
                  <strong className="text-slate-900">
                    {equipo.tipo_equipo.nombre} · {equipo.marca.nombre}
                  </strong>
                  <div className="text-[11px] text-slate-700">{equipo.modelo.nombre}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Custodio / Ubicación</span>
                  <strong className="text-slate-900">
                    {equipo.funcionario?.nombre || 'En Almacén TI'}
                  </strong>
                  <div className="text-[10px] text-slate-600">
                    {equipo.funcionario?.agencia?.nombre || 'Sede Central'}
                  </div>
                </div>
              </div>
            </div>

            {/* Resumen Cuantitativo */}
            <div className="grid grid-cols-5 gap-2 text-center">
              <div className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="text-base font-black text-slate-900">{contadores.asignaciones}</div>
                <div className="text-[9.5px] uppercase text-slate-500">Asignaciones</div>
              </div>
              <div className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="text-base font-black text-slate-900">{contadores.ordenes}</div>
                <div className="text-[9.5px] uppercase text-slate-500">Órdenes</div>
              </div>
              <div className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="text-base font-black text-slate-900">{contadores.informes}</div>
                <div className="text-[9.5px] uppercase text-slate-500">Informes</div>
              </div>
              <div className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="text-base font-black text-slate-900">{contadores.incidencias}</div>
                <div className="text-[9.5px] uppercase text-slate-500">Incidencias</div>
              </div>
              <div className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="text-base font-black text-slate-900">{contadores.bitacora}</div>
                <div className="text-[9.5px] uppercase text-slate-500">Bitácora</div>
              </div>
            </div>

            {/* Tabla Cronológica de Eventos */}
            <div className="space-y-2">
              <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase rounded">
                Registro Cronológico Consolidado ({eventos.length} eventos)
              </div>

              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 text-left">
                    <th className="border border-slate-300 px-2 py-1.5 w-24">Fecha</th>
                    <th className="border border-slate-300 px-2 py-1.5 w-28">Módulo</th>
                    <th className="border border-slate-300 px-2 py-1.5">Evento / Detalle</th>
                    <th className="border border-slate-300 px-2 py-1.5 w-36">Involucrados</th>
                  </tr>
                </thead>
                <tbody>
                  {eventos.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-300 p-4 text-center text-slate-500">
                        Sin eventos registrados en el histórico del activo.
                      </td>
                    </tr>
                  ) : (
                    eventos.map((ev) => (
                      <tr key={ev.id} className="align-top">
                        <td className="border border-slate-300 px-2 py-1.5 font-mono text-[10px]">
                          {new Date(ev.fecha).toLocaleDateString('es-BO')}
                          {ev.codigo_referencia && (
                            <div className="font-bold text-slate-700 mt-0.5">
                              {ev.codigo_referencia}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 font-semibold">
                          {fuenteLabelMap[ev.fuente]}
                          {ev.estado && (
                            <div className="text-[9.5px] uppercase text-slate-500 font-normal">
                              {ev.estado.replace(/_/g, ' ')}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5">
                          <div className="font-bold text-slate-900">{ev.titulo}</div>
                          <div className="text-slate-700 whitespace-pre-line mt-0.5">
                            {ev.descripcion}
                          </div>
                          {ev.componente && (
                            <div className="text-[10px] font-semibold text-slate-800 mt-0.5">
                              Componente: {ev.componente}
                            </div>
                          )}
                          {ev.equipo_relacionado && (
                            <div className="text-[10px] text-slate-600">{ev.equipo_relacionado}</div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-[10px]">
                          {ev.funcionario && <div>Cust/Func: {ev.funcionario}</div>}
                          {ev.responsable && <div>Resp: {ev.responsable}</div>}
                          {ev.agencia && <div className="text-slate-500">{ev.agencia}</div>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
