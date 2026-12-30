// src/frontend/components/modules/ordenes/OrdenPrintModal.tsx
// Ficha Oficial Única de Orden (Servicio Técnico, Asignación/Custodia y Bitácora Técnica)
// Cumple estándar arkora-pdf-design (#10263F, 1 sola hoja Carta vertical)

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
  Briefcase,
  Phone,
  Building2,
  MapPin,
  Mail,
  Tag,
  Laptop,
  Hash,
  Settings,
  AlertTriangle,
  Eye as EyeIcon,
} from 'lucide-react';
import type { OrdenWithRelations, UnifiedOperacionItem } from '@/types/orden.types';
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

export interface OrdenPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  orden?: OrdenWithRelations | null;
  item?: UnifiedOperacionItem | null;
}

const iconDark = { size: 12, strokeWidth: 1.25, color: '#000000' };
const iconLight = { size: 11, strokeWidth: 1.35, color: '#FFFFFF' };

function formatServicioLabel(tipo: string): string {
  switch (tipo) {
    case 'instalacion':
      return 'Software (S.O., programas, config.)';
    case 'reparacion':
      return 'Hardware (componentes, reparación)';
    case 'mantenimiento_preventivo':
      return 'Mantenimiento Preventivo';
    case 'mantenimiento_correctivo':
      return 'Mantenimiento Correctivo';
    case 'diagnostico':
      return 'Diagnóstico General';
    default:
      return tipo.replace(/_/g, ' ');
  }
}

