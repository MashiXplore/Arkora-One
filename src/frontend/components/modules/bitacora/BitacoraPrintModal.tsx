// src/frontend/components/modules/bitacora/BitacoraPrintModal.tsx
// Informe Oficial de Evento de Bitácora Técnica — estándar arkora-pdf-design (#10263F, 1 sola hoja Carta)

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, showToast } from '@/frontend/components/ui';
import {
  Download,
  Eye,
  Calendar,
  CheckCircle2,
  User,
  Wrench,
  Tag,
  Laptop,
  Hash,
  Settings,
  FileText,
  Eye as EyeIcon,
  ArrowLeftRight,
  MapPin,
} from 'lucide-react';
import type { BitacoraEventoWithRelations } from '@/types/bitacora.types';
import { useConfig } from '@/frontend/hooks/useConfig';
import {
  downloadElementAsPdf,
  downloadPdfBlob,
  generateElementPdfBlobUrl,
} from '@/frontend/utils/pdfGenerator';
import { formatPdfDate } from '@/frontend/utils/antiguedad';
import {
  CorporatePdfShell,
  PdfSectionBar,
  PdfFieldCell,
  PdfAutoFitBox,
  PdfSignatureGrid,
  type PdfSignatureItem,
} from '@/frontend/components/pdf';

export interface BitacoraPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  evento: BitacoraEventoWithRelations | null;
}

const iconDark = { size: 12, strokeWidth: 1.25, color: '#000000' };
const iconLight = { size: 11, strokeWidth: 1.35, color: '#FFFFFF' };

function formatTipoEvento(tipo: string): string {
  switch (tipo) {
    case 'recepcion_tecnico':
      return 'Recepción Técnica';
    case 'laboratorio':
      return 'Ingreso a Laboratorio';
    case 'prestamo':
      return 'Préstamo de Equipo';
    case 'trasvase_pieza':
      return 'Trasvase de Pieza';
    case 'cambio_repuesto':
      return 'Cambio de Repuesto';
    case 'observacion':
      return 'Observación Técnica';
    default:
      return tipo.replace(/_/g, ' ');
  }
}

