// src/backend/services/visita.service.ts
// Capa de lógica de negocio y máquina de estados para Visitas a Agencias
// Validaciones V1-V11 y flujo Borrador → Emitido → Cerrado

import { visitaRepository } from '@/backend/repositories/visita.repository';
import { visitaStorageService } from '@/backend/services/visita-storage.service';
import type { VisitaFilters } from '@/types/visita.types';
import type {
  CreateCatalogoTrabajoInput,
  CreateVisitaInput,
  UpdateVisitaInput,
} from '@/backend/validators/visita.validator';

export class VisitaServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'BUSINESS_RULE_ERROR') {
    super(message);
    this.name = 'VisitaServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Validación V6: ningún código de CPU o Pantalla puede aparecer duplicado en dos filas de un mismo informe
 */
export function validarEquiposSinDuplicados(
  equipos: Array<{
    cpu_codigo?: string | null;
    pantalla_codigo?: string | null;
    funcionario_nombre: string;
  }>
): string | null {
  const seenCpus = new Set<string>();
  const seenPantallas = new Set<string>();

  for (const eq of equipos) {
    const cpu = eq.cpu_codigo?.trim().toUpperCase();
    if (cpu) {
      if (seenCpus.has(cpu)) {
        return `El código de CPU "${cpu}" está repetido en el listado de equipos.`;
      }
      seenCpus.add(cpu);
    }

    const pant = eq.pantalla_codigo?.trim().toUpperCase();
    if (pant) {
      if (seenPantallas.has(pant)) {
        return `El código de Pantalla "${pant}" está repetido en el listado de equipos.`;
      }
      seenPantallas.add(pant);
    }
  }

  return null;
}

export const visitaService = {
  async getVisitas(filters: VisitaFilters) {
    return visitaRepository.findAll(filters);
  },

  async getVisitaById(id: number) {
    const visita = await visitaRepository.findById(id);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }
    return visita;
  },

  async getHistorialAgencia(agenciaId: number) {
    return visitaRepository.findHistorialByAgencia(agenciaId);
  },

  async getTelemetriaAgencia(agenciaId: number) {
    return visitaRepository.getTelemetriaAgencia(agenciaId);
  },

  async getCatalogoTrabajos() {
    return visitaRepository.getCatalogoTrabajos();
  },

  async createCatalogoTrabajo(data: CreateCatalogoTrabajoInput) {
    return visitaRepository.createCatalogoTrabajo(data);
  },

  async getMetrics() {
    return visitaRepository.getMetrics();
  },

  async createVisita(data: CreateVisitaInput, tecnicoId: number) {
    const dupErr = validarEquiposSinDuplicados(data.equipos ?? []);
    if (dupErr) {
      throw new VisitaServiceError(dupErr, 400, 'DUPLICATE_ASSET_IN_LIST');
    }
    return visitaRepository.create(data, tecnicoId);
  },

  async updateVisita(id: number, data: UpdateVisitaInput) {
    const existing = await visitaRepository.findById(id);
    if (!existing) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (existing.estado === 'cerrado') {
      throw new VisitaServiceError(
        'El informe ya fue cerrado con PDF firmado y se encuentra en solo lectura.',
        409,
        'CONFLICT_LOCKED'
      );
    }

    if (existing.estado === 'anulado') {
      throw new VisitaServiceError(
        'No se puede modificar un informe anulado.',
        409,
        'CONFLICT_LOCKED'
      );
    }

    if (existing.estado === 'emitido') {
      throw new VisitaServiceError(
        'El informe está emitido. Devuélvelo a Borrador antes de realizar modificaciones.',
        409,
        'CONFLICT_EMITTED'
      );
    }

    if (data.equipos) {
      const dupErr = validarEquiposSinDuplicados(data.equipos);
      if (dupErr) {
        throw new VisitaServiceError(dupErr, 400, 'DUPLICATE_ASSET_IN_LIST');
      }
    }

    return visitaRepository.update(id, data);
  },

  async deleteVisita(id: number) {
    const existing = await visitaRepository.findById(id);
    if (!existing) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (existing.estado !== 'borrador') {
      throw new VisitaServiceError(
        'Solo pueden eliminarse informes en estado Borrador.',
        409,
        'CONFLICT_STATE'
      );
    }

    for (const anexo of existing.anexos) {
      for (const foto of anexo.fotos) {
        await visitaStorageService.deleteRelativeFile(foto.ruta_imagen);
      }
    }

    return visitaRepository.delete(id);
  },