function parseObservacionesList(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw
      .split(/\r?\n|·/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function parseSpecsObject(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    if (typeof raw === 'string') {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    }
    if (typeof raw === 'object') {
      return raw as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

interface NormalizedOrdenPdfData {
  tituloBarra: string;
  codigo: string;
  fecha: string | Date | null;
  estado: string;
  recepcionadoPor: string;
  tecnicoAsignado: string;
  solicitante: string;
  cargo: string;
  telefono: string;
  sucursal: string;
  agenciaArea: string;
  correo: string;
  equipoCodigo: string;
  equipoTipo: string;
  equipoMarcaModelo: string;
  equipoSerie: string;
  equipoImagen: string | null;
  equipoFechaIngreso: string | Date | null;
  categoriaLabel: string;
  descripcionFalla: string;
  observaciones: string[];
  solucionAplicada: string;
}

function normalizeOrdenData(
  orden?: OrdenWithRelations | null,
  item?: UnifiedOperacionItem | null,
): NormalizedOrdenPdfData | null {
  // Caso 1: Orden de Servicio directa (o fila servicio en tabla unificada)
  const ord = orden || item?.ordenOriginal || null;
  if (ord) {
    const specs = parseSpecsObject(ord.especificaciones);
    const observaciones = parseObservacionesList(specs?.observaciones);
    const solucionDirecta =
      specs && typeof specs.solucion_aplicada === 'string' ? specs.solucion_aplicada.trim() : '';
    const solucion = solucionDirecta || ord.informe?.solucion_aplicada?.trim() || '';
    return {
      tituloBarra: `ORDEN DE SERVICIO ${ord.numero_orden}`,
      codigo: ord.numero_orden,
      fecha: ord.fecha,
      estado: ord.estado.replace(/_/g, ' ').toUpperCase(),
      recepcionadoPor: ord.recepcionista?.name || '—',
      tecnicoAsignado: ord.tecnico?.name || 'Sin asignar',
      solicitante: ord.funcionario?.nombre || '—',
      cargo: ord.funcionario?.cargo?.nombre || '—',
      telefono: ord.funcionario?.telefono || '—',
      sucursal: ord.funcionario?.agencia?.sucursal?.nombre || '—',
      agenciaArea: [ord.funcionario?.agencia?.nombre, ord.funcionario?.departamento_area]
        .filter(Boolean)
        .join(' · ') || '—',
      correo: ord.funcionario?.correo || '—',
      equipoCodigo: ord.equipo?.numero_etiqueta || '—',
      equipoTipo: ord.equipo?.tipo_equipo?.nombre || '—',
      equipoMarcaModelo: [ord.equipo?.marca?.nombre, ord.equipo?.modelo?.nombre]
        .filter(Boolean)
        .join(' · ') || '—',
      equipoSerie: ord.equipo?.numero_serie || '—',
      equipoImagen: ord.equipo?.imagen || null,
      equipoFechaIngreso: ord.equipo?.fecha_ingreso || null,
      categoriaLabel: formatServicioLabel(ord.tipo_servicio),
      descripcionFalla: ord.diagnostico_inicial?.trim() || '—',
      observaciones,
      solucionAplicada: solucion || '—',
    };
  }

  // Caso 2: Asignación / Custodia (mismo formato exacto de Orden)
  if (item?.categoria === 'asignacion' && item.equipoOriginal) {
    const eq = item.equipoOriginal;
    const func = eq.funcionario;
    const specs = parseSpecsObject(eq.especificaciones);
    const specsLines = specs
      ? Object.entries(specs)
          .filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object' && String(v).trim() !== '')
          .map(([k, v]) => `${k.replace(/_/g, ' ').toUpperCase()}: ${String(v)}`)
      : [];
    const obsList = parseObservacionesList(eq.observaciones);
    return {
      tituloBarra: `ORDEN DE ASIGNACIÓN ${item.codigo}`,
      codigo: item.codigo,
      fecha: item.fecha || eq.updatedAt || eq.createdAt,
      estado: (eq.estado_operativo || 'asignado').replace(/_/g, ' ').toUpperCase(),
      recepcionadoPor: 'Soporte TI / Activos Fijos',
      tecnicoAsignado: 'Unidad de Soporte TI',
      solicitante: func?.nombre || 'Sin asignar',
      cargo: func?.cargo?.nombre || '—',
      telefono: func?.telefono || '—',
      sucursal: func?.agencia?.sucursal?.nombre || '—',
      agenciaArea: [func?.agencia?.nombre, func?.departamento_area].filter(Boolean).join(' · ') || '—',
      correo: func?.correo || '—',
      equipoCodigo: eq.numero_etiqueta || '—',
      equipoTipo: eq.tipo_equipo?.nombre || '—',
      equipoMarcaModelo: [eq.marca?.nombre, eq.modelo?.nombre].filter(Boolean).join(' · ') || '—',
      equipoSerie: eq.numero_serie || '—',
      equipoImagen: eq.imagen || null,
      equipoFechaIngreso: eq.fecha_ingreso || eq.createdAt || null,
      categoriaLabel: item.subtipoLabel || 'Asignación / Custodia de Activo',
      descripcionFalla:
        specsLines.length > 0
          ? specsLines.join('\n')
          : item.detalle || 'Entrega / custodia institucional de activo TI.',
      observaciones: obsList,
      solucionAplicada: '—',
    };
  }

  // Caso 3: Bitácora Técnica (mismo formato exacto de Orden)
  if (item?.categoria === 'bitacora' && item.bitacoraOriginal) {
    const bit = item.bitacoraOriginal;
    const eq = bit.equipo;
    const func = bit.funcionario;
    const obsList = parseObservacionesList(bit.observaciones);
    const detallePartes = [bit.titulo, bit.descripcion].filter((s) => s && s.trim() !== '');
    const destinoInfo = bit.equipo_destino
      ? `Equipo destino: ${bit.equipo_destino.numero_etiqueta} (${bit.equipo_destino.marca?.nombre ?? ''} ${bit.equipo_destino.modelo?.nombre ?? ''})`
      : '';
    const componenteInfo = bit.componente ? `Componente: ${bit.componente}` : '';
    const extraInfo = [componenteInfo, destinoInfo].filter(Boolean).join(' · ');

    return {
      tituloBarra: `ORDEN DE BITÁCORA ${bit.codigo}`,
      codigo: bit.codigo,
      fecha: bit.fecha_evento,
      estado: bit.estado.replace(/_/g, ' ').toUpperCase(),
      recepcionadoPor: bit.registrado_por?.name || '—',
      tecnicoAsignado: bit.tecnico?.name || bit.registrado_por?.name || 'Sin asignar',
      solicitante: func?.nombre || '—',
      cargo: func?.cargo?.nombre || '—',
      telefono: func?.telefono || '—',
      sucursal: '—',
      agenciaArea: [func?.agencia?.nombre, func?.departamento_area].filter(Boolean).join(' · ') || '—',
      correo: func?.correo || '—',
      equipoCodigo: eq?.numero_etiqueta || '—',
      equipoTipo: eq?.tipo_equipo?.nombre || '—',
      equipoMarcaModelo: [eq?.marca?.nombre, eq?.modelo?.nombre].filter(Boolean).join(' · ') || '—',
      equipoSerie: eq?.numero_serie || '—',
      equipoImagen: eq?.imagen || null,
      equipoFechaIngreso: null,
      categoriaLabel: item.subtipoLabel || bit.tipo_evento.replace(/_/g, ' '),
      descripcionFalla: [detallePartes.join('\n'), extraInfo].filter(Boolean).join('\n\n') || '—',
      observaciones: obsList,
      solucionAplicada: '—',
    };
  }

  return null;
}

export function OrdenPrintModal({
  isOpen,
  onClose,
  orden,
  item,
}: OrdenPrintModalProps) {
  const { config } = useConfig();
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'pdf'>('document');

  useEffect(() => {
    setPdfBlobUrl(null);
    if (!isOpen) {
      setViewMode('document');
    }
  }, [isOpen, config, orden, item]);

  const docData = useMemo(() => normalizeOrdenData(orden, item), [orden, item]);

  const antiguedad = useMemo(
    () => calcularAntiguedad(docData?.equipoFechaIngreso, docData?.fecha),
    [docData?.equipoFechaIngreso, docData?.fecha],
  );

  const firmasResueltas = useMemo<PdfSignatureItem[]>(() => {
    const base = config.firmasOrdenes || [];
    return base.map((firma) => {
      let resolvedName = firma.nombre?.trim() || '';
      if (!resolvedName && docData) {
        const cargoLower = firma.cargo.toLowerCase();
        if (cargoLower.includes('solicitante') || cargoLower.includes('custodio')) {
          resolvedName = docData.solicitante !== '—' ? docData.solicitante : '';
        } else if (
          cargoLower.includes('técnic') ||
          cargoLower.includes('tecnic') ||
          cargoLower.includes('responsable')
        ) {
          resolvedName =
            docData.tecnicoAsignado !== 'Sin asignar' ? docData.tecnicoAsignado : '';
        }
      }
      return { ...firma, resolvedName };
    });
  }, [config.firmasOrdenes, docData]);

  if (!isOpen || !docData) return null;

  const pdfElementId = 'printable-orden-servicio';
  const filename = `Orden-${docData.codigo}.pdf`;

  const handleDownloadPdf = async () => {
    try {
      setIsPdfLoading(true);
      if (pdfBlobUrl) {
        downloadPdfBlob(pdfBlobUrl, filename);
        showToast.success('PDF descargado exitosamente');
        return;
      }
      await downloadElementAsPdf(pdfElementId, filename, {
        title: docData.tituloBarra,
        format: 'letter',
        scale: 2.5,
      });
      showToast.success('PDF descargado exitosamente');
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
        title: filename,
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
        title: docData.tituloBarra,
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
        {/* Barra superior fija de controles */}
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
                title={docData.tituloBarra}
              />
            )}
          </div>
        ) : (
          <div className="overflow-auto max-h-[78vh] bg-slate-200/70 dark:bg-slate-900/70 p-3 rounded-[6px]">
            <CorporatePdfShell
              id={pdfElementId}
              documentTitle={docData.tituloBarra}
              institucion={config.institucion}
              areaSubtitle="Infraestructura y Soporte Técnico"
              antiguedad={antiguedad}
              legalNote="La presente orden autoriza la intervención técnica del equipo para su diagnóstico, mantenimiento o reparación conforme a las políticas institucionales de soporte y custodia de activos de Diaconía."
            >
              {/* 3. Fila de 4 celdas */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
                <PdfFieldCell
                  label="FECHA DE ORDEN"
                  value={formatPdfDate(docData.fecha)}
                  icon={<Calendar {...iconDark} />}
                />
                <PdfFieldCell
                  label="ESTADO"
                  value={docData.estado}
                  icon={<CheckCircle2 {...iconDark} />}
                />
                <PdfFieldCell
                  label="RECEPCIONADO POR"
                  value={docData.recepcionadoPor}
                  icon={<User {...iconDark} />}
                />
                <PdfFieldCell
                  label="TÉCNICO ASIGNADO"
                  value={docData.tecnicoAsignado}
                  icon={<Wrench {...iconDark} />}
                />
              </div>

              {/* 4. DATOS DEL SOLICITANTE: 2 filas × 3 columnas (29%, 37%, 34%) */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS DEL SOLICITANTE" icon={<User {...iconLight} />} />
                <div className="grid" style={{ gridTemplateColumns: '29% 37% 34%' }}>
                  <PdfFieldCell
                    label="SOLICITANTE"
                    value={docData.solicitante}
                    icon={<User {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="CARGO / FUNCIÓN"
                    value={docData.cargo}
                    icon={<Briefcase {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="TELÉFONO / CELULAR"
                    value={docData.telefono}
                    icon={<Phone {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="SUCURSAL"
                    value={docData.sucursal}
                    icon={<Building2 {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="AGENCIA / ÁREA"
                    value={docData.agenciaArea}
                    icon={<MapPin {...iconDark} />}
                  />
                  <PdfFieldCell
                    label="CORREO CORPORATIVO"
                    value={docData.correo}
                    icon={<Mail {...iconDark} />}
                  />
                </div>
              </div>

              {/* 5. DATOS DEL EQUIPO: 3 filas × 2 celdas + foto derecha (104 pt) */}
              <div className="shrink-0">
                <PdfSectionBar title="DATOS DEL EQUIPO" icon={<Laptop {...iconLight} />} />
                <div className="flex w-full">
                  <div className="grid flex-1 min-w-0" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <PdfFieldCell
                      label="CÓDIGO DE ACTIVO"
                      value={docData.equipoCodigo}
                      icon={<Tag {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="TIPO DE EQUIPO"
                      value={docData.equipoTipo}
                      icon={<Laptop {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="MARCA Y MODELO"
                      value={docData.equipoMarcaModelo}
                      icon={<Settings {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="N.º DE SERIE"
                      value={docData.equipoSerie}
                      icon={<Hash {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="TÉCNICO RESPONSABLE"
                      value={docData.tecnicoAsignado}
                      icon={<Wrench {...iconDark} />}
                    />
                    <PdfFieldCell
                      label="CATEGORÍA"
                      value={docData.categoriaLabel}
                      icon={<Settings {...iconDark} />}
                    />
                  </div>

                  <div
                    className="shrink-0 bg-white flex items-center justify-center overflow-hidden p-[4pt]"
                    style={{ width: '104pt', border: '0.8pt solid #000000' }}
                  >
                    {docData.equipoImagen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={docData.equipoImagen}
                        alt={docData.equipoCodigo}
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

              {/* 6. Dos cuadros iguales de 190 pt: DESCRIPCIÓN DE LA FALLA y OBSERVACIONES */}
              <div className="grid shrink-0" style={{ gridTemplateColumns: '1fr 1fr', gap: '8pt' }}>
                <PdfAutoFitBox
                  title="DESCRIPCIÓN DE LA FALLA"
                  icon={<AlertTriangle {...iconLight} />}
                  height="190pt"
                  contentKey={docData.descripcionFalla}
                >
                  {docData.descripcionFalla}
                </PdfAutoFitBox>

                <PdfAutoFitBox
                  title="OBSERVACIONES DE RECEPCIÓN"
                  icon={<EyeIcon {...iconLight} />}
                  height="190pt"
                  contentKey={docData.observaciones.join('|')}
                >
                  {docData.observaciones.length > 0 ? (
                    <ul className="list-disc pl-[12pt] space-y-[2pt]">
                      {docData.observaciones.map((obs, idx) => (
                        <li key={idx}>{obs}</li>
                      ))}
                    </ul>
                  ) : (
                    '—'
                  )}
                </PdfAutoFitBox>
              </div>

              {/* 7. SOLUCIÓN APLICADA (CIERRE DIRECTO) */}
              <PdfAutoFitBox
                title="SOLUCIÓN APLICADA (CIERRE DIRECTO)"
                icon={<Wrench {...iconLight} />}
                className="flex-1 min-h-[96pt]"
                contentKey={docData.solucionAplicada}
              >
                {docData.solucionAplicada}
              </PdfAutoFitBox>

              {/* 9. Firmas dinámicas según Configuración */}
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
