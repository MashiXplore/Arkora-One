// src/frontend/components/modules/asignaciones/AsignacionPrintModal.tsx
// Acta Oficial de Asignación y Entrega de Activo TI — estándar arkora-pdf-design (#10263F, 1 sola hoja Carta)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import {
  Download,
  Eye,
  Calendar,
  User,
  Briefcase,
  Phone,
  Building2,
  MapPin,
  Mail,
  Tag,
  Laptop,
  Hash,
  Settings,
  CheckCircle2,
  FileText,
  Eye as EyeIcon,
} from 'lucide-react';
import type { EquipoWithRelations } from '@/types/equipo.types';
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

export interface AsignacionPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipo: EquipoWithRelations | null;
}

const iconDark = { size: 12, strokeWidth: 1.25, color: '#000000' };
const iconLight = { size: 11, strokeWidth: 1.35, color: '#FFFFFF' };

export function AsignacionPrintModal({
  isOpen,
  onClose,
  equipo,
}: AsignacionPrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, config, equipo]);

  const specs = useMemo<Array<[string, string]>>(() => {
    if (!equipo?.especificaciones) return [];
    let obj: Record<string, unknown> | null = null;
    if (typeof equipo.especificaciones === 'string') {
      try {
        const parsed: unknown = JSON.parse(equipo.especificaciones);
        if (typeof parsed === 'object' && parsed !== null) {
          obj = parsed as Record<string, unknown>;
        }
      } catch {
        obj = null;
      }
    } else if (typeof equipo.especificaciones === 'object') {
      obj = equipo.especificaciones as Record<string, unknown>;
    }
    if (!obj) return [];
    const entries: Array<[string, string]> = [];
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null && typeof v !== 'object' && String(v).trim() !== '') {
        entries.push([k.replace(/_/g, ' '), String(v)]);
      }
    }
    return entries;
  }, [equipo?.especificaciones]);

  const antiguedad = useMemo(
    () => calcularAntiguedad(equipo?.fecha_ingreso || equipo?.createdAt, new Date()),
    [equipo?.fecha_ingreso, equipo?.createdAt],
  );

  const firmasResueltas = useMemo<PdfSignatureItem[]>(() => {
    const base = config.firmasAsignaciones || [];
    return base.map((firma) => {
      let resolvedName = firma.nombre?.trim() || '';
      if (!resolvedName) {
        const cargoLower = firma.cargo.toLowerCase();
        if (cargoLower.includes('custodio') || cargoLower.includes('recibe') || cargoLower.includes('recepción')) {
          resolvedName = equipo?.funcionario?.nombre || '';
        }
      }
      return { ...firma, resolvedName };
    });
  }, [config.firmasAsignaciones, equipo?.funcionario?.nombre]);

  if (!isOpen || !equipo) return null;

  const pdfElementId = 'printable-acta-asignacion';
  const filename = `Acta-Asignacion-${equipo.numero_etiqueta}.pdf`;
  const funcionario = equipo.funcionario;
  const marcaModelo = [equipo.marca?.nombre, equipo.modelo?.nombre].filter(Boolean).join(' · ');
  const agenciaArea = [funcionario?.agencia?.nombre, funcionario?.departamento_area]
    .filter(Boolean)
    .join(' · ');

  const handleDownloadPdf = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        showToast.success('PDF del Acta de Asignación descargado exitosamente');
        return;
      }
      await downloadElementAsPdf(pdfElementId, filename, {
        title: `Acta de Asignación ${equipo.numero_etiqueta}`,
        format: 'letter',
        scale: 2.5,
      });
      showToast.success('PDF del Acta de Asignación descargado exitosamente');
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
        title: `Acta-Asignacion-${equipo.numero_etiqueta}`,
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
        title: `Acta de Asignación ${equipo.numero_etiqueta}`,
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
                title={`PDF Acta ${equipo.numero_etiqueta}`}
              />
            )}
          </div>
        ) : (
          <div className="overflow-auto max-h-[78vh] bg-slate-200/70 dark:bg-slate-900/70 p-3 rounded-[6px]">
            <CorporatePdfShell
              id={pdfElementId}
              documentTitle={`ACTA DE ASIGNACIÓN ${equipo.numero_etiqueta}`}
              institucion={config.institucion}
              areaSubtitle="Infraestructura y Soporte Técnico"
              antiguedad={antiguedad}
              legalNote="El funcionario custodio declara recibir el equipo institucional en las condiciones descritas, comprometiéndose a su uso adecuado y resguardo conforme a las políticas de custodia de activos de Diaconía."
            >
              {/* Fila de 3 celdas de control */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <PdfFieldCell
                  label="FECHA DE EMISIÓN"
                  value={formatPdfDate(new Date())}
                  icon={<Calendar {...iconDark} />}
                />
                <PdfFieldCell
                  label="ESTADO OPERATIVO"
                  value={equipo.estado_operativo?.replace(/_/g, ' ').toUpperCase()}
                  icon={<CheckCircle2 {...iconDark} />}
                />
                <PdfFieldCell
                  label="FECHA DE INCORPORACIÓN"
                  value={formatPdfDate(equipo.fecha_ingreso)}
                  icon={<Calendar {...iconDark} />}
                />
              </div>

              {/* DATOS DEL CUSTODIO */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS DEL FUNCIONARIO CUSTODIO" icon={<User {...iconLight} />} />
                <div className="grid" style={{ gridTemplateColumns: '29% 37% 34%' }}>
                  <PdfFieldCell
                    label="FUNCIONARIO"
                    value={funcionario?.nombre || 'Sin asignar'}
                    icon={<User {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="CARGO / FUNCIÓN"
                    value={funcionario?.cargo?.nombre}
                    icon={<Briefcase {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="TELÉFONO / CELULAR"
                    value={funcionario?.telefono}
                    icon={<Phone {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="SUCURSAL"
                    value={funcionario?.agencia?.sucursal?.nombre}
                    icon={<Building2 {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="AGENCIA / ÁREA"
                    value={agenciaArea}
                    icon={<MapPin {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="CORREO CORPORATIVO"
                    value={funcionario?.correo}
                    icon={<Mail {...iconDark} />}
                  />
                </div>
              </div>

              {/* DATOS DEL EQUIPO + FOTO */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS DEL EQUIPO ASIGNADO" icon={<Laptop {...iconLight} />} />
                <div className="flex w-full">
                  <div className="grid flex-1 min-w-0" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <PdfFieldCell
                      label="CÓDIGO DE ACTIVO"
                      value={equipo.numero_etiqueta}
                      icon={<Tag {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="TIPO DE EQUIPO"
                      value={equipo.tipo_equipo?.nombre}
                      icon={<Laptop {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="MARCA Y MODELO"
                      value={marcaModelo}
                      icon={<Settings {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="N.º DE SERIE"
                      value={equipo.numero_serie}
                      icon={<Hash {...iconDark} />}
                    />
                  </div>
                  <div
                    className="shrink-0 bg-white flex items-center justify-center overflow-hidden p-[4pt]"
                    style={{ width: '104pt', border: '0.8pt solid #000000' }}
                  >
                    {equipo.imagen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={equipo.imagen}
                        alt={equipo.numero_etiqueta}
                        className="w-full h-full object-contain max-h-[54pt]"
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

              {/* ESPECIFICACIONES TÉCNICAS */}
              <PdfAutoFitBox
                title="ESPECIFICACIONES TÉCNICAS DEL ACTIVO"
                icon={<FileText {...iconLight} />}
                height="185pt"
                contentKey={specs.map((s) => s.join(':')).join('|')}
              >
                {specs.length > 0 ? (
                  <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '4pt 12pt' }}>
                    {specs.map(([k, v]) => (
                      <div key={k} className="break-words">
                        <strong className="uppercase text-black">{k}:</strong> {v}
                      </div>
                    ))}
                  </div>
                ) : (
                  '—'
                )}
              </PdfAutoFitBox>

              {/* OBSERVACIONES DE ENTREGA */}
              <PdfAutoFitBox
                title="OBSERVACIONES Y CONDICIONES DE ENTREGA"
                icon={<EyeIcon {...iconLight} />}
                className="flex-1 min-h-[110pt]"
                contentKey={equipo.observaciones || ''}
              >
                {equipo.observaciones?.trim() || '—'}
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