  async emitirVisita(id: number) {
    const visita = await visitaRepository.findById(id);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (visita.estado === 'cerrado' || visita.estado === 'anulado') {
      throw new VisitaServiceError(
        'El informe ya no puede emitirse desde su estado actual.',
        409,
        'CONFLICT_STATE'
      );
    }

    // V1: Al menos un tipo de trabajo
    if (
      !visita.incluye_mant_hardware &&
      !visita.incluye_act_software &&
      !visita.incluye_revision &&
      !visita.incluye_incidencia
    ) {
      throw new VisitaServiceError(
        'Debes seleccionar al menos un tipo de trabajo en la visita.',
        400,
        'VALIDATION_V1'
      );
    }

    // V5: Participantes mínimos (Para y De), Introducción, Trabajos y Antecedentes si hay visita previa
    const tienePara = visita.participantes.some((p) => p.rol === 'para' && p.nombre.trim().length > 0);
    const tieneDe = visita.participantes.some((p) => p.rol === 'de' && p.nombre.trim().length > 0);
    if (!tienePara) {
      throw new VisitaServiceError(
        'Debes especificar el destinatario (A / Para) del informe antes de emitirlo.',
        400,
        'VALIDATION_V5'
      );
    }
    if (!tieneDe) {
      throw new VisitaServiceError(
        'Debes especificar quién elabora el informe (De) antes de emitirlo.',
        400,
        'VALIDATION_V5'
      );
    }
    if (!visita.introduccion || visita.introduccion.trim().length < 10) {
      throw new VisitaServiceError(
        'Completa la Introducción del desarrollo (mínimo 10 caracteres) antes de emitir.',
        400,
        'VALIDATION_V5'
      );
    }
    if (visita.visita_anterior_id && (!visita.antecedentes || visita.antecedentes.trim().length < 10)) {
      throw new VisitaServiceError(
        'Existen visitas previas registradas: completa la sección de Antecedentes.',
        400,
        'VALIDATION_V5'
      );
    }

    const requiereEquipos =
      visita.incluye_mant_hardware || visita.incluye_act_software || visita.incluye_revision;

    if (requiereEquipos && visita.trabajos.length === 0) {
      throw new VisitaServiceError(
        'Agrega al menos un trabajo realizado antes de emitir el informe.',
        400,
        'VALIDATION_V5'
      );
    }

    // V2, V3 y V6: Validación del listado de equipos
    if (visita.incluye_mant_hardware || visita.incluye_act_software) {
      if (visita.equipos.length === 0) {
        throw new VisitaServiceError(
          'El tipo de visita requiere al menos un equipo en el listado de atención.',
          400,
          'VALIDATION_V2'
        );
      }

      if (visita.incluye_mant_hardware && !visita.equipos.some((e) => e.mant_hardware)) {
        throw new VisitaServiceError(
          'Marcaste Mantenimiento Preventivo de Hardware, pero ningún equipo del listado tiene marcada la atención de Hardware.',
          400,
          'VALIDATION_V2'
        );
      }

      if (visita.incluye_act_software && !visita.equipos.some((e) => e.act_software)) {
        throw new VisitaServiceError(
          'Marcaste Actualización de Software, pero ningún equipo del listado tiene marcada la actualización de Software.',
          400,
          'VALIDATION_V2'
        );
      }

      for (const eq of visita.equipos) {
        if (!eq.mant_hardware && !eq.act_software && !eq.revision) {
          throw new VisitaServiceError(
            `El equipo de ${eq.funcionario_nombre} no tiene ninguna acción marcada (HW / SW / Revisión).`,
            400,
            'VALIDATION_V2'
          );
        }
        if (eq.act_software && (!eq.detalle_software || eq.detalle_software.trim().length < 2)) {
          throw new VisitaServiceError(
            `Especifica el detalle de actualizaciones de software realizadas para ${eq.funcionario_nombre}.`,
            400,
            'VALIDATION_V3'
          );
        }
      }

      const dupErr = validarEquiposSinDuplicados(visita.equipos);
      if (dupErr) {
        throw new VisitaServiceError(dupErr, 400, 'VALIDATION_V6');
      }
    }

    // V4: Incidencias
    if (visita.incluye_incidencia) {
      if (visita.incidencias.length === 0 || visita.incidencias.some((i) => !i.motivo.trim())) {
        throw new VisitaServiceError(
          'Marcaste Atención de Incidencia: registra al menos una incidencia con su motivo.',
          400,
          'VALIDATION_V4'
        );
      }
    }

    // Asignar correlativo oficial INF-DTI-NNN/AAAA si aún es borrador temporal
    let codigoFinal = visita.codigo;
    if (codigoFinal.startsWith('BORR-')) {
      const year = new Date(visita.fecha_visita).getUTCFullYear() || new Date().getFullYear();
      codigoFinal = await visitaRepository.getNextCorrelativoForYear(year);
    }

    // Snapshot de Agente Arkora si el switch de reporte/escaneo está activo
    let reporteAgenteJson: string | null = null;
    if (visita.escanear_agente || visita.incluir_reporte_agente) {
      const telemetria = await visitaRepository.getTelemetriaAgencia(visita.agencia_id);
      reporteAgenteJson = JSON.stringify(telemetria);
    }

    return visitaRepository.markEmitido(id, codigoFinal, reporteAgenteJson);
  },

