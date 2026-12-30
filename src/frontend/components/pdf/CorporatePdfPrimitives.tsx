// src/frontend/components/pdf/CorporatePdfPrimitives.tsx
// Primitivas reutilizables del estándar arkora-pdf-design (#10263F, bordes 0.8/1.1 pt, Helvetica/Arial)

'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';
import { User, Wrench, CheckCircle2, Building2 } from 'lucide-react';
import type { FirmaConfig } from '@/types/config.types';

export const PDF_NAVY = '#10263F';
export const PDF_TEXT_DATA = '#3A3A3A';
export const PDF_BORDER = '#000000';

export interface PdfSectionBarProps {
  title: string;
  icon?: React.ReactNode;
  className?: string;
}

/** Barra de sección corporativa: 17 pt de alto, #10263F, borde negro 1.1 pt, texto 9 pt negrita blanco */
export function PdfSectionBar({ title, icon, className = '' }: PdfSectionBarProps) {
  return (
    <div
      className={`flex items-center gap-[5pt] px-[7pt] uppercase font-bold text-white ${className}`}
      style={{
        height: '17pt',
        backgroundColor: PDF_NAVY,
        border: '1.1pt solid #000000',
        fontSize: '9pt',
        lineHeight: '11pt',
        letterSpacing: '0.2pt',
      }}
    >
      {icon && (
        <span className="inline-flex items-center justify-center shrink-0 text-white" style={{ width: '11pt', height: '11pt' }}>
          {icon}
        </span>
      )}
      <span className="truncate">{title}</span>
    </div>
  );
}

