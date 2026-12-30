// src/frontend/utils/antiguedad.ts
// Cálculo exacto de antigüedad calendario entre fecha de incorporación del activo y fecha del documento

export interface AntiguedadResult {
  anios: number;
  meses: number;
  dias: number;
  detalleTexto: string;
}

export function calcularAntiguedad(
  fechaIngreso?: string | Date | null,
  fechaReferencia?: string | Date | null,
): AntiguedadResult | null {
  if (!fechaIngreso) return null;

  const start = new Date(fechaIngreso);
  const end = fechaReferencia ? new Date(fechaReferencia) : new Date();

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  // Normalizar a medianoche local para evitar desfases de zona horaria
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  if (s > e) {
    return {
      anios: 0,
      meses: 0,
      dias: 0,
      detalleTexto: '0 meses y 0 días',
    };
  }

  let anios = e.getFullYear() - s.getFullYear();
  let meses = e.getMonth() - s.getMonth();
  let dias = e.getDate() - s.getDate();

  if (dias < 0) {
    meses -= 1;
    const prevMonthLastDay = new Date(e.getFullYear(), e.getMonth(), 0).getDate();
    dias += prevMonthLastDay;
  }

  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }

  const mesLabel = meses === 1 ? 'mes' : 'meses';
  const diaLabel = dias === 1 ? 'día' : 'días';

  return {
    anios,
    meses,
    dias,
    detalleTexto: `${meses} ${mesLabel} y ${dias} ${diaLabel}`,
  };
}

export function formatPdfDate(dateVal?: string | Date | null): string {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
