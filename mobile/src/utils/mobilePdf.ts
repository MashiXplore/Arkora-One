// mobile/src/utils/mobilePdf.ts
// Generación y exportación nativa de PDF institucional — estándar arkora-pdf-design (#10263F, Carta vertical)

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { InformeEntity, OrdenEntity, SystemConfig } from '../types/mobile.types';
import { mobileToast } from '../components/ui/MobilePrimitives';

function escapeHtml(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateShort(dateIso?: string | null): string {
  if (!dateIso) return '—';
  try {
    const d = new Date(dateIso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return dateIso;
  }
}

function calcularAntiguedadHtml(fechaIngreso?: string | null, fechaRef?: string | null): string {
  if (!fechaIngreso) {
    return `<span style="font-size:10px;color:#3A3A3A;">—</span>`;
  }
  const s = new Date(fechaIngreso);
  const e = fechaRef ? new Date(fechaRef) : new Date();
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return `<span style="font-size:10px;color:#3A3A3A;">—</span>`;
  }
  let anios = e.getFullYear() - s.getFullYear();
  let meses = e.getMonth() - s.getMonth();
  let dias = e.getDate() - s.getDate();
  if (dias < 0) {
    meses -= 1;
    dias += new Date(e.getFullYear(), e.getMonth(), 0).getDate();
  }
  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }
  const mesLbl = meses === 1 ? 'mes' : 'meses';
  const diaLbl = dias === 1 ? 'día' : 'días';
  return `<span style="font-size:19px;font-weight:800;color:#10263F;line-height:1;">${anios}</span> <span style="font-size:9px;font-weight:700;color:#000;">${anios === 1 ? 'AÑO' : 'AÑOS'}</span> <span style="font-size:8px;color:#3A3A3A;">${meses} ${mesLbl} y ${dias} ${diaLbl}</span>`;
}

const SHARED_CSS = `
  @page { size: letter portrait; margin: 18pt 28pt 14pt 28pt; }
  * { box-sizing: border-box; }
  body { font-family: Helvetica, Arial, sans-serif; color: #000000; background: #FFFFFF; margin: 0; font-size: 9.5pt; }
  .header { display: flex; justify-content: space-between; align-items: center; gap: 10pt; margin-bottom: 6pt; }
  .logo-wrap { display: flex; align-items: center; gap: 10pt; }
  .logo-img { max-width: 118pt; max-height: 42pt; object-fit: contain; }
  .logo-fallback { width: 40pt; height: 36pt; background: #10263F; color: #fff; font-weight: 800; font-size: 16pt; display: flex; align-items: center; justify-content: center; }
  .ant-box { width: 128pt; height: 44pt; border: 0.8pt solid #000; display: flex; flex-direction: column; overflow: hidden; }
  .ant-head { background: #10263F; color: #fff; font-size: 7.5pt; font-weight: 700; text-transform: uppercase; padding: 2.5pt 6pt; }
  .ant-body { flex: 1; display: flex; align-items: baseline; justify-content: center; gap: 3pt; padding: 3pt; }
  .title-bar { height: 22pt; background: #10263F; color: #fff; font-size: 12.5pt; font-weight: 700; text-transform: uppercase; border: 1.1pt solid #000; display: flex; align-items: center; justify-content: center; margin-bottom: 6pt; }
  .sec-bar { height: 17pt; background: #10263F; color: #fff; font-size: 9pt; font-weight: 700; text-transform: uppercase; border: 1.1pt solid #000; display: flex; align-items: center; padding: 0 7pt; margin-top: 6pt; }
  table.grid { width: 100%; border-collapse: collapse; }
  table.grid td { border: 0.8pt solid #000; padding: 3pt 6pt; vertical-align: middle; height: 26pt; }
  .lbl { font-size: 7.2pt; font-weight: 700; text-transform: uppercase; color: #000; display: block; line-height: 8.5pt; }
  .val { font-size: 9.5pt; color: #3A3A3A; display: block; line-height: 11pt; }
  .row-boxes { display: flex; gap: 8pt; margin-top: 6pt; }
  .content-box { flex: 1; border: 0.8pt solid #000; display: flex; flex-direction: column; min-height: 140pt; }
  .content-box .sec-bar { margin-top: 0; border: 0; border-bottom: 1.1pt solid #000; }
  .content-body { padding: 7pt 8pt; font-size: 10pt; line-height: 13pt; color: #3A3A3A; white-space: pre-wrap; flex: 1; }
  .legal { text-align: center; font-size: 7.5pt; line-height: 10pt; color: #3A3A3A; margin: 8pt auto; max-width: 480pt; }
  .sigs { display: flex; gap: 8pt; margin-top: 6pt; }
  .sig-box { flex: 1; height: 82pt; border: 0.8pt solid #000; padding: 5pt 6pt; display: flex; flex-direction: column; justify-content: flex-end; text-align: center; }
  .sig-line { border-top: 0.8pt solid #000; padding-top: 3pt; }
  .footer { display: flex; justify-content: space-between; font-size: 7.5pt; color: #3A3A3A; margin-top: 8pt; }
`;