export interface PdfFieldCellProps {
  label: string;
  value?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/** Celda de datos estándar: 26 pt de alto, borde 0.8 pt, icono lineal, etiqueta 7.2 pt negrita, dato 9.5 pt #3A3A3A */
export function PdfFieldCell({ label, value, icon, className = '', style }: PdfFieldCellProps) {
  return (
    <div
      className={`flex items-center gap-[5pt] px-[5pt] py-[2pt] bg-white min-w-0 ${className}`}
      style={{
        minHeight: '26pt',
        border: '0.8pt solid #000000',
        ...style,
      }}
    >
      {icon && (
        <span
          className="inline-flex items-center justify-center shrink-0 text-black"
          style={{ width: '13pt', height: '13pt' }}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1 flex flex-col justify-center">
        <span
          className="font-bold uppercase text-black block"
          style={{
            fontSize: '7.2pt',
            lineHeight: '8.5pt',
          }}
        >
          {label}
        </span>
        <span
          className="font-normal block break-words"
          style={{
            fontSize: '9.5pt',
            lineHeight: '11pt',
            color: PDF_TEXT_DATA,
          }}
        >
          {value !== null && value !== undefined && String(value).trim() !== '' ? value : '—'}
        </span>
      </div>
    </div>
  );
}

export interface PdfAutoFitBoxProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  /** Alto fijo en CSS (ej. '190pt' o '100%') */
  height?: string;
  /** Si el contenido no cabe, reduce la fuente progresivamente para no desbordar la hoja Carta */
  contentKey?: string | number;
  className?: string;
}

const FONT_STEPS = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5];

/** Bloque de contenido largo con barra #10263F y auto-ajuste de tamaño de fuente (10 pt / interlineado 13 pt base) */
export function PdfAutoFitBox({
  title,
  icon,
  children,
  height,
  contentKey,
  className = '',
}: PdfAutoFitBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fontSizePt, setFontSizePt] = useState<number>(10);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    let chosen = FONT_STEPS[0];
    for (const pt of FONT_STEPS) {
      content.style.fontSize = `${pt}pt`;
      content.style.lineHeight = `${pt + 3}pt`;
      if (content.scrollHeight <= container.clientHeight - 2) {
        chosen = pt;
        break;
      }
      chosen = pt;
    }
    setFontSizePt(chosen);
  }, [contentKey, height, children]);

  return (
    <div
      className={`flex flex-col min-w-0 bg-white ${className}`}
      style={{
        height,
        border: '0.8pt solid #000000',
      }}
    >
      <div
        className="flex items-center gap-[5pt] px-[7pt] uppercase font-bold text-white shrink-0"
        style={{
          height: '17pt',
          backgroundColor: PDF_NAVY,
          borderBottom: '1.1pt solid #000000',
          fontSize: '9pt',
          lineHeight: '11pt',
        }}
      >
        {icon && (
          <span className="inline-flex items-center justify-center shrink-0 text-white" style={{ width: '11pt', height: '11pt' }}>
            {icon}
          </span>
        )}
        <span className="truncate">{title}</span>
      </div>
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden px-[8pt] py-[6pt]"
        style={{ color: PDF_TEXT_DATA }}
      >
        <div
          ref={contentRef}
          className="break-words whitespace-pre-wrap"
          style={{
            fontSize: `${fontSizePt}pt`,
            lineHeight: `${fontSizePt + 3}pt`,
            color: PDF_TEXT_DATA,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export interface PdfSignatureItem extends FirmaConfig {
  resolvedName?: string;
}

export interface PdfSignatureGridProps {
  firmas: PdfSignatureItem[];
}

function getSignatureIcon(cargo: string, idx: number) {
  const lower = cargo.toLowerCase();
  const iconProps = { size: 12, strokeWidth: 1.25, color: '#000000' };
  if (lower.includes('técnic') || lower.includes('tecnic') || lower.includes('evaluador')) {
    return <Wrench {...iconProps} />;
  }
  if (lower.includes('agencia') || lower.includes('operaciones') || lower.includes('visto')) {
    return <CheckCircle2 {...iconProps} />;
  }
  if (lower.includes('jefatura') || lower.includes('gerencia') || lower.includes('dirección') || lower.includes('direccion')) {
    return <Building2 {...iconProps} />;
  }
  if (idx === 0 || lower.includes('solicitante') || lower.includes('custodio') || lower.includes('recibe')) {
    return <User {...iconProps} />;
  }
  return <Building2 {...iconProps} />;
}

/** Grilla dinámica de firmas de 82 pt de alto — respeta exactamente las firmas configuradas por el usuario */
export function PdfSignatureGrid({ firmas }: PdfSignatureGridProps) {
  if (!firmas || firmas.length === 0) return null;

  const cols = firmas.length;

  return (
    <div
      className="grid w-full"
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap: '8pt',
      }}
    >
      {firmas.map((firma, idx) => {
        const displayName = (firma.resolvedName || firma.nombre || '').trim();
        return (
          <div
            key={firma.id || `${firma.cargo}-${idx}`}
            className="flex flex-col justify-between bg-white px-[6pt] py-[5pt]"
            style={{
              height: '82pt',
              border: '0.8pt solid #000000',
            }}
          >
            <div className="flex items-start justify-between">
              <span className="inline-flex items-center justify-center">{getSignatureIcon(firma.cargo, idx)}</span>
            </div>

            <div className="text-center pt-[4pt]">
              <div
                className="w-full mb-[3pt]"
                style={{
                  borderTop: '0.8pt solid #000000',
                }}
              />
              {displayName && (
                <div
                  className="font-normal truncate"
                  style={{ fontSize: '8pt', lineHeight: '9.5pt', color: PDF_TEXT_DATA }}
                >
                  {displayName}
                </div>
              )}
              <div
                className="font-normal truncate"
                style={{ fontSize: '7pt', lineHeight: '8.5pt', color: PDF_TEXT_DATA }}
              >
                {firma.cargo}
              </div>
              <div
                className="font-bold uppercase text-black truncate"
                style={{ fontSize: '7pt', lineHeight: '8.5pt' }}
              >
                {firma.aclaracion}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
