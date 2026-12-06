// src/backend/services/visita-precarga.service.ts
// Servicio de precarga automática desde visita anterior e inventario actual de la agencia
// Skill: typescript-pro, api-design-principles

import { visitaRepository } from '@/backend/repositories/visita.repository';
import type { VisitaPrecargaResult, VisitaEquipoItem } from '@/types/visita.types';
import {
  buildAntecedentesSugeridos,
  reconciliarEquiposConInventario,
  type TipoEquipoFlags,
} from '@/backend/services/visita-precarga.helper';

export const visitaPrecargaService = {
  async getPrecargaParaAgencia(params: {
    agenciaId: number;
    fechaVisita?: string;
    flags: TipoEquipoFlags;
  }): Promise<VisitaPrecargaResult> {
    const { agenciaId, fechaVisita, flags } = params;

    const [agencia, funcionariosActuales, visitaAnterior, visitasMismaFecha] =
      await Promise.all([
        visitaRepository.findAgenciaInfo(agenciaId),
        visitaRepository.findFuncionariosInventarioByAgencia(agenciaId),
        visitaRepository.findLastRelevantVisita(agenciaId, flags),
        fechaVisita ? visitaRepository.findSameDateVisitas(agenciaId, fechaVisita) : Promise.resolve([]),
      ]);

    if (!agencia) {
      throw new Error('La agencia seleccionada no existe');
    }

    const requiereListadoEquipos =
      flags.incluye_mant_hardware || flags.incluye_act_software || flags.incluye_revision;

    const esPrimerInforme = !visitaAnterior;

    const antecedentesSugeridos = visitaAnterior
      ? buildAntecedentesSugeridos(visitaAnterior, agencia.nombre)
      : '';

    const introduccionSugerida = visitaAnterior?.introduccion ?? '';

    const trabajosSugeridos = (visitaAnterior?.trabajos ?? []).map((t, idx) => ({
      categoria: t.categoria,
      descripcion: t.descripcion,
      orden: idx,
    }));

    const recomendacionesSugeridas = (visitaAnterior?.recomendaciones ?? []).map((r, idx) => ({
      texto: r.texto,
      orden: idx,
    }));

    const participantesSugeridos = (visitaAnterior?.participantes ?? []).map((p, idx) => ({
      rol: p.rol,
      nombre: p.nombre,
      cargo: p.cargo,
      orden: idx,
    }));

    let equiposSugeridos: VisitaPrecargaResult['equiposSugeridos'] = [];
    let resumenCambios: VisitaPrecargaResult['resumenCambios'] = {
      totalEquipos: 0,
      cambiosDetectados: 0,
      nuevosFuncionarios: 0,
      bajasFuncionarios: 0,
    };

    if (requiereListadoEquipos) {
      const prevEquipos: VisitaEquipoItem[] | null =
        visitaAnterior && visitaAnterior.equipos.length > 0
          ? visitaAnterior.equipos.map((e) => ({
              funcionario_id: e.funcionario_id,
              funcionario_nombre: e.funcionario_nombre,
              funcionario_cargo: e.funcionario_cargo,
              cpu_equipo_id: e.cpu_equipo_id,
              cpu_codigo: e.cpu_codigo,
              pantalla_equipo_id: e.pantalla_equipo_id,
              pantalla_codigo: e.pantalla_codigo,
              mant_hardware: e.mant_hardware,
              act_software: e.act_software,
              revision: e.revision,
              detalle_software: e.detalle_software,
              observacion: e.observacion,
              cambio_detectado: null,
              orden: e.orden,
            }))
          : null;

      const reconciled = reconciliarEquiposConInventario(
        prevEquipos,
        funcionariosActuales,
        flags
      );
      equiposSugeridos = reconciled.equipos;
      resumenCambios = reconciled.resumenCambios;
    }

    return {
      agencia: {
        id: agencia.id,
        nombre: agencia.nombre,
        direccion: agencia.direccion,
        sucursalNombre: agencia.sucursal?.nombre ?? null,
      },
      esPrimerInforme,
      visitaAnterior: visitaAnterior
        ? {
            id: visitaAnterior.id,
            codigo: visitaAnterior.codigo,
            fecha_visita: visitaAnterior.fecha_visita,
            estado: visitaAnterior.estado,
            referencia: visitaAnterior.referencia,
            incluye_mant_hardware: visitaAnterior.incluye_mant_hardware,
            incluye_act_software: visitaAnterior.incluye_act_software,
            incluye_revision: visitaAnterior.incluye_revision,
            incluye_incidencia: visitaAnterior.incluye_incidencia,
          }
        : null,
      antecedentesSugeridos,
      introduccionSugerida,
      trabajosSugeridos,
      recomendacionesSugeridas,
      participantesSugeridos,
      equiposSugeridos,
      visitasMismaFecha: visitasMismaFecha.map((v) => ({
        id: v.id,
        codigo: v.codigo,
        referencia: v.referencia,
        estado: v.estado,
      })),
      resumenCambios,
    };
  },
};
