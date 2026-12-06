// mobile/src/utils/mobilePdf.ts
// Generación y exportación nativa de PDF institucional (Órdenes e Informes) con logos y firmas (Regla 14 AGENTS.md)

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

function formatDateFormal(dateIso: string): string {
  try {
    return new Date(dateIso).toLocaleDateString('es-BO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return dateIso;
  }
}

function buildInstitutionalHeader(
  cfg: SystemConfig | null,
  docLabel: string,
  codigo: string,
  fechaIso: string
): string {
  const inst = cfg?.institucion ?? {
    nombre: 'Diaconía FRIF - IFD',
    subtitulo: 'Entidad Financiera de Desarrollo',
    departamento: 'Departamento de Tecnologías de Información y Comunicaciones',
    ciudad: 'Bolivia',
    logoInformes: null,
    logoSistema: null,
  };

  const logoSrc = inst.logoInformes || inst.logoSistema || '';
  const logoHtml = logoSrc
    ? `<img src="${logoSrc}" style="max-height:48px;max-width:140px;object-fit:contain;" />`
    : `<div style="width:42px;height:42px;border-radius:6px;background:#0078d4;color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;">A</div>`;

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px;">
      <div style="display:flex;align-items:center;gap:12px;">
        ${logoHtml}
        <div>
          <div style="font-size:13px;font-weight:800;text-transform:uppercase;color:#0f172a;">${escapeHtml(inst.nombre)}</div>
          <div style="font-size:10px;color:#475569;font-weight:600;">${escapeHtml(inst.departamento)}</div>
          <div style="font-size:10px;color:#64748b;">${escapeHtml(inst.subtitulo)}</div>
        </div>
      </div>
      <div style="text-align:right;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;background:#f8fafc;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#0078d4;">${escapeHtml(docLabel)}</div>
        <div style="font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(codigo)}</div>
        <div style="font-size:10px;color:#475569;">Fecha: ${escapeHtml(formatDateFormal(fechaIso))}</div>
      </div>
    </div>
  `;
}

export async function shareOrdenPdf(orden: OrdenEntity, cfg: SystemConfig | null): Promise<void> {
  const specs = (orden.especificaciones ?? {}) as {
    observaciones_lista?: string[];
    solucion_aplicada?: string;
    tipo_servicio_custom?: string;
  };
  const observaciones = Array.isArray(specs.observaciones_lista) ? specs.observaciones_lista : [];
  const firmas = cfg?.firmasOrdenes ?? [
    { id: '1', cargo: 'Funcionario Solicitante', aclaracion: 'Firma y C.I.' },
    { id: '2', cargo: 'Técnico Responsable', aclaracion: 'Unidad de Soporte TI' },
  ];

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; padding: 26px; font-size: 11px; }
        .sec { background: #f1f5f9; padding: 6px 10px; font-weight: 700; text-transform: uppercase; font-size: 10px; border-radius: 4px; margin: 14px 0 8px; }
        table { width: 100%; border-collapse: collapse; }
        td, th { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background: #f8fafc; width: 26%; font-weight: 700; color: #334155; }
        .sigs { display: flex; justify-content: space-around; gap: 20px; margin-top: 56px; }
        .sig-box { flex: 1; text-align: center; border-top: 1px solid #334155; padding-top: 6px; font-size: 10px; }
      </style>
    </head>
    <body>
      ${buildInstitutionalHeader(cfg, 'Orden de Servicio TI', orden.numero_orden, orden.fecha)}

      <div class="sec">1. Datos del Funcionario y Equipo Institucional</div>
      <table>
        <tr>
          <th>Funcionario</th>
          <td>${escapeHtml(orden.funcionario.nombre)}</td>
          <th>Agencia / Cargo</th>
          <td>${escapeHtml(orden.funcionario.agencia?.nombre ?? '—')} · ${escapeHtml(orden.funcionario.cargo?.nombre ?? '—')}</td>
        </tr>
        <tr>
          <th>Código de Activo</th>
          <td><strong>${escapeHtml(orden.equipo.numero_etiqueta)}</strong></td>
          <th>Serie</th>
          <td>${escapeHtml(orden.equipo.numero_serie ?? 'S/N')}</td>
        </tr>
        <tr>
          <th>Equipo</th>
          <td colspan="3">${escapeHtml(orden.equipo.tipo_equipo.nombre)} · ${escapeHtml(orden.equipo.marca.nombre)} · ${escapeHtml(orden.equipo.modelo.nombre)}</td>
        </tr>
      </table>

      <div class="sec">2. Parámetros de Atención Técnica</div>
      <table>
        <tr>
          <th>Tipo de Servicio</th>
          <td>${escapeHtml(specs.tipo_servicio_custom || orden.tipo_servicio)}</td>
          <th>Prioridad / Estado</th>
          <td style="text-transform:uppercase;">${escapeHtml(orden.prioridad)} · <strong>${escapeHtml(orden.estado)}</strong></td>
        </tr>
        <tr>
          <th>Técnico Asignado</th>
          <td colspan="3">${escapeHtml(orden.tecnico?.name ?? 'Pendiente de asignación')}</td>
        </tr>
        <tr>
          <th>Diagnóstico / Motivo</th>
          <td colspan="3">${escapeHtml(orden.diagnostico_inicial ?? 'Sin detalle registrado')}</td>
        </tr>
        ${
          observaciones.length > 0
            ? `<tr><th>Observaciones</th><td colspan="3">${observaciones
                .map((o) => `• ${escapeHtml(o)}`)
                .join('<br/>')}</td></tr>`
            : ''
        }
        ${
          specs.solucion_aplicada
            ? `<tr><th>Solución Aplicada</th><td colspan="3">${escapeHtml(specs.solucion_aplicada)}</td></tr>`
            : ''
        }
      </table>

      <div class="sigs">
        ${firmas
          .slice(0, 3)
          .map(
            (f) => `
          <div class="sig-box">
            <div style="font-weight:700;">${escapeHtml(f.cargo)}</div>
            <div style="color:#64748b;">${escapeHtml(f.aclaracion)}</div>
          </div>`
          )
          .join('')}
      </div>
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
  cfg: SystemConfig | null
): Promise<void> {
  const firmas = cfg?.firmasInformes ?? [
    { id: '1', cargo: 'Técnico Evaluador', aclaracion: 'Firma y Sello Profesional' },
    { id: '2', cargo: 'Jefatura de Sistemas', aclaracion: 'Visto Bueno y Aprobación' },
  ];

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; padding: 26px; font-size: 11px; line-height: 1.45; }
        .sec { background: #f1f5f9; padding: 6px 10px; font-weight: 700; text-transform: uppercase; font-size: 10px; border-radius: 4px; margin: 14px 0 8px; }
        table { width: 100%; border-collapse: collapse; }
        td, th { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background: #f8fafc; width: 25%; font-weight: 700; color: #334155; }
        .box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 10px; white-space: pre-line; }
        .sigs { display: flex; justify-content: space-around; gap: 20px; margin-top: 56px; }
        .sig-box { flex: 1; text-align: center; border-top: 1px solid #334155; padding-top: 6px; font-size: 10px; }
      </style>
    </head>
    <body>
      ${buildInstitutionalHeader(
        cfg,
        informe.tipo_informe || 'Informe Técnico',
        `INF-${String(informe.id).padStart(4, '0')}`,
        informe.fecha
      )}

      <div style="font-size:13px;font-weight:800;margin-bottom:8px;">${escapeHtml(informe.titulo)}</div>

      <div class="sec">1. Referencia de Orden y Activo Evaluado</div>
      <table>
        <tr>
          <th>Orden Asociada</th>
          <td><strong>${escapeHtml(informe.orden.numero_orden)}</strong></td>
          <th>Técnico Autor</th>
          <td>${escapeHtml(informe.tecnico.name)}</td>
        </tr>
        <tr>
          <th>Custodio / Agencia</th>
          <td colspan="3">${escapeHtml(informe.orden.funcionario.nombre)} · ${escapeHtml(informe.agencia?.nombre ?? informe.orden.funcionario.agencia?.nombre ?? '—')}</td>
        </tr>
        <tr>
          <th>Equipo Institucional</th>
          <td colspan="3"><strong>${escapeHtml(informe.orden.equipo.numero_etiqueta)}</strong> — ${escapeHtml(informe.orden.equipo.marca.nombre)} ${escapeHtml(informe.orden.equipo.modelo.nombre)}</td>
        </tr>
      </table>

      <div class="sec">2. Antecedentes / Descripción</div>
      <div class="box">${escapeHtml(informe.descripcion || 'Sin descripción adicional.')}</div>

      <div class="sec">3. Diagnóstico Técnico Final</div>
      <div class="box">${escapeHtml(informe.diagnostico_final || 'Sin diagnóstico registrado.')}</div>

      <div class="sec">4. Solución Aplicada y Conclusión</div>
      <div class="box">${escapeHtml(informe.solucion_aplicada || 'Sin solución registrada.')}</div>

      <div class="sigs">
        ${firmas
          .slice(0, 3)
          .map(
            (f) => `
          <div class="sig-box">
            <div style="font-weight:700;">${escapeHtml(f.cargo)}</div>
            <div style="color:#64748b;">${escapeHtml(f.aclaracion)}</div>
          </div>`
          )
          .join('')}
      </div>
    </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: informe.titulo,
      });
    } else {
      mobileToast.success(`PDF generado: ${uri}`);
    }
  } catch {
    mobileToast.error('No se pudo exportar el PDF del informe');
  }
}
