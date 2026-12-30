// src/frontend/components/pdf/CorporatePdfShell.tsx
// Plantilla maestra Carta vertical (612 × 792 pt, márgenes 28 pt) — estándar arkora-pdf-design

'use client';

import React from 'react';
import { MapPin, Building2, Phone } from 'lucide-react';
import type { InstitucionConfig } from '@/types/config.types';
import type { AntiguedadResult } from '@/frontend/utils/antiguedad';
import { PDF_NAVY, PDF_TEXT_DATA } from './CorporatePdfPrimitives';

export interface CorporatePdfShellProps {
  /** ID del contenedor DOM usado por html2canvas-pro / jsPDF */
  id: string;
  /** Título mostrado en la barra azul principal (ej. "ORDEN DE SERVICIO ORD-1000") */
  documentTitle: string;
  /** Configuración institucional desde useConfig() */
  institucion: InstitucionConfig;
  /** Subtítulo opcional junto al logo (ej. "Infraestructura y Soporte Técnico") */
  areaSubtitle?: string;
  /** Si se pasa, renderiza el recuadro superior derecho de ANTIGÜEDAD (128 × 44 pt) */
  antiguedad?: AntiguedadResult | null;
  showAntiguedadBox?: boolean;
  /** Texto legal centrado encima de las firmas */
  legalNote?: string;
  /** Contenido principal (grillas, datos de equipo, cuadros auto-ajustables, firmas) */
  children: React.ReactNode;
}

export function CorporatePdfShell({
  id,
  documentTitle,
  institucion,
  areaSubtitle,
  antiguedad,
  showAntiguedadBox = true,
  legalNote,
  children,
}: CorporatePdfShellProps) {
  const logoSrc = institucion.logoInformes || institucion.logoSistema || null;
  const subLabel = areaSubtitle || institucion.subtitulo || institucion.departamento;
  const footerLeft = [institucion.nombre, institucion.ciudad].filter(Boolean).join(' · ');
  const footerWebsite = institucion.sitioWeb?.trim() || '';
  const footerPhone = institucion.telefono?.trim() || '';

  return (
    <div
      id={id}
      className="bg-white text-black mx-auto flex flex-col justify-between box-border select-text"
      style={{
        width: '612pt',
        height: '792pt',
        padding: '18pt 28pt 14pt 28pt',
        fontFamily: 'Helvetica, Arial, sans-serif',
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.12)',
      }}
    >
      {/* ─── CABECERA + CUERPO PRINCIPAL ─── */}
      <div className="flex flex-col flex-1 min-h-0" style={{ gap: '6pt' }}>
        {/* 1. Encabezado: Logo (118 pt) + Área/Institución + Recuadro ANTIGÜEDAD (128 × 44 pt) */}
        <div className="flex items-center justify-between gap-[10pt] shrink-0" style={{ minHeight: '44pt' }}>
          <div className="flex items-center gap-[10pt] min-w-0 flex-1">
            <div
              className="flex items-center justify-start shrink-0"
              style={{ width: '118pt', maxHeight: '44pt' }}
            >
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt={institucion.nombre}
                  style={{ maxWidth: '118pt', maxHeight: '42pt', objectFit: 'contain' }}
                />
              ) : (
                <div
                  className="flex items-center justify-center font-bold text-white"
                  style={{
                    width: '42pt',
                    height: '38pt',
                    backgroundColor: PDF_NAVY,
                    fontSize: '14pt',
                  }}
                >
                  {(institucion.nombre || 'D').slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              {subLabel && (
                <div className="font-bold text-black leading-tight" style={{ fontSize: '10.5pt' }}>
                  {subLabel}
                </div>
              )}
              <div className="leading-tight" style={{ fontSize: '8.5pt', color: PDF_TEXT_DATA }}>
                {institucion.nombre}
              </div>
            </div>
          </div>

          {showAntiguedadBox && (
            <div
              className="flex flex-col shrink-0 bg-white overflow-hidden"
              style={{
                width: '128pt',
                height: '44pt',
                border: '0.8pt solid #000000',
              }}
            >
              <div
                className="flex items-center gap-[4pt] px-[6pt] text-white font-bold uppercase shrink-0"
                style={{
                  height: '15pt',
                  backgroundColor: PDF_NAVY,
                  fontSize: '7.5pt',
                  lineHeight: '9pt',
                }}
              >
                <span className="inline-block w-[8pt] h-[8pt] border border-white/80 rounded-[1pt] shrink-0" />
                <span>ANTIGÜEDAD</span>
              </div>
              <div className="flex-1 flex items-baseline justify-center gap-[4pt] px-[4pt] py-[2pt]">
                {antiguedad ? (
                  <>
                    <span className="font-bold leading-none" style={{ fontSize: '16pt', color: PDF_NAVY }}>
                      {antiguedad.anios}
                    </span>
                    <span className="font-bold text-black uppercase" style={{ fontSize: '7.5pt' }}>
                      {antiguedad.anios === 1 ? 'AÑO' : 'AÑOS'}
                    </span>
                    <span style={{ fontSize: '6.8pt', color: PDF_TEXT_DATA }}>
                      {antiguedad.detalleTexto}
                    </span>
                  </>
                ) : (
                  <span className="font-normal self-center" style={{ fontSize: '8.5pt', color: PDF_TEXT_DATA }}>
                    —
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Barra de título principal (22 pt, #10263F, 12.5 pt negrita blanco centrado) */}
        <div
          className="flex items-center justify-center font-bold text-white uppercase shrink-0"
          style={{
            height: '22pt',
            backgroundColor: PDF_NAVY,
            border: '1.1pt solid #000000',
            fontSize: '12.5pt',
            lineHeight: '14pt',
            letterSpacing: '0.3pt',
          }}
        >
          {documentTitle}
        </div>

        {/* Cuerpo variable */}
        {children}

        {/* Nota legal centrada opcional */}
        {legalNote && (
          <p
            className="text-center mx-auto shrink-0 px-[10pt]"
            style={{
              fontSize: '7.5pt',
              lineHeight: '10pt',
              color: PDF_TEXT_DATA,
              maxWidth: '480pt',
            }}
          >
            {legalNote}
          </p>
        )}
      </div>

      {/* ─── PIE DE PÁGINA DINÁMICO (sin versión ni número de página) ─── */}
      <div
        className="flex items-center justify-between pt-[6pt] mt-[6pt] shrink-0"
        style={{
          fontSize: '7.5pt',
          lineHeight: '9.5pt',
          color: PDF_TEXT_DATA,
        }}
      >
        <div className="flex items-center gap-[3pt]">
          <MapPin size={10} strokeWidth={1.25} color="#000000" />
          <span>{footerLeft}</span>
        </div>

        <div className="flex items-center gap-[3pt]">
          {footerWebsite && (
            <>
              <Building2 size={10} strokeWidth={1.25} color="#000000" />
              <span>{footerWebsite}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-[3pt]">
          {footerPhone && (
            <>
              <Phone size={10} strokeWidth={1.25} color="#000000" />
              <span>{footerPhone}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