  async devolverABorrador(id: number) {
    const visita = await visitaRepository.findById(id);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (visita.estado !== 'emitido') {
      throw new VisitaServiceError(
        'Solo los informes emitidos (aún no cerrados con PDF firmado) pueden devolverse a Borrador.',
        409,
        'CONFLICT_STATE'
      );
    }

    return visitaRepository.markDevolverBorrador(id);
  },

  async anularVisita(id: number) {
    const visita = await visitaRepository.findById(id);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (visita.estado === 'cerrado') {
      throw new VisitaServiceError(
        'Un informe cerrado con PDF firmado no puede anularse.',
        409,
        'CONFLICT_LOCKED'
      );
    }

    return visitaRepository.markAnulado(id);
  },

  async addAnexo(
    visitaId: number,
    titulo: string,
    descripcion: string | null,
    files: File[]
  ) {
    const visita = await visitaRepository.findById(visitaId);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (visita.estado !== 'borrador') {
      throw new VisitaServiceError(
        'Solo se pueden agregar anexos cuando el informe está en estado Borrador.',
        409,
        'CONFLICT_LOCKED'
      );
    }

    if (!titulo.trim()) {
      throw new VisitaServiceError('El título o descripción del anexo es obligatorio.', 400, 'VALIDATION_V8');
    }

    if (files.length < 1 || files.length > 3) {
      throw new VisitaServiceError(
        'Cada anexo debe incluir entre 1 y 3 fotografías.',
        400,
        'VALIDATION_V8'
      );
    }

    const savedPaths: string[] = [];
    try {
      for (const file of files) {
        const ruta = await visitaStorageService.saveAnexoImage(visitaId, file);
        savedPaths.push(ruta);
      }

      return await visitaRepository.addAnexo(
        visitaId,
        titulo.trim(),
        descripcion?.trim() || null,
        savedPaths
      );
    } catch (err) {
      // Limpiar fotos guardadas si falla alguna
      for (const p of savedPaths) {
        await visitaStorageService.deleteRelativeFile(p);
      }
      throw err instanceof VisitaServiceError
        ? err
        : new VisitaServiceError(
            err instanceof Error ? err.message : 'Error al subir las fotografías del anexo',
            400,
            'UPLOAD_ERROR'
          );
    }
  },

  async removeAnexo(visitaId: number, anexoId: number) {
    const anexo = await visitaRepository.getAnexoById(anexoId);
    if (!anexo || anexo.visita_id !== visitaId) {
      throw new VisitaServiceError('Anexo no encontrado', 404, 'NOT_FOUND');
    }

    if (anexo.visita.estado !== 'borrador') {
      throw new VisitaServiceError(
        'No se pueden eliminar anexos de un informe emitido o cerrado.',
        409,
        'CONFLICT_LOCKED'
      );
    }

    for (const f of anexo.fotos) {
      await visitaStorageService.deleteRelativeFile(f.ruta_imagen);
    }

    return visitaRepository.removeAnexo(anexoId);
  },

  async cerrarConPdf(visitaId: number, pdfFile: File, cerradoPorId: number) {
    const visita = await visitaRepository.findById(visitaId);
    if (!visita) {
      throw new VisitaServiceError('Visita técnica no encontrada', 404, 'NOT_FOUND');
    }

    if (visita.estado !== 'emitido') {
      throw new VisitaServiceError(
        'Solo se puede cerrar con PDF firmado un informe que ya haya sido Emitido.',
        409,
        'CONFLICT_STATE'
      );
    }

    try {
      const { ruta, nombreOriginal } = await visitaStorageService.saveSignedPdf(visitaId, pdfFile);
      return await visitaRepository.markCerrado(visitaId, ruta, nombreOriginal, cerradoPorId);
    } catch (err) {
      throw new VisitaServiceError(
        err instanceof Error ? err.message : 'Error al guardar el PDF firmado',
        400,
        'UPLOAD_PDF_ERROR'
      );
    }
  },

  async sincronizarEquipoInventario(equipoId: number, funcionarioId: number | null) {
    return visitaRepository.sincronizarEquipoInventario(equipoId, funcionarioId);
  },
};
