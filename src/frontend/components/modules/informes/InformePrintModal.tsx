// src/frontend/components/modules/informes/InformePrintModal.tsx
// Ficha Oficial de Informe Técnico TI — estándar arkora-pdf-design (#10263F, INF-1000+, 1 sola hoja Carta)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import {
  Download,
  Eye,
  Calendar,
  FileText,
  User,
  Wrench,
  Building2,
  MapPin,
  Tag,
  Laptop,
  Hash,
  Settings,
  AlertTriangle,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react';
import type { InformeWithRelations } from '@/types/orden.types';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import { calcularAntiguedad, formatPdfDate } from '@/frontend/utils/antiguedad';
import {
  CorporatePdfShell,
  PdfSectionBar,
  PdfFieldCell,
  PdfAutoFitBox,
  PdfSignatureGrid,
  type PdfSignatureItem,
} from '@/frontend/components/pdf';

export interface InformePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  informe: InformeWithRelations | null;
}

const iconDark = { size: 12, strokeWidth: 1.25, color: '#000000' };
const iconLight = { size: 11, strokeWidth: 1.35, color: '#FFFFFF' };

export function InformePrintModal({
  isOpen,
  onClose,
  informe,
}: InformePrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, config, informe]);

  const antiguedad = useMemo(
    () => calcularAntiguedad(informe?.orden?.equipo?.fecha_ingreso, informe?.fecha),
    [informe?.orden?.equipo?.fecha_ingreso, informe?.fecha],
  );

  const firmasResueltas = useMemo<PdfSignatureItem[]>(() => {
    const base = config.firmasInformes || [];
    return base.map((firma) => {
      let resolvedName = firma.nombre?.trim() || '';
      if (!resolvedName) {
        const cargoLower = firma.cargo.toLowerCase();
        if (cargoLower.includes('técnic') || cargoLower.includes('tecnic') || cargoLower.includes('evaluador')) {
          resolvedName = informe?.tecnico?.name || '';
        }
      }
      return { ...firma, resolvedName };
    });
  }, [config.firmasInformes, informe?.tecnico?.name]);

  if (!isOpen || !informe) return null;

  const codigoInforme = informe.numero_informe?.trim() || `INF-${1000 + informe.id - 1}`;
  const pdfElementId = 'printable-informe-tecnico';
  const filename = `Informe-Tecnico-${codigoInforme}.pdf`;

  const equipo = informe.orden?.equipo;
  const marcaModelo = [equipo?.marca?.nombre, equipo?.modelo?.nombre].filter(Boolean).join(' · ');
  const agenciaArea = [
    informe.agencia?.nombre || informe.orden?.funcionario?.agencia?.nombre,
    informe.orden?.funcionario?.departamento_area,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleDownloadPdf = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        showToast.success('PDF del Informe Técnico descargado exitosamente');
        return;
      }
      await downloadElementAsPdf(pdfElementId, filename, {
        title: `Informe Técnico ${codigoInforme}`,
        format: 'letter',
        scale: 2.5,
      });
      showToast.success('PDF del Informe Técnico descargado exitosamente');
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
      const url = await generateElementPdfBlobUrl(pdfElementId, {
        title: `Informe-Tecnico-${codigoInforme}`,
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
      const url = await generateElementPdfBlobUrl(pdfElementId, {
        title: `Informe Técnico ${codigoInforme}`,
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
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" hideHeader={true}>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 p-2 bg-slate-100 dark:bg-slate-800/90 rounded-[6px] border border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-[4px] border border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant={viewMode === 'document' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('document')}
              className="py-1 px-2.5 h-7 rounded-[4px] text-xs font-semibold"
            >
              Vista Documento
            </Button>
            <Button
              type="button"
              variant={viewMode === 'pdf' ? 'primary' : 'ghost'}
              size="sm"
              onClick={handleViewPdfReal}
              isLoading={isPdfLoading && viewMode !== 'pdf'}
              className="py-1 px-2.5 h-7 rounded-[4px] text-xs font-semibold"
            >
              Visor PDF Real
            </Button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-3.5 h-3.5" />}
              onClick={handleOpenPdfNewTab}
              isLoading={isPdfLoading}
            >
              Abrir PDF
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={handleDownloadPdf}
              isLoading={isPdfLoading}
            >
              Descargar PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>

        {viewMode === 'pdf' ? (
          <div className="w-full h-[76vh] rounded-[6px] overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-900">
            {pdfBlobUrl && (
              <iframe
                src={pdfBlobUrl}
                className="w-full h-full border-0"
                title={`PDF Informe ${codigoInforme}`}
              />
            )}
          </div>
        ) : (
          <div className="overflow-auto max-h-[78vh] bg-slate-200/70 dark:bg-slate-900/70 p-3 rounded-[6px]">
            <CorporatePdfShell
              id={pdfElementId}
              documentTitle={`INFORME TÉCNICO ${codigoInforme}`}
              institucion={config.institucion}
              areaSubtitle="Infraestructura y Soporte Técnico"
              antiguedad={antiguedad}
              legalNote="El presente informe técnico certifica la evaluación, diagnóstico y acciones ejecutadas sobre el activo institucional conforme a las políticas de soporte y control de activos de Diaconía."
            >
              {/* Fila de 4 celdas */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
                <PdfFieldCell
                  label="FECHA DE INFORME"
                  value={formatPdfDate(informe.fecha)}
                  icon={<Calendar {...iconDark} />}
                />
                <PdfFieldCell
                  label="ORDEN ASOCIADA"
                  value={informe.orden?.numero_orden}
                  icon={<FileText {...iconDark} />}
                />
                <PdfFieldCell
                  label="TIPO DE INFORME"
                  value={informe.tipo_informe}
                  icon={<ClipboardCheck {...iconDark} />}
                />
                <PdfFieldCell
                  label="TÉCNICO EVALUADOR"
                  value={informe.tecnico?.name}
                  icon={<Wrench {...iconDark} />}
                />
              </div>

              {/* DATOS DEL INFORME Y SOLICITANTE */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS GENERALES Y CUSTODIO" icon={<User {...iconLight} />} />
                <div className="grid" style={{ gridTemplateColumns: '40% 30% 30%' }}>
                  <PdfFieldCell
                    label="TÍTULO DEL INFORME"
                    value={informe.titulo}
                    icon={<FileText {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="FUNCIONARIO / CUSTODIO"
                    value={informe.orden?.funcionario?.nombre}
                    icon={<User {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="AGENCIA / ÁREA"
                    value={agenciaArea}
                    icon={<MapPin {...iconDark} />}
                  />
                </div>
              </div>

              {/* DATOS DEL EQUIPO + FOTO */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS DEL EQUIPO" icon={<Laptop {...iconLight} />} />
                <div className="flex w-full">
                  <div className="grid flex-1 min-w-0" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <PdfFieldCell
                      label="CÓDIGO DE ACTIVO"
                      value={equipo?.numero_etiqueta}
                      icon={<Tag {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="TIPO DE EQUIPO"
                      value={equipo?.tipo_equipo?.nombre}
                      icon={<Laptop {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="MARCA Y MODELO"
                      value={marcaModelo}
                      icon={<Settings {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="N.º DE SERIE"
                      value={equipo?.numero_serie}
                      icon={<Hash {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="ESTADO DE LA ORDEN"
                      value={informe.orden?.estado?.replace(/_/g, ' ').toUpperCase()}
                      icon={<CheckCircle2 {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="AGENCIA REGISTRADA"
                      value={informe.agencia?.nombre || informe.orden?.funcionario?.agencia?.nombre}
                      icon={<Building2 {...iconDark} />}
                    />
                  </div>
                  <div
                    className="shrink-0 bg-white flex items-center justify-center overflow-hidden p-[4pt]"
                    style={{ width: '104pt', border: '0.8pt solid #000000' }}
                  >
                    {equipo?.imagen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={equipo.imagen}
                        alt={equipo.numero_etiqueta}
                        className="w-full h-full object-contain max-h-[72pt]"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center gap-[3pt]">
                        <Laptop size={22} strokeWidth={1.1} color="#9CA3AF" />
                        <span style={{ fontSize: '6.5pt', color: '#6B7280' }}>Sin fotografía</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* DESCRIPCIÓN Y DIAGNÓSTICO FINAL */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: '1fr 1fr', gap: '8pt' }}>
                <PdfAutoFitBox
                  title="DESCRIPCIÓN / ANTECEDENTES"
                  icon={<FileText {...iconLight} />}
                  height="175pt"
                  contentKey={informe.descripcion || ''}
                >
                  {informe.descripcion?.trim() || '—'}
                </PdfAutoFitBox>

                <PdfAutoFitBox
                  title="DIAGNÓSTICO FINAL"
                  icon={<AlertTriangle {...iconLight} />}
                  height="175pt"
                  contentKey={informe.diagnostico_final || ''}
                >
                  {informe.diagnostico_final?.trim() || '—'}
                </PdfAutoFitBox>
              </div>

              {/* SOLUCIÓN APLICADA */}
              <PdfAutoFitBox
                title="SOLUCIÓN APLICADA / RECOMENDACIONES"
                icon={<Wrench {...iconLight} />}
                className="flex-1 min-h-[110pt]"
                contentKey={informe.solucion_aplicada || ''}
              >
                {informe.solucion_aplicada?.trim() || '—'}
              </PdfAutoFitBox>

              {/* Firmas dinámicas según Configuración */}
              <div className="shrink-0">
                <PdfSignatureGrid firmas={firmasResueltas} />
              </div>
            </CorporatePdfShell>
          </div>
        )}
      </div>
    </Modal>
  );
}
