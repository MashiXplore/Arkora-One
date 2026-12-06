// src/frontend/components/modules/ordenes/OrdenPrintModal.tsx
// Ficha / Acta Oficial de Orden de Servicio Técnico TI con diseño corporativo institucional
// Cumple con la Regla 14 de AGENTS.md: Estándar Visual de Documentos y Visores PDF con PDF real descargable en tamaño Carta (Letter)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import {
  Download,
  Eye,
  User,
  Laptop,
  FileText,
  MapPin,
  Globe,
  Phone,
  Mail,
  Briefcase,
  Building2,
  Hash,
  Cpu,
  Wrench,
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import type { OrdenWithRelations } from '@/types/orden.types';
import { DEFAULT_CONFIG } from '@/types/config.types';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  openElementPdfPreview,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';

export interface OrdenPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  orden: OrdenWithRelations | null;
}

export function OrdenPrintModal({
  isOpen,
  onClose,
  orden,
}: OrdenPrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  // Limpiar el PDF en memoria cuando se modifica la configuración o se abre el modal
  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, config, orden]);

  const parsedSpecs = useMemo(() => {
    if (!orden?.especificaciones) return null;
    try {
      if (typeof orden.especificaciones === 'string') {
        return JSON.parse(orden.especificaciones) as Record<string, any>;
      }
      return orden.especificaciones as Record<string, any>;
    } catch {
      return null;
    }
  }, [orden?.especificaciones]);

  if (!isOpen || !orden) return null;

  const institucion = config.institucion;

  // Formato de fechas amigable
  const formatDate = (dateVal: string | Date | null) => {
    if (!dateVal) return 'No especificada';
    return new Date(dateVal).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const currentDateFormatted = new Date().toLocaleDateString('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const formatServicioLabel = (tipo: string) => {
    switch (tipo) {
      case 'instalacion':
        return 'Software (S.O., Programas, Configuración)';
      case 'reparacion':
        return 'Hardware (Componentes, Reparación, Piezas)';
      case 'mantenimiento_preventivo':
        return 'Mantenimiento Preventivo (Limpieza y Ajustes)';
      case 'mantenimiento_correctivo':
        return 'Mantenimiento Correctivo (Resolución de Averías)';
      case 'diagnostico':
        return 'Diagnóstico General / Evaluación Técnica';
      default:
        return tipo.replace('_', ' ').toUpperCase();
    }
  };

  const handleDownloadPdf = async () => {
    const filename = `Orden-Servicio-${orden.numero_orden}.pdf`;
    try {
      setIsPdfLoading(true);
      // Si el PDF real ya fue generado en memoria (en el visor), se descarga directamente
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        showToast.success('PDF de la Orden de Servicio descargado exitosamente');
        return;
      }

      // Si no, se captura directamente el elemento en tamaño Carta
      await downloadElementAsPdf('printable-orden-servicio', filename, {
        title: `Orden de Servicio ${orden.numero_orden}`,
        format: 'letter',
        scale: 2.5,
      });
      showToast.success('PDF de la Orden de Servicio descargado exitosamente');
    } catch (err) {
      showToast.error('No se pudo generar el archivo PDF');
      console.error(err);
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleViewPdfReal = async () => {
    try {
      if (pdfBlobUrl) {
        setViewMode('pdf');
        return;
      }

      setIsPdfLoading(true);
      const url = await generateElementPdfBlobUrl('printable-orden-servicio', {
        title: `Orden-Servicio-${orden.numero_orden}`,
        format: 'letter',
        scale: 2.5,
      });
      setPdfBlobUrl(url);
      setViewMode('pdf');
      showToast.success('Visor de PDF real cargado en tamaño Carta');
    } catch (err) {
      showToast.error('No se pudo generar el PDF para previsualización');
      console.error(err);
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenPdfNewTab = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        window.open(pdfBlobUrl, '_blank');
        return;
      }

      const url = await generateElementPdfBlobUrl('printable-orden-servicio', {
        title: `Orden de Servicio ${orden.numero_orden}`,
        format: 'letter',
        scale: 2.5,
      });
      setPdfBlobUrl(url);
      window.open(url, '_blank');
    } catch (err) {
      showToast.error('No se pudo abrir el archivo PDF');
      console.error(err);
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ficha Oficial de Orden de Servicio Técnico"
      size="2xl"
    >
      <div className="space-y-3">
        {/* Barra superior fija de controles para PDF Real */}
        <div className="flex items-center justify-between gap-2 p-2 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/80">
          {/* Selector de Modo: Vista Documento vs Visor PDF */}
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
              isLoading={isPdfLoading && viewMode !== 'pdf'}
              className="py-1 px-2.5 h-7 rounded-md text-xs font-semibold"
            >
              Visor PDF Real
            </Button>
          </div>

          {/* Botones de Acción PDF Real */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-3.5 h-3.5" />}
              onClick={handleOpenPdfNewTab}
              isLoading={isPdfLoading}
              title="Abrir archivo PDF real en pestaña"
            >
              Abrir PDF
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={handleDownloadPdf}
              isLoading={isPdfLoading}
              title="Descargar archivo PDF al disco"
            >
              Descargar PDF
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            SOLO SE MUESTRA UNA VISTA A LA VEZ: NUNCA DUPLICADAS
           ══════════════════════════════════════════════════════════════ */}
        {viewMode === 'pdf' ? (
          /* Visor PDF Real: se muestra EXCLUSIVAMENTE cuando viewMode === 'pdf' */
          <div className="w-full h-[75vh] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner bg-slate-900">
            {pdfBlobUrl ? (
              <iframe
                src={pdfBlobUrl}
                title="Visor PDF Real"
                className="w-full h-full border-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500" />
                <span className="text-xs font-semibold">Generando Visor PDF Real...</span>
              </div>
            )}
          </div>
        ) : (
          /* ══════════════════════════════════════════════════════════════
              HOJA BLANCA FORMAL DEL DOCUMENTO EN TAMAÑO CARTA (LETTER)
              Dimensionada a 800px × 1035px (proporción 1:1.294 de Carta)
              Con flex-col justify-between para cubrir toda la hoja Carta
             ══════════════════════════════════════════════════════════════ */
          <div
            id="printable-orden-servicio"
            className="bg-white text-slate-900 p-6 sm:p-7 border border-slate-200 rounded-xl shadow-xs text-xs font-sans print:border-none print:shadow-none print:p-0 print:m-0 w-full max-w-[800px] mx-auto min-h-[1035px] flex flex-col justify-between"
          >
            {/* SECCIÓN SUPERIOR Y CENTRAL DEL DOCUMENTO */}
            <div className="space-y-3">
              {/* 1. MEMBRETE OFICIAL Y RECUADRO DE CONTROL */}
              <div className="flex items-center justify-between gap-4">
                {/* Logotipo y Título de Departamento */}
                <div className="flex items-center gap-3">
                  {institucion.logoInformes || institucion.logoSistema ? (
                    <div className="h-12 max-w-[140px] flex items-center justify-center shrink-0">
                      <img
                        crossOrigin="anonymous"
                        src={institucion.logoInformes || institucion.logoSistema || ''}
                        alt={institucion.nombre}
                        className="max-h-12 max-w-[140px] object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0d2a4a] to-cyan-600 text-white font-black text-xl flex items-center justify-center shrink-0 shadow-xs">
                        D
                      </div>
                      <div>
                        <h2 className="text-base font-black tracking-tight text-[#0d2a4a] leading-tight">
                          Diaconía
                        </h2>
                        <p className="text-[10px] text-cyan-700 font-semibold tracking-wide">
                          Servimos con propósito
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="h-9 w-[1.5px] bg-slate-300 mx-1 hidden sm:block" />

                  <div className="flex flex-col justify-center">
                    <span className="text-xs font-bold text-slate-800 leading-tight">
                      {institucion.departamento || 'Departamento de Tecnologías de la Información'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {institucion.nombre}
                    </span>
                  </div>
                </div>

                {/* Recuadro de Metadatos Dividido en Dos Partes */}
                <div className="bg-slate-100/90 border border-slate-200/90 rounded-xl p-2.5 flex items-center gap-3.5 shrink-0 shadow-2xs">
                  {/* Parte 1: Número de Orden y Fecha */}
                  <div className="pr-3.5 border-r border-slate-300 space-y-0.5">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block leading-tight">
                        N.° de Orden
                      </span>
                      <span className="text-sm sm:text-base font-black font-mono text-[#0d2a4a] tracking-tight block leading-tight">
                        {orden.numero_orden}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-0.5 text-[11px] text-slate-700">
                      <div>
                        <span className="font-bold text-slate-900">Fecha:</span>{' '}
                        <span className="text-slate-700">{formatDate(orden.fecha)}</span>
                      </div>
                      <span className="text-slate-300">•</span>
                      <div>
                        <span className="font-bold text-slate-900">Versión:</span>{' '}
                        <span className="text-slate-600">1.0</span>
                      </div>
                    </div>
                  </div>

                  {/* Parte 2: Estado de la Orden y Prioridad */}
                  <div className="pl-0.5 text-center sm:text-left min-w-[105px]">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block leading-tight">
                      Estado de Orden
                    </span>
                    <div className="flex items-baseline gap-1 my-0.5 justify-center sm:justify-start">
                      <span className="text-xs font-black uppercase tracking-wide text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                        {orden.estado.replace('_', ' ')}
                      </span>
                    </div>
                    <span className="text-[9px] font-bold text-slate-500 block leading-tight">
                      Prioridad: <span className="uppercase text-amber-700 font-bold">{orden.prioridad}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. BARRA DE TÍTULO PRINCIPAL (Navy con Acento Cian) */}
              <div className="pt-0.5">
                <div className="bg-[#0d2a4a] text-white py-1.5 px-4 rounded-lg text-center shadow-2xs">
                  <h1 className="text-sm font-black uppercase tracking-wider text-white">
                    ORDEN OFICIAL DE SERVICIO TÉCNICO TI
                  </h1>
                </div>
                <div className="h-1 bg-cyan-600 rounded-full w-full mt-1.5" />
              </div>

              {/* 3. TARJETA: DATOS DEL SOLICITANTE CON ICONOS Y DETALLES */}
              <div className="rounded-lg overflow-hidden border border-slate-200 bg-white shadow-2xs">
                <div className="bg-[#0d2a4a] text-white px-3 py-1.5 flex items-center gap-2 font-bold text-[11px] uppercase tracking-wide">
                  <User className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Datos del Solicitante y Dependencia</span>
                </div>
                <div className="p-2.5 grid grid-cols-3 gap-x-3 text-xs divide-x divide-slate-200">
                  {/* Columna 1: Funcionario y Cargo */}
                  <div className="space-y-1.5 pr-2">
                    <div className="flex items-start gap-1.5">
                      <User className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Funcionario Solicitante:
                        </span>
                        <span className="text-slate-900 font-bold text-xs">
                          {orden.funcionario.nombre}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Cargo / Función:
                        </span>
                        <span className="text-slate-700 text-xs font-semibold">
                          {orden.funcionario.cargo?.nombre || 'Personal Institucional'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Columna 2: Sucursal y Agencia / Área */}
                  <div className="space-y-1.5 px-3">
                    <div className="flex items-start gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Sucursal:
                        </span>
                        <span className="text-slate-700 text-xs font-medium">
                          {orden.funcionario.agencia?.sucursal?.nombre || 'Sede Central'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Agencia / Área:
                        </span>
                        <span className="text-slate-700 text-xs font-medium">
                          {orden.funcionario.agencia?.nombre || 'Sede Operativa'}
                          {orden.funcionario.departamento_area ? ` · ${orden.funcionario.departamento_area}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Columna 3: Contacto */}
                  <div className="space-y-1.5 pl-3">
                    <div className="flex items-start gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Teléfono / Celular:
                        </span>
                        <span className="text-slate-700 text-xs font-medium font-mono">
                          {orden.funcionario.telefono || 'No registrado'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-cyan-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider text-slate-500">
                          Correo Corporativo:
                        </span>
                        <span className="text-slate-700 text-xs font-medium truncate block max-w-[190px]">
                          {orden.funcionario.correo || 'No registrado'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. TARJETA: INFORMACIÓN DEL ACTIVO TI CON ESTRUCTURA DE 3 BLOQUES */}
              <div className="rounded-lg overflow-hidden border border-slate-200 bg-white shadow-2xs">
                <div className="bg-[#0d2a4a] text-white px-3 py-1.5 flex items-center gap-2 font-bold text-[11px] uppercase tracking-wide">
                  <Laptop className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Información del Activo TI a Intervenir</span>
                </div>

                <div className="p-3 grid grid-cols-12 gap-3 items-center">
                  {/* Bloque 1: Código de Activo y Serial */}
                  <div className="col-span-5 bg-slate-50 border border-slate-200/90 rounded-lg p-2.5 space-y-1.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Código de Activo:
                      </span>
                      <span className="text-sm font-black font-mono text-blue-700 tracking-tight block">
                        {orden.equipo.numero_etiqueta}
                      </span>
                    </div>

                    <div className="border-t border-slate-200 pt-1.5 flex flex-row items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <Hash className="w-3 h-3 text-slate-400" />
                          N.° de Serie:
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-800">
                          {orden.equipo.numero_serie || 'Sin número de serie'}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                          Técnico:
                        </span>
                        <span className="text-[11px] font-semibold text-slate-800">
                          {orden.tecnico?.name || 'Por asignar'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bloque 2: Tipo de Equipo, Marca y Modelo */}
                  <div className="col-span-4 bg-slate-50 border border-slate-200/90 rounded-lg p-2.5 space-y-1.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Laptop className="w-3 h-3 text-cyan-700" />
                        Tipo de Equipo:
                      </span>
                      <span className="text-xs font-bold text-slate-900 block">
                        {orden.equipo.tipo_equipo?.nombre || 'Equipo Informático'}
                      </span>
                    </div>

                    <div className="border-t border-slate-200 pt-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-cyan-700" />
                        Marca y Modelo:
                      </span>
                      <span className="text-xs font-semibold text-slate-800 block">
                        {orden.equipo.marca?.nombre} · {orden.equipo.modelo?.nombre}
                      </span>
                    </div>
                  </div>

                  {/* Bloque 3: Fotografía / Ilustración del Equipo */}
                  <div className="col-span-3 flex flex-col items-center justify-center">
                    {orden.equipo.imagen ? (
                      <div className="border border-slate-200 rounded-lg p-1 bg-white shadow-2xs flex flex-col items-center">
                        <img
                          crossOrigin="anonymous"
                          src={orden.equipo.imagen}
                          alt={orden.equipo.numero_etiqueta}
                          className="h-16 w-24 object-contain rounded"
                        />
                        <span className="text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                          Fotografía de Activo
                        </span>
                      </div>
                    ) : (
                      <div className="h-18 w-24 rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-1.5 shadow-2xs text-center">
                        <Laptop className="w-7 h-7 text-[#0d2a4a] opacity-80" />
                        <span className="text-[8.5px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                          Activo TI
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 5. TARJETA: MOTIVO / DIAGNÓSTICO INICIAL Y TIPO DE SERVICIO */}
              <div className="rounded-lg overflow-hidden border border-slate-200 bg-white shadow-2xs">
                <div className="bg-[#0d2a4a] text-white px-3 py-1.5 flex items-center justify-between font-bold text-[11px] uppercase tracking-wide">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Detalle del Requerimiento / Falla Reportada</span>
                  </div>
                  <span className="text-[10px] text-cyan-200 font-normal">
                    {parsedSpecs?.tipo_servicio_personalizado
                      ? String(parsedSpecs.tipo_servicio_personalizado)
                      : formatServicioLabel(orden.tipo_servicio)}
                  </span>
                </div>

                <div className="p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Fecha Estimada Entrega:
                        </span>
                        <span className="font-semibold text-slate-800">
                          {formatDate(orden.fecha_estimada_entrega)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Recepcionado por:
                        </span>
                        <span className="font-semibold text-slate-800">
                          {orden.recepcionista?.name || 'Ventanilla TI'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Descripción de la Falla / Motivo:
                    </span>
                    <div className="p-2.5 text-xs text-slate-700 leading-relaxed min-h-[46px] bg-slate-50/70 border border-slate-200 rounded-lg">
                      {orden.diagnostico_inicial?.trim() ||
                        'Se recibe el equipo para diagnóstico técnico exhaustivo, evaluación de componentes y mantenimiento según requerimiento.'}
                    </div>
                  </div>

                  {Array.isArray(parsedSpecs?.observaciones) && parsedSpecs.observaciones.length > 0 && (
                    <div className="p-2 bg-slate-50/80 border border-slate-200 rounded-lg text-[11px]">
                      <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Observaciones de Recepción:
                      </span>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-800 font-medium">
                        {parsedSpecs.observaciones.map((obs: string, idx: number) => (
                          <li key={idx}>{obs}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {parsedSpecs?.solucion_aplicada && (
                    <div className="p-2 bg-emerald-50/70 border border-emerald-200 rounded-lg text-[11px]">
                      <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-700 block mb-0.5">
                        Solución Aplicada (Cierre Directo):
                      </span>
                      <span className="text-slate-800 font-medium">
                        {String(parsedSpecs.solucion_aplicada)}
                      </span>
                    </div>
                  )}

                  {(parsedSpecs?.accesorios_entregados || parsedSpecs?.estado_fisico_ingreso) && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      {parsedSpecs.accesorios_entregados && (
                        <div className="p-2 bg-slate-50/80 border border-slate-200 rounded-lg">
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block">
                            Accesorios Entregados:
                          </span>
                          <span className="text-slate-800 font-medium">
                            {parsedSpecs.accesorios_entregados}
                          </span>
                        </div>
                      )}
                      {parsedSpecs.estado_fisico_ingreso && (
                        <div className="p-2 bg-slate-50/80 border border-slate-200 rounded-lg">
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 block">
                            Estado Físico al Ingreso:
                          </span>
                          <span className="text-slate-800 font-medium">
                            {parsedSpecs.estado_fisico_ingreso}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 6. DECLARACIÓN DE AUTORIZACIÓN Y SERVICIO */}
              <p className="text-[10px] text-slate-600 text-center leading-relaxed px-4 pt-1">
                La presente orden autoriza la intervención técnica del equipo para su diagnóstico, mantenimiento o reparación conforme a las políticas institucionales de soporte y custodia de activos de Diaconía.
              </p>
            </div>

            {/* SECCIÓN INFERIOR ANCLADA: FIRMAS CONFIGURADAS Y PIE DE PÁGINA */}
            <div className="space-y-3 pt-3">
              {/* 7. CUADRO DE FIRMAS DINÁMICAS (100% Desde Configuración del Sistema) */}
              {(() => {
                const firmas =
                  config.firmasOrdenes && config.firmasOrdenes.length > 0
                    ? config.firmasOrdenes
                    : DEFAULT_CONFIG.firmasOrdenes;

                // Retorna las columnas exactas según la cantidad de firmas configuradas
                const getGridColsClass = (count: number) => {
                  switch (count) {
                    case 1:
                      return 'grid-cols-1 max-w-xs mx-auto';
                    case 2:
                      return 'grid-cols-2 max-w-lg mx-auto';
                    case 3:
                      return 'grid-cols-3';
                    case 4:
                      return 'grid-cols-4';
                    case 5:
                      return 'grid-cols-5';
                    case 6:
                      return 'grid-cols-6';
                    default:
                      return 'grid-cols-3';
                  }
                };

                return (
                  <div className={`grid ${getGridColsClass(firmas.length)} gap-2.5 pt-1 w-full`}>
                    {firmas.map((firma, idx) => {
                      const cargoLower = (firma.cargo || '').toLowerCase();
                      const aclaracionLower = (firma.aclaracion || '').toLowerCase();

                      // Identificar si la firma corresponde al solicitante o al técnico
                      const esSolicitante =
                        cargoLower.includes('solicitante') ||
                        cargoLower.includes('custodio') ||
                        cargoLower.includes('funcionario') ||
                        aclaracionLower.includes('solicitante') ||
                        aclaracionLower.includes('custodio');

                      const esTecnico =
                        cargoLower.includes('técnico') ||
                        cargoLower.includes('tecnico') ||
                        cargoLower.includes('soporte') ||
                        aclaracionLower.includes('técnico') ||
                        aclaracionLower.includes('tecnico');

                      // Si se configuró un nombre específico en Configuración, se respeta estrictamente
                      let displayName = firma.nombre?.trim() || '';
                      if (!displayName) {
                        if (esSolicitante) {
                          displayName = orden.funcionario.nombre;
                        } else if (esTecnico) {
                          displayName = orden.tecnico?.name || '';
                        }
                      }

                      return (
                        <div
                          key={firma.id || idx}
                          className="bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-center flex flex-col justify-between min-h-[135px] shadow-2xs"
                        >
                          {/* Espacio limpio y amplio para estampar sello físico y firma manuscrita */}
                          <div className="h-20 w-full" />

                          {/* Línea de rúbrica y datos del firmante configurado */}
                          <div>
                            <div className="border-t border-slate-400 w-4/5 mx-auto mb-1" />
                            <span className="font-bold text-slate-900 text-[11px] block leading-tight min-h-[14px]">
                              {displayName || '\u00A0'}
                            </span>
                            {/* El cargo configurado en Configuración se respeta estrictamente */}
                            <span className="text-[9.5px] text-slate-600 block font-medium leading-tight">
                              {firma.cargo}
                            </span>
                            {firma.aclaracion && (
                              <span className="text-[9px] text-cyan-800 block font-bold uppercase tracking-wider mt-0.5">
                                {firma.aclaracion}
                              </span>
                            )}
                            {firma.dependencia && (
                              <span className="text-[8.5px] text-slate-400 block font-medium">
                                {firma.dependencia}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* 8. PIE DE PÁGINA CORPORATIVO (Fila Horizontal Continua) */}
              <div className="pt-2">
                <div className="h-1 bg-cyan-600 rounded-full w-full mb-2" />
                <div className="flex flex-row items-center justify-between text-[10px] text-slate-600 gap-2 w-full pt-0.5">
                  <div className="flex items-center gap-1.5 font-medium shrink-0">
                    <MapPin className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                    <span>
                      {institucion.nombre} · {institucion.ciudad || 'Bolivia'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 font-medium shrink-0">
                    <Globe className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                    <span>www.diaconia.org.bo</span>
                  </div>

                  <div className="flex items-center gap-1.5 font-medium shrink-0">
                    <Phone className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                    <span>(503) 2222-0000</span>
                  </div>

                  <div className="font-bold text-slate-800 text-[10px] shrink-0">
                    Página 1 de 1
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Botón de cierre en pantalla */}
        <div className="flex justify-end pt-1 print:hidden">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
