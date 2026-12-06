// src/backend/services/visita-precarga.helper.ts
// Lógica pura de clasificación de equipos (D7), generación de antecedentes y reconciliación con inventario
// Permite pruebas unitarias determinísticas sin depender de conexión directa a BD

import type {
  VisitaEquipoItem,
  VisitaEquipoPrecargaItem,
} from '@/types/visita.types';

export interface TipoEquipoFlags {
  incluye_mant_hardware: boolean;
  incluye_act_software: boolean;
  incluye_revision: boolean;
  incluye_incidencia: boolean;
}

export interface InventarioEquipoLite {
  id: number;
  numero_etiqueta: string;
  tipo_nombre: string;
}

export interface InventarioFuncionarioLite {
  id: number;
  nombre: string;
  cargo_nombre: string | null;
  equipos: InventarioEquipoLite[];
}

function normalizeStr(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Clasifica un tipo de equipo en CPU (unidad principal), Pantalla o Otro según D7
 */
export function classifyEquipoCategoria(
  tipoNombre: string
): 'cpu' | 'pantalla' | 'otro' {
  const norm = normalizeStr(tipoNombre);
  if (
    norm.includes('monitor') ||
    norm.includes('pantalla') ||
    norm.includes('display')
  ) {
    return 'pantalla';
  }
  if (
    norm.includes('cpu') ||
    norm.includes('desktop') ||
    norm.includes('pc') ||
    norm.includes('escritorio') ||
    norm.includes('laptop') ||
    norm.includes('portatil') ||
    norm.includes('all-in-one') ||
    norm.includes('all in one') ||
    norm.includes('aio') ||
    norm.includes('workstation') ||
    norm.includes('servidor') ||
    norm.includes('torre') ||
    norm.includes('computador')
  ) {
    return 'cpu';
  }
  return 'otro';
}

/**
 * Construye una referencia concisa para el encabezado del informe
 */
export function buildReferenciaSugerida(
  agenciaNombre: string,
  flags: TipoEquipoFlags
): string {
  const partes: string[] = [];
  if (flags.incluye_mant_hardware) partes.push('Mantenimiento Preventivo de Hardware');
  if (flags.incluye_act_software) partes.push('Actualización de Software');
  if (flags.incluye_revision) partes.push('Ingreso por Revisión Técnica');
  if (flags.incluye_incidencia) partes.push('Atención de Incidencia');

  if (partes.length === 0) {
    return `Visita Técnica - ${agenciaNombre}`;
  }
  return `${partes.join(' y ')} - ${agenciaNombre}`;
}

/**
 * Formatea una fecha en español formal (ej. "15 de agosto de 2026")
 */
export function formatFechaFormalEs(fecha: Date | string): string {
  const dt = new Date(fecha);
  return dt.toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Genera el texto sugerido de Antecedentes a partir de la visita anterior
 */
export function buildAntecedentesSugeridos(
  visitaAnterior: {
    codigo: string;
    fecha_visita: Date | string;
    incluye_mant_hardware: boolean;
    incluye_act_software: boolean;
    incluye_revision: boolean;
    incluye_incidencia: boolean;
  } | null,
  agenciaNombre: string
): string {
  if (!visitaAnterior) return '';
  const fechaTexto = formatFechaFormalEs(visitaAnterior.fecha_visita);
  const tipos: string[] = [];
  if (visitaAnterior.incluye_mant_hardware) tipos.push('mantenimiento preventivo de hardware');
  if (visitaAnterior.incluye_act_software) tipos.push('actualización de software');
  if (visitaAnterior.incluye_revision) tipos.push('revisión técnica');
  if (visitaAnterior.incluye_incidencia) tipos.push('atención de incidencias');
  const tiposStr = tipos.length > 0 ? tipos.join(' y ') : 'visita técnica';

  return `En fecha ${fechaTexto}, mediante Informe Técnico N° ${visitaAnterior.codigo}, se realizó la visita previa a la agencia ${agenciaNombre} con fines de ${tiposStr}, dejando registrados los equipos informáticos atendidos y las recomendaciones técnicas correspondientes para su seguimiento.`;
}

/**
 * Reconcilia el listado de equipos de la visita anterior (si existe) contra el inventario vivo actual de la agencia
 */
export function reconciliarEquiposConInventario(
  equiposAnteriores: VisitaEquipoItem[] | null,
  funcionariosActuales: InventarioFuncionarioLite[],
  flags: TipoEquipoFlags
): {
  equipos: VisitaEquipoPrecargaItem[];
  resumenCambios: {
    totalEquipos: number;
    cambiosDetectados: number;
    nuevosFuncionarios: number;
    bajasFuncionarios: number;
  };
} {
  const funcMap = new Map<number, InventarioFuncionarioLite>();
  for (const f of funcionariosActuales) {
    funcMap.set(f.id, f);
  }

  const pickActualHardware = (func: InventarioFuncionarioLite) => {
    const cpu = func.equipos.find((e) => classifyEquipoCategoria(e.tipo_nombre) === 'cpu') ?? null;
    const pantalla =
      func.equipos.find((e) => classifyEquipoCategoria(e.tipo_nombre) === 'pantalla') ?? null;
    return { cpu, pantalla };
  };

  const result: VisitaEquipoPrecargaItem[] = [];
  let cambiosDetectados = 0;
  let nuevosFuncionarios = 0;
  let bajasFuncionarios = 0;

  if (!equiposAnteriores || equiposAnteriores.length === 0) {
    // Primer informe: armar directo desde el inventario actual de la agencia
    let orden = 0;
    for (const f of funcionariosActuales) {
      const { cpu, pantalla } = pickActualHardware(f);
      result.push({
        funcionario_id: f.id,
        funcionario_nombre: f.nombre,
        funcionario_cargo: f.cargo_nombre,
        cpu_equipo_id: cpu?.id ?? null,
        cpu_codigo: cpu?.numero_etiqueta ?? null,
        pantalla_equipo_id: pantalla?.id ?? null,
        pantalla_codigo: pantalla?.numero_etiqueta ?? null,
        mant_hardware: flags.incluye_mant_hardware,
        act_software: flags.incluye_act_software,
        revision: flags.incluye_revision,
        detalle_software: null,
        observacion: null,
        cambio_detectado: null,
        orden: orden++,
        origen: 'inventario_nuevo',
        cpu_actual_id: cpu?.id ?? null,
        cpu_actual_codigo: cpu?.numero_etiqueta ?? null,
        pantalla_actual_id: pantalla?.id ?? null,
        pantalla_actual_codigo: pantalla?.numero_etiqueta ?? null,
        funcionario_activo_en_agencia: true,
      });
    }

    return {
      equipos: result,
      resumenCambios: {
        totalEquipos: result.length,
        cambiosDetectados: 0,
        nuevosFuncionarios: 0,
        bajasFuncionarios: 0,
      },
    };
  }

  // Informes siguientes: partir de la visita anterior y comparar con inventario actual
  const seenFuncIds = new Set<number>();
  let orden = 0;

  for (const prev of equiposAnteriores) {
    const funcActual = prev.funcionario_id ? funcMap.get(prev.funcionario_id) : undefined;
    if (prev.funcionario_id) {
      seenFuncIds.add(prev.funcionario_id);
    }

    if (!funcActual) {
      bajasFuncionarios++;
      cambiosDetectados++;
      result.push({
        funcionario_id: prev.funcionario_id,
        funcionario_nombre: prev.funcionario_nombre,
        funcionario_cargo: prev.funcionario_cargo,
        cpu_equipo_id: prev.cpu_equipo_id,
        cpu_codigo: prev.cpu_codigo,
        pantalla_equipo_id: prev.pantalla_equipo_id,
        pantalla_codigo: prev.pantalla_codigo,
        mant_hardware: flags.incluye_mant_hardware,
        act_software: flags.incluye_act_software,
        revision: flags.incluye_revision,
        detalle_software: flags.incluye_act_software ? prev.detalle_software : null,
        observacion: prev.observacion,
        cambio_detectado: 'Funcionario ya no figura activo en esta agencia',
        orden: orden++,
        origen: 'visita_anterior',
        cpu_actual_id: null,
        cpu_actual_codigo: null,
        pantalla_actual_id: null,
        pantalla_actual_codigo: null,
        funcionario_activo_en_agencia: false,
      });
      continue;
    }

    const { cpu: actualCpu, pantalla: actualPant } = pickActualHardware(funcActual);
    const diffNotas: string[] = [];

    const prevCpu = prev.cpu_codigo?.trim() || null;
    const currCpu = actualCpu?.numero_etiqueta?.trim() || null;
    if (prevCpu !== currCpu) {
      diffNotas.push(`CPU inventario: ${prevCpu ?? 'S/D'} → ${currCpu ?? 'S/D'}`);
    }

    const prevPant = prev.pantalla_codigo?.trim() || null;
    const currPant = actualPant?.numero_etiqueta?.trim() || null;
    if (prevPant !== currPant) {
      diffNotas.push(`Pantalla inventario: ${prevPant ?? 'S/D'} → ${currPant ?? 'S/D'}`);
    }

    const cambioMsg = diffNotas.length > 0 ? diffNotas.join(' | ') : null;
    if (cambioMsg) cambiosDetectados++;

    result.push({
      funcionario_id: funcActual.id,
      funcionario_nombre: funcActual.nombre,
      funcionario_cargo: funcActual.cargo_nombre ?? prev.funcionario_cargo,
      cpu_equipo_id: prev.cpu_equipo_id,
      cpu_codigo: prev.cpu_codigo,
      pantalla_equipo_id: prev.pantalla_equipo_id,
      pantalla_codigo: prev.pantalla_codigo,
      mant_hardware: flags.incluye_mant_hardware,
      act_software: flags.incluye_act_software,
      revision: flags.incluye_revision,
      detalle_software: flags.incluye_act_software ? prev.detalle_software : null,
      observacion: prev.observacion,
      cambio_detectado: cambioMsg,
      orden: orden++,
      origen: 'visita_anterior',
      cpu_actual_id: actualCpu?.id ?? null,
      cpu_actual_codigo: currCpu,
      pantalla_actual_id: actualPant?.id ?? null,
      pantalla_actual_codigo: currPant,
      funcionario_activo_en_agencia: true,
    });
  }

  // Detectar funcionarios activos nuevos en la agencia con equipo asignado que no estaban en la visita anterior
  for (const f of funcionariosActuales) {
    if (seenFuncIds.has(f.id)) continue;
    const { cpu, pantalla } = pickActualHardware(f);
    if (!cpu && !pantalla) continue;
    nuevosFuncionarios++;
    cambiosDetectados++;
    result.push({
      funcionario_id: f.id,
      funcionario_nombre: f.nombre,
      funcionario_cargo: f.cargo_nombre,
      cpu_equipo_id: cpu?.id ?? null,
      cpu_codigo: cpu?.numero_etiqueta ?? null,
      pantalla_equipo_id: pantalla?.id ?? null,
      pantalla_codigo: pantalla?.numero_etiqueta ?? null,
      mant_hardware: flags.incluye_mant_hardware,
      act_software: flags.incluye_act_software,
      revision: flags.incluye_revision,
      detalle_software: null,
      observacion: null,
      cambio_detectado: 'Nuevo funcionario detectado en inventario actual de la agencia',
      orden: orden++,
      origen: 'inventario_nuevo',
      cpu_actual_id: cpu?.id ?? null,
      cpu_actual_codigo: cpu?.numero_etiqueta ?? null,
      pantalla_actual_id: pantalla?.id ?? null,
      pantalla_actual_codigo: pantalla?.numero_etiqueta ?? null,
      funcionario_activo_en_agencia: true,
    });
  }

  return {
    equipos: result,
    resumenCambios: {
      totalEquipos: result.length,
      cambiosDetectados,
      nuevosFuncionarios,
      bajasFuncionarios,
    },
  };
}