function buildHeader(
  cfg: SystemConfig | null,
  documentTitle: string,
  fechaIngreso?: string | null,
  fechaRef?: string | null,
): string {
  const inst = cfg?.institucion ?? {
    nombre: 'Diaconía FRIF - IFD',
    subtitulo: 'Infraestructura y Soporte Técnico',
    departamento: 'Departamento de Tecnologías de Información y Comunicaciones',
    ciudad: 'Bolivia',
    logoInformes: null,
    logoSistema: null,
  };
  const logoSrc = inst.logoInformes || inst.logoSistema || '';
  const logoHtml = logoSrc
    ? `<img src="${logoSrc}" class="logo-img" />`
    : `<div class="logo-fallback">${escapeHtml((inst.nombre || 'D').slice(0, 1).toUpperCase())}</div>`;

  return `
    <div class="header">
      <div class="logo-wrap">
        ${logoHtml}
        <div>
          <div style="font-size:10.5pt;font-weight:700;color:#000;">Infraestructura y Soporte Técnico</div>
          <div style="font-size:8.5pt;color:#3A3A3A;">${escapeHtml(inst.nombre)}</div>
        </div>
      </div>
      <div class="ant-box">
        <div class="ant-head">ANTIGÜEDAD</div>
        <div class="ant-body">${calcularAntiguedadHtml(fechaIngreso, fechaRef)}</div>
      </div>
    </div>
    <div class="title-bar">${escapeHtml(documentTitle)}</div>
  `;
}

function buildFooter(cfg: SystemConfig | null): string {
  const inst = cfg?.institucion as (SystemConfig['institucion'] & { sitioWeb?: string; telefono?: string }) | undefined;
  const left = [inst?.nombre || 'Diaconía FRIF - IFD', inst?.ciudad || 'Bolivia'].filter(Boolean).join(' · ');
  const website = inst?.sitioWeb?.trim() || '';
  const phone = inst?.telefono?.trim() || '';
  return `
    <div class="footer">
      <span>${escapeHtml(left)}</span>
      <span>${escapeHtml(website)}</span>
      <span>${escapeHtml(phone)}</span>
    </div>
  `;
}

function buildSignatures(
  firmas: Array<{ id: string; cargo: string; nombre?: string; aclaracion: string }>,
): string {
  if (!firmas || firmas.length === 0) return '';
  return `
    <div class="sigs">
      ${firmas
        .map(
          (f) => `
        <div class="sig-box">
          <div class="sig-line">
            ${f.nombre ? `<div style="font-size:8pt;color:#3A3A3A;">${escapeHtml(f.nombre)}</div>` : ''}
            <div style="font-size:7pt;color:#3A3A3A;">${escapeHtml(f.cargo)}</div>
            <div style="font-size:7pt;font-weight:700;text-transform:uppercase;color:#000;">${escapeHtml(f.aclaracion)}</div>
          </div>
        </div>`
        )
        .join('')}
    </div>
  `;
}

