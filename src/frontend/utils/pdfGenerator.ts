// src/frontend/utils/pdfGenerator.ts
// Utilidad profesional para generación y descarga real de documentos PDF en formato Carta (Letter)
// Soporta documentos de hoja única (fichas) y documentos multipágina con saltos controlados ([data-pdf-sheet="true"])
// Usa html2canvas-pro + jsPDF con soporte completo para colores modernos (oklch, oklab, Tailwind v4)

'use client';

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export interface PdfExportOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  marginMm?: number;
  scale?: number;
  title?: string;
  multiPage?: boolean;
  showPageNumbers?: boolean;
}

/**
 * Obtiene el elemento HTML seguro a partir de una referencia o ID de string
 */
function resolveElement(target: HTMLElement | string): HTMLElement {
  if (typeof target === 'string') {
    const el = document.getElementById(target);
    if (!el) {
      throw new Error(`Elemento con ID "${target}" no encontrado en el DOM.`);
    }
    return el;
  }
  return target;
}

/**
 * Descarga directamente un Blob URL generado previamente sin necesidad de re-procesar el DOM
 */
export function downloadPdfBlob(blobUrl: string, filename: string): void {
  const finalName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function renderCanvas(el: HTMLElement, scale: number): Promise<HTMLCanvasElement> {
  return html2canvas(el, {
    scale,
    useCORS: true,
    allowTaint: true,
    logging: false,
    backgroundColor: '#ffffff',
    scrollX: 0,
    scrollY: 0,
    windowWidth: Math.max(el.scrollWidth || 0, 1024),
    windowHeight: Math.max(el.scrollHeight || 0, 1200),
  });
}

function appendCanvasSlicedToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  marginMm: number,
  isFirstPageRef: { isFirst: boolean }
) {
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const availableWidth = pdfWidth - marginMm * 2;
  const availableHeight = pdfHeight - marginMm * 2;

  const pxPerMm = canvas.width / availableWidth;
  const sliceHeightPx = Math.floor(availableHeight * pxPerMm);

  let yPx = 0;
  while (yPx < canvas.height) {
    const currentSlicePx = Math.min(sliceHeightPx, canvas.height - yPx);
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = currentSlicePx;

    const ctx = sliceCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        yPx,
        canvas.width,
        currentSlicePx,
        0,
        0,
        canvas.width,
        currentSlicePx
      );
    }

    if (!isFirstPageRef.isFirst) {
      pdf.addPage();
    }
    isFirstPageRef.isFirst = false;

    const sliceMmHeight = currentSlicePx / pxPerMm;
    const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', marginMm, marginMm, availableWidth, sliceMmHeight);

    yPx += currentSlicePx;
  }
}

async function buildPdfDocument(
  element: HTMLElement,
  opts: PdfExportOptions
): Promise<jsPDF> {
  const scale = opts.scale ?? 2.2;
  const margin = opts.marginMm ?? (opts.multiPage ? 6 : 0);
  const pdf = new jsPDF({
    orientation: opts.orientation || 'portrait',
    unit: 'mm',
    format: opts.format || 'letter',
  });

  if (opts.multiPage) {
    const sheets = Array.from(element.querySelectorAll<HTMLElement>('[data-pdf-sheet="true"]'));
    const targets = sheets.length > 0 ? sheets : [element];
    const isFirstPageRef = { isFirst: true };

    for (const targetEl of targets) {
      const canvas = await renderCanvas(targetEl, scale);
      appendCanvasSlicedToPdf(pdf, canvas, margin, isFirstPageRef);
    }

    if (opts.showPageNumbers) {
      const totalPages = pdf.getNumberOfPages();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.setFontSize(8);
      pdf.setTextColor(120, 130, 145);
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.text(`Página ${i} de ${totalPages}`, pageWidth - margin - 20, pageHeight - 3.5);
      }
    }

    return pdf;
  }

  // Modo hoja única clásica
  const canvas = await renderCanvas(element, opts.scale ?? 2.5);
  const imgData = canvas.toDataURL('image/png');

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const availableWidth = pdfWidth - margin * 2;
  const availableHeight = pdfHeight - margin * 2;

  let finalWidth = availableWidth;
  let finalHeight = (canvas.height * availableWidth) / canvas.width;

  if (finalHeight > availableHeight) {
    const ratio = availableHeight / finalHeight;
    finalHeight = availableHeight;
    finalWidth = finalWidth * ratio;
  }

  const xOffset = margin + (availableWidth - finalWidth) / 2;
  const yOffset = margin;

  pdf.addImage(imgData, 'PNG', xOffset, yOffset, finalWidth, finalHeight);
  return pdf;
}

/**
 * Genera y descarga un archivo PDF directamente desde un elemento DOM HTML en tamaño Carta (Letter)
 */
export async function downloadElementAsPdf(
  elementOrId: HTMLElement | string,
  filenameOrOptions?: string | PdfExportOptions,
  extraOptions?: Partial<PdfExportOptions>
): Promise<void> {
  const element = resolveElement(elementOrId);

  let opts: PdfExportOptions = {};
  if (typeof filenameOrOptions === 'string') {
    opts = { filename: filenameOrOptions, ...extraOptions };
  } else if (filenameOrOptions) {
    opts = { ...filenameOrOptions, ...extraOptions };
  }

  const pdf = await buildPdfDocument(element, opts);
  const defaultName = opts.title ? `${opts.title}.pdf` : 'documento-arkora.pdf';
  const nameToUse = opts.filename || defaultName;
  const finalName = nameToUse.endsWith('.pdf') ? nameToUse : `${nameToUse}.pdf`;

  pdf.save(finalName);
}

/**
 * Genera el archivo PDF real y retorna una URL Blob para previsualización directa en visor
 */
export async function generateElementPdfBlobUrl(
  elementOrId: HTMLElement | string,
  options?: Partial<PdfExportOptions>
): Promise<string> {
  const element = resolveElement(elementOrId);
  const pdf = await buildPdfDocument(element, options ?? {});
  const blob = pdf.output('blob');
  return URL.createObjectURL(blob);
}

/**
 * Genera el PDF y lo abre en una nueva pestaña del navegador para visualización previa
 */
export async function openElementPdfPreview(
  elementOrId: HTMLElement | string,
  options?: Partial<PdfExportOptions>
): Promise<void> {
  const blobUrl = await generateElementPdfBlobUrl(elementOrId, options);
  window.open(blobUrl, '_blank');
}