export function BitacoraPrintModal({
  isOpen,
  onClose,
  evento,
}: BitacoraPrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, config, evento]);

  const firmasResueltas = useMemo<PdfSignatureItem[]>(() => {
    const base = config.firmasOrdenes || [];
    return base.map((firma) => {
      let resolvedName = firma.nombre?.trim() || '';
      if (!resolvedName) {
        const cargoLower = firma.cargo.toLowerCase();
        if (cargoLower.includes('solicitante') || cargoLower.includes('custodio')) {
          resolvedName = evento?.funcionario?.nombre || '';
        } else if (cargoLower.includes('técnic') || cargoLower.includes('tecnic') || cargoLower.includes('responsable')) {
          resolvedName = evento?.tecnico?.name || evento?.registrado_por?.name || '';
        }
      }
      return { ...firma, resolvedName };
    });
  }, [config.firmasOrdenes, evento?.funcionario?.nombre, evento?.tecnico?.name, evento?.registrado_por?.name]);

  if (!isOpen || !evento) return null;

  const pdfElementId = 'printable-bitacora-evento';
  const filename = `Bitacora-${evento.codigo}.pdf`;

  const equipo = evento.equipo;
  const destino = evento.equipo_destino;
  const marcaModelo = [equipo?.marca?.nombre, equipo?.modelo?.nombre].filter(Boolean).join(' · ');
  const destinoMarcaModelo = destino
    ? [destino.marca?.nombre, destino.modelo?.nombre].filter(Boolean).join(' · ')
    : '';
  const agenciaArea = [evento.funcionario?.agencia?.nombre, evento.funcionario?.departamento_area]
    .filter(Boolean)
    .join(' · ');

  const handleDownloadPdf = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        showToast.success('PDF de Bitácora descargado exitosamente');
        return;
      }
      await downloadElementAsPdf(pdfElementId, filename, {
        title: `Bitácora Técnica ${evento.codigo}`,
        format: 'letter',
        scale: 2.5,
      });
      showToast.success('PDF de Bitácora descargado exitosamente');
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
        title: `Bitacora-${evento.codigo}`,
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
        title: `Bitácora Técnica ${evento.codigo}`,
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
                title={`PDF Bitácora ${evento.codigo}`}
              />
            )}
          </div>
        ) : (
          <div className="overflow-auto max-h-[78vh] bg-slate-200/70 dark:bg-slate-900/70 p-3 rounded-[6px]">
            <CorporatePdfShell
              id={pdfElementId}
              documentTitle={`BITÁCORA TÉCNICA ${evento.codigo}`}
              institucion={config.institucion}
              areaSubtitle="Infraestructura y Soporte Técnico"
              showAntiguedadBox={false}
              legalNote="El presente registro de bitácora respalda la trazabilidad interna de movimientos, préstamos, trasvases de piezas e intervenciones técnicas realizadas sobre activos institucionales de Diaconía."
            >
              {/* Fila de 4 celdas */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
                <PdfFieldCell
                  label="FECHA DE EVENTO"
                  value={formatPdfDate(evento.fecha_evento)}
                  icon={<Calendar {...iconDark} />}
                />
                <PdfFieldCell
                  label="TIPO DE EVENTO"
                  value={formatTipoEvento(evento.tipo_evento)}
                  icon={<ArrowLeftRight {...iconDark} />}
                />
                <PdfFieldCell
                  label="ESTADO"
                  value={evento.estado.replace(/_/g, ' ').toUpperCase()}
                  icon={<CheckCircle2 {...iconDark} />}
                />
                <PdfFieldCell
                  label="TÉCNICO / REGISTRADOR"
                  value={evento.tecnico?.name || evento.registrado_por?.name}
                  icon={<Wrench {...iconDark} />}
                />
              </div>

              {/* RESPONSABLE Y FECHAS */}
              <div className="shrink-0">
                <PdfSectionBar title="TRAZABILIDAD Y FUNCIONARIO" icon={<User {...iconLight} />} />
                <div className="grid" style={{ gridTemplateColumns: '34% 33% 33%' }}>
                  <PdfFieldCell
                    label="FUNCIONARIO"
                    value={evento.funcionario?.nombre}
                    icon={<User {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="AGENCIA / ÁREA"
                    value={agenciaArea}
                    icon={<MapPin {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="RETORNO ESTIMADO / REAL"
                    value={`${formatPdfDate(evento.fecha_retorno_estimada)} / ${formatPdfDate(evento.fecha_retorno_real)}`}
                    icon={<Calendar {...iconDark} />}
                  />
                </div>
              </div>

              {/* EQUIPO ORIGEN + FOTO */}
              <div className="shrink-0">
                <PdfSectionBar title="EQUIPO INVOLUCRADO" icon={<Laptop {...iconLight} />} />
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
                      label="COMPONENTE / PIEZA"
                      value={evento.componente}
                      icon={<Settings {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="EQUIPO DESTINO"
                      value={destino ? `${destino.numero_etiqueta} (${destinoMarcaModelo})` : '—'}
                      icon={<ArrowLeftRight {...iconDark} />}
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

              {/* DESCRIPCIÓN */}
              <PdfAutoFitBox
                title={evento.titulo ? `DETALLE — ${evento.titulo.toUpperCase()}` : 'DESCRIPCIÓN DEL EVENTO'}
                icon={<FileText {...iconLight} />}
                height="200pt"
                contentKey={`${evento.titulo}|${evento.descripcion}`}
              >
                {evento.descripcion?.trim() || '—'}
              </PdfAutoFitBox>

              {/* OBSERVACIONES */}
              <PdfAutoFitBox
                title="OBSERVACIONES ADICIONALES"
                icon={<EyeIcon {...iconLight} />}
                className="flex-1 min-h-[120pt]"
                contentKey={evento.observaciones || ''}
              >
                {evento.observaciones?.trim() || '—'}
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
