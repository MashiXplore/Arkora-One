// src/frontend/components/modules/reports/ReportPrintModal.tsx
// Modal de previsualización e impresión de reportes oficiales de Arkora TI
// Cumple con la Regla 14 de AGENTS.md: Patrón visual de Asignaciones, doble modo (Documento / PDF Real), sin firmas obligatorias
// Skill: react-modernization

'use client';

import React, { useState, useEffect } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import { Download, FileSpreadsheet, Eye, X } from 'lucide-react';
import type { ReportResult } from '@/types/report.types';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  openElementPdfPreview,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import { exportToExcelTable } from '@/frontend/utils/excelGenerator';

interface ReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportResult: ReportResult | null;
}

export function ReportPrintModal({
  isOpen,
  onClose,
  reportResult,
}: ReportPrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  // Limpiar el PDF en memoria al cerrar o cambiar de reporte
  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, reportResult]);

  if (!reportResult) return null;

  const items = reportResult.items || [];
  const institucion = config.institucion;

  const currentDate = new Date().toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const handleDownloadPdf = async () => {
    try {
      setIsPdfLoading(true);
      const filename = `Reporte-${reportResult.reportType}-${new Date().toISOString().split('T')[0]}.pdf`;
      await downloadElementAsPdf('printable-report-document', filename, {
        title: reportResult.title,
        scale: 2,
        orientation: items.length > 0 && Object.keys(items[0]).length > 6 ? 'landscape' : 'portrait',
      });
      showToast.success('PDF oficial generado y descargado exitosamente');
    } catch (err) {
      console.error('Error al generar PDF:', err);
      showToast.error('No se pudo generar el archivo PDF');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleViewPdfReal = async () => {
    try {
      setIsPdfLoading(true);
      if (!pdfBlobUrl) {
        const url = await generateElementPdfBlobUrl('printable-report-document', {
          title: reportResult.title,
          scale: 2,
          orientation: items.length > 0 && Object.keys(items[0]).length > 6 ? 'landscape' : 'portrait',
        });
        setPdfBlobUrl(url);
      }
      setViewMode('pdf');
      showToast.success('Vista de PDF real cargada.');
    } catch (err) {
      console.error('Error al generar vista previa PDF:', err);
      showToast.error('No se pudo generar el PDF para previsualización');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenPdfNewTab = async () => {
    try {
      setIsPdfLoading(true);
      await openElementPdfPreview('printable-report-document', {
        title: reportResult.title,
        scale: 2,
        orientation: items.length > 0 && Object.keys(items[0]).length > 6 ? 'landscape' : 'portrait',
      });
    } catch (err) {
      console.error('Error al abrir PDF:', err);
      showToast.error('No se pudo abrir el archivo PDF en nueva pestaña');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (!items.length) {
      showToast.error('No hay datos para exportar');
      return;
    }
    const sample = items[0];
    const columns = Object.keys(sample)
      .filter((k) => k !== 'id')
      .map((k) => ({
        header: k.toUpperCase(),
        key: k,
      }));

    exportToExcelTable(
      `${reportResult.reportType}_${new Date().toISOString().split('T')[0]}`,
      reportResult.title,
      columns,
      items,
      {
        institution: institucion?.nombre || 'Diaconía FRIF IFD',
        subtitle: reportResult.title,
        date: currentDate,
      }
    );
    showToast.success('Archivo Excel descargado exitosamente');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reporte Oficial del Sistema TI" size="4xl">
      <div className="space-y-3">
        {/* ─────────────────────────────────────────────────────────────
            BARRA DE ACCIONES SUPERIOR (Patrón Asignaciones / Regla 14)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-2 p-2 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/80">
          {/* Selector de Modo: Vista Documento vs Visor PDF Real */}
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant={viewMode === 'document' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('document')}
              className="py-1 px-2.5 h-7 rounded-md text-xs font-semibold"
            >
              Vista Documento
            </Button>
            <Button
              type="button"
              variant={viewMode === 'pdf' ? 'primary' : 'ghost'}
              size="sm"
              onClick={handleViewPdfReal}
              className="py-1 px-2.5 h-7 rounded-md text-xs font-semibold"
            >
              Visor PDF Real
            </Button>
          </div>

          {/* Botones de Acción PDF Real y Excel */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              onClick={handleExportExcel}
              className="h-7 text-xs border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
              title="Descargar en formato Excel estructurado"
            >
              <span className="hidden sm:inline">Excel</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-3.5 h-3.5" />}
              onClick={handleOpenPdfNewTab}
              isLoading={isPdfLoading}
              className="h-7 text-xs"
              title="Abrir archivo PDF real en nueva pestaña"
            >
              <span className="hidden sm:inline">Abrir PDF</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={handleDownloadPdf}
              isLoading={isPdfLoading}
              className="h-7 text-xs font-bold"
              title="Descargar archivo PDF al disco"
            >
              Descargar PDF
            </Button>
          </div>
        </div>

        {/* Visor PDF Real incrustado si está en viewMode === 'pdf' */}
        {viewMode === 'pdf' && pdfBlobUrl && (
          <div className="w-full h-[65vh] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner bg-slate-900">
            <iframe
              src={pdfBlobUrl}
              title="Visor PDF Real"
              className="w-full h-full border-0"
            />
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            HOJA DE IMPRESIÓN FORMAL (Estructura visual idéntica a Asignaciones)
           ───────────────────────────────────────────────────────────── */}
        <div
          id="printable-report-document"
          className="bg-white text-slate-900 p-8 border border-slate-200 rounded-xl shadow-xs space-y-6 text-xs font-sans print:border-none print:shadow-none print:p-0 print:m-0"
        >
          {/* Membrete Oficial */}
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3">
              {institucion.logoInformes || institucion.logoSistema ? (
                <div className="h-12 max-w-[140px] flex items-center justify-center shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={institucion.logoInformes || institucion.logoSistema || ''}
                    alt={institucion.nombre}
                    className="max-h-12 max-w-[140px] object-contain"
                  />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-lg bg-blue-700 text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-xs">
                  DI
                </div>
              )}
              <div>
                <h2 className="text-base font-bold uppercase tracking-wide text-slate-900 leading-tight">
                  {institucion.nombre}
                </h2>
                <p className="text-[11px] text-slate-600 font-medium">
                  {institucion.departamento}
                </p>
                <p className="text-[10px] text-slate-400">
                  {institucion.subtitulo}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block px-2.5 py-1 bg-slate-100 font-mono font-bold text-xs rounded border border-slate-300 uppercase">
                REPORTE #{reportResult.reportType.substring(0, 10).toUpperCase()}
              </span>
              <p className="text-[10px] text-slate-500 mt-1 font-medium">Fecha: {currentDate}</p>
            </div>
          </div>

          {/* Título Centrado del Reporte */}
          <div className="text-center space-y-1">
            <h1 className="text-sm font-black uppercase tracking-wider text-slate-900">
              {reportResult.title}
            </h1>
            <p className="text-[11px] text-slate-600 max-w-xl mx-auto leading-tight">
              Informe consolidado de auditoría técnica emitido por el Sistema Arkora TI para control institucional.
            </p>
          </div>

          {/* 1. Resumen Ejecutivo con franja gris institucional */}
          <div className="space-y-2">
            <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase tracking-wide rounded">
              1. Resumen Ejecutivo y Totales
            </div>
            <div className="grid grid-cols-3 gap-3 px-2">
              <div>
                <span className="text-slate-500 block text-[10px]">Total Registros:</span>
                <span className="font-mono font-bold text-blue-700 text-xs">
                  {items.length} elementos
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">
                  {reportResult.summary.etiquetaPrimaria}:
                </span>
                <span className="font-semibold text-slate-800 text-xs">
                  {reportResult.summary.valorPrimario}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">
                  {reportResult.summary.etiquetaSecundaria || 'Estado General'}:
                </span>
                <span className="font-semibold text-emerald-700 text-xs">
                  {reportResult.summary.valorSecundario || 'Verificado'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Tabla Consolidada de Registros con franja gris institucional */}
          <div className="space-y-2">
            <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 text-[11px] uppercase tracking-wide rounded">
              2. Detalle de Registros
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10px]">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50">
                    <th className="py-1.5 px-2 font-bold text-slate-700 uppercase">#</th>
                    {Object.keys(items[0] || {})
                      .filter((k) => k !== 'id')
                      .map((key) => (
                        <th
                          key={key}
                          className="py-1.5 px-2 font-bold text-slate-700 uppercase tracking-wider"
                        >
                          {key.replace(/([A-Z])/g, ' $1').toUpperCase()}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                      <td className="py-1 px-2 font-mono text-slate-400">{idx + 1}</td>
                      {Object.entries(row)
                        .filter(([k]) => k !== 'id')
                        .map(([key, val], cellIdx) => (
                          <td key={cellIdx} className="py-1 px-2 text-slate-800 font-medium">
                            {typeof val === 'object' ? JSON.stringify(val) : String(val ?? '-')}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Nota de Auditoría al pie (Sin firmas forzadas, solo nota formal institucional) */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
            <span>Sistema de Gestión de Equipos TI - Diaconía FRIF IFD</span>
            <span className="font-mono">Generado el {currentDate}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