export async function shareOrdenPdf(orden: OrdenEntity, cfg: SystemConfig | null): Promise<void> {
  const specs = (orden.especificaciones ?? {}) as {
    observaciones?: string[] | string;
    observaciones_lista?: string[];
    solucion_aplicada?: string;
  };
  const obsRaw = specs.observaciones ?? specs.observaciones_lista;
  const observaciones = Array.isArray(obsRaw)
    ? obsRaw.map((o) => String(o).trim()).filter(Boolean)
    : typeof obsRaw === 'string' && obsRaw.trim()
      ? obsRaw.split(/\r?\n|·/).map((s) => s.trim()).filter(Boolean)
      : [];

  const firmas = (cfg?.firmasOrdenes ?? []).map((f) => {
    let nombre = f.nombre?.trim() || '';
    if (!nombre) {
      const lower = f.cargo.toLowerCase();
      if (lower.includes('solicitante') || lower.includes('custodio')) nombre = orden.funcionario.nombre;
      else if (lower.includes('técnic') || lower.includes('tecnic') || lower.includes('responsable')) {
        nombre = orden.tecnico?.name ?? '';
      }
    }
    return { ...f, nombre };
  });

  const equipoWithIngreso = orden.equipo as OrdenEntity['equipo'] & { fecha_ingreso?: string | null };

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <style>${SHARED_CSS}</style>
    </head>
    <body>
      ${buildHeader(cfg, `ORDEN DE SERVICIO ${orden.numero_orden}`, equipoWithIngreso.fecha_ingreso, orden.fecha)}

      <table class="grid">
        <tr>
          <td style="width:25%;"><span class="lbl">Fecha de Orden</span><span class="val">${escapeHtml(formatDateShort(orden.fecha))}</span></td>
          <td style="width:25%;"><span class="lbl">Estado</span><span class="val">${escapeHtml(orden.estado.replace(/_/g, ' ').toUpperCase())}</span></td>
          <td style="width:25%;"><span class="lbl">Prioridad</span><span class="val">${escapeHtml(orden.prioridad.toUpperCase())}</span></td>
          <td style="width:25%;"><span class="lbl">Técnico Asignado</span><span class="val">${escapeHtml(orden.tecnico?.name ?? 'Sin asignar')}</span></td>
        </tr>
      </table>

      <div class="sec-bar">DATOS DEL SOLICITANTE</div>
      <table class="grid">
        <tr>
          <td style="width:29%;"><span class="lbl">Solicitante</span><span class="val">${escapeHtml(orden.funcionario.nombre)}</span></td>
          <td style="width:37%;"><span class="lbl">Cargo / Función</span><span class="val">${escapeHtml(orden.funcionario.cargo?.nombre ?? '—')}</span></td>
          <td style="width:34%;"><span class="lbl">Agencia</span><span class="val">${escapeHtml(orden.funcionario.agencia?.nombre ?? '—')}</span></td>
        </tr>
      </table>

      <div class="sec-bar">DATOS DEL EQUIPO</div>
      <table class="grid">
        <tr>
          <td style="width:50%;"><span class="lbl">Código de Activo</span><span class="val">${escapeHtml(orden.equipo.numero_etiqueta)}</span></td>
          <td style="width:50%;"><span class="lbl">Tipo de Equipo</span><span class="val">${escapeHtml(orden.equipo.tipo_equipo.nombre)}</span></td>
        </tr>
        <tr>
          <td><span class="lbl">Marca y Modelo</span><span class="val">${escapeHtml(`${orden.equipo.marca.nombre} · ${orden.equipo.modelo.nombre}`)}</span></td>
          <td><span class="lbl">N.º de Serie</span><span class="val">${escapeHtml(orden.equipo.numero_serie ?? '—')}</span></td>
        </tr>
      </table>

      <div class="row-boxes">
        <div class="content-box" style="min-height:175pt;">
          <div class="sec-bar">DESCRIPCIÓN DE LA FALLA</div>
          <div class="content-body">${escapeHtml(orden.diagnostico_inicial || '—')}</div>
        </div>
        <div class="content-box" style="min-height:175pt;">
          <div class="sec-bar">OBSERVACIONES DE RECEPCIÓN</div>
          <div class="content-body">${
            observaciones.length > 0
              ? observaciones.map((o) => `• ${escapeHtml(o)}`).join('\n')
              : '—'
          }</div>
        </div>
      </div>

      <div class="content-box" style="min-height:110pt;margin-top:6pt;">
        <div class="sec-bar">SOLUCIÓN APLICADA (CIERRE DIRECTO)</div>
        <div class="content-body">${escapeHtml(specs.solucion_aplicada || '—')}</div>
      </div>

      <div class="legal">
        La presente orden autoriza la intervención técnica del equipo para su diagnóstico, mantenimiento o reparación conforme a las políticas institucionales de soporte y custodia de activos de Diaconía.
      </div>

      ${buildSignatures(firmas)}
      ${buildFooter(cfg)}
    </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Orden ${orden.numero_orden}`,
      });
    } else {
      mobileToast.success(`PDF generado: ${uri}`);
    }
  } catch {
    mobileToast.error('No se pudo generar el PDF de la orden');
  }
}

export async function shareInformePdf(
  informe: InformeEntity,
  cfg: SystemConfig | null,
): Promise<void> {
  const infWithNum = informe as InformeEntity & { numero_informe?: string | null };
  const codigoInforme = infWithNum.numero_informe?.trim() || `INF-${1000 + informe.id - 1}`;

  const firmas = (cfg?.firmasInformes ?? []).map((f) => {
    let nombre = f.nombre?.trim() || '';
    if (!nombre) {
      const lower = f.cargo.toLowerCase();
      if (lower.includes('técnic') || lower.includes('tecnic') || lower.includes('evaluador')) {
        nombre = informe.tecnico.name;
      }
    }
    return { ...f, nombre };
  });

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <style>${SHARED_CSS}</style>
    </head>
    <body>
      ${buildHeader(cfg, `INFORME TÉCNICO ${codigoInforme}`, undefined, informe.fecha)}

      <table class="grid">
        <tr>
          <td style="width:25%;"><span class="lbl">Fecha de Informe</span><span class="val">${escapeHtml(formatDateShort(informe.fecha))}</span></td>
          <td style="width:25%;"><span class="lbl">Orden Asociada</span><span class="val">${escapeHtml(informe.orden.numero_orden)}</span></td>
          <td style="width:25%;"><span class="lbl">Tipo de Informe</span><span class="val">${escapeHtml(informe.tipo_informe)}</span></td>
          <td style="width:25%;"><span class="lbl">Técnico Evaluador</span><span class="val">${escapeHtml(informe.tecnico.name)}</span></td>
        </tr>
      </table>

      <div class="sec-bar">DATOS DEL EQUIPO Y CUSTODIO</div>
      <table class="grid">
        <tr>
          <td style="width:50%;"><span class="lbl">Título</span><span class="val">${escapeHtml(informe.titulo)}</span></td>
          <td style="width:50%;"><span class="lbl">Custodio / Agencia</span><span class="val">${escapeHtml(`${informe.orden.funcionario.nombre} · ${informe.agencia?.nombre ?? informe.orden.funcionario.agencia?.nombre ?? '—'}`)}</span></td>
        </tr>
        <tr>
          <td><span class="lbl">Código de Activo</span><span class="val">${escapeHtml(informe.orden.equipo.numero_etiqueta)}</span></td>
          <td><span class="lbl">Marca y Modelo</span><span class="val">${escapeHtml(`${informe.orden.equipo.marca.nombre} · ${informe.orden.equipo.modelo.nombre}`)}</span></td>
        </tr>
      </table>

      <div class="row-boxes">
        <div class="content-box" style="min-height:165pt;">
          <div class="sec-bar">DESCRIPCIÓN / ANTECEDENTES</div>
          <div class="content-body">${escapeHtml(informe.descripcion || '—')}</div>
        </div>
        <div class="content-box" style="min-height:165pt;">
          <div class="sec-bar">DIAGNÓSTICO FINAL</div>
          <div class="content-body">${escapeHtml(informe.diagnostico_final || '—')}</div>
        </div>
      </div>

      <div class="content-box" style="min-height:120pt;margin-top:6pt;">
        <div class="sec-bar">SOLUCIÓN APLICADA / RECOMENDACIONES</div>
        <div class="content-body">${escapeHtml(informe.solucion_aplicada || '—')}</div>
      </div>

      <div class="legal">
        El presente informe técnico certifica la evaluación, diagnóstico y acciones ejecutadas sobre el activo institucional conforme a las políticas de soporte y control de activos de Diaconía.
      </div>

      ${buildSignatures(firmas)}
      ${buildFooter(cfg)}
    </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Informe ${codigoInforme}`,
      });
    } else {
      mobileToast.success(`PDF generado: ${uri}`);
    }
  } catch {
    mobileToast.error('No se pudo generar el PDF del informe');
  }
}
