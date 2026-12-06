// src/types/dashboard.types.ts
// Tipos para el Master Dashboard de Métricas Empresariales de Arkora TI
// Cubre el 100% de los 10 módulos y las 5 familias de gráficos empresariales

export type TimeRange = '7d' | '30d' | 'month' | 'quarter' | 'year' | 'all' | 'custom';

export type DashboardModule =
  | 'general'
  | 'equipos'
  | 'agente_arkora'
  | 'ordenes'
  | 'funcionarios'
  | 'asignaciones'
  | 'incidencias'
  | 'informes'
  | 'visitas'
  | 'bitacora'
  | 'app_movil'
  | 'agencias'
  | 'usuarios';

export interface ScorecardMetric {
  value: number | string;
  previousValue?: number | string;
  changePercent?: number;
  trend: 'up' | 'down' | 'neutral';
  sparkline: number[];
}

export interface DashboardMetrics {
  // 1. Tarjetas Scorecards Ejecutivas con Sparklines
  kpis: {
    totalEquipos: ScorecardMetric;
    disponibilidadSLA: ScorecardMetric;
    ordenesActivas: ScorecardMetric;
    mttrPromedioHoras: ScorecardMetric;
    tasaAsignacion: ScorecardMetric;
    coberturaInformes: ScorecardMetric;
    totalFuncionarios: ScorecardMetric;
    usuariosActivos: ScorecardMetric;
  };

  // 2. Composición y Proporción: Donut de Salud del Parque Informático
  saludParque: {
    total: number;
    operativo: number;
    enMantenimiento: number;
    deBaja: number;
    enDesuso: number;
    operativoPercent: number;
    mantenimientoPercent: number;
    bajaPercent: number;
    desusoPercent: number;
  };

  // 3. Composición y Proporción: Matriz Waffle 10x10 de Asignación vs Stock
  asignacionStock: {
    totalEquipos: number;
    asignados: number;
    disponibles: number;
    asignadosPercent: number;
    disponiblesPercent: number;
    funcionariosTotal: number;
    funcionariosEquipados: number;
  };

  // 4. Progreso y Metas: Tacómetro / Gauge de Disponibilidad SLA
  disponibilidadSlaGauge: {
    actualPercent: number;
    metaPercent: number;
    zonaCritica: number;
    zonaAlerta: number;
    zonaOptima: number;
  };

  // 4. Progreso y Metas: Bullet Chart (Gráfico de Bala) Meta de Mantenimientos Preventivos
  metaPreventivoBullet: {
    actual: number;
    meta: number;
    rangoDeficiente: number;
    rangoAceptable: number;
    rangoExcelente: number;
  };

  // 1. Comparación: Gráfico de Radar (6 Ejes de Desempeño Operativo TI)
  radarMadurez: Array<{
    eje: string;
    valor: number; // 0-100
    meta: number;  // 0-100
  }>;

  // 3. Tendencia y Tiempo: Gráfico de Área con Gradiente (Incidencias vs Resoluciones)
  tendenciaTemporal: Array<{
    periodo: string;
    incidencias: number;
    resueltas: number;
    mttrHoras: number;
  }>;

  // 5. Distribución y Flujo: Embudo (Funnel) de Ciclo de Vida de Órdenes
  funnelOrdenes: Array<{
    etapa: string;
    cantidad: number;
    porcentaje: number;
  }>;

  // 1. Comparación y Volumen: Barras Verticales de Órdenes por Mes/Servicio
  ordenesPorServicio: Array<{
    nombre: string;
    cantidad: number;
    color: string;
  }>;

  // 1. Comparación y Volumen: Barras Horizontales Top Agencias Críticas
  topAgenciasCriticas: Array<{
    id: number;
    nombre: string;
    sucursal: string;
    totalIncidencias: number;
    equiposInstalados: number;
    tasaFallaPercent: number;
  }>;

  // 1. Comparación y Volumen: Barras Apiladas por Tipo de Equipo y Estado
  equiposPorTipoEstado: Array<{
    tipo: string;
    operativo: number;
    mantenimiento: number;
    baja: number;
    total: number;
  }>;

  // 5. Distribución y Flujo: Heatmap (Días vs Horas de Incidencias)
  heatmapIncidencias: Array<{
    dia: string;
    diaNum: number;
    hora: string;
    horaNum: number;
    cantidad: number;
    intensidad: number;
  }>;

  // 2. Composición y Proporción: Treemap de Inventario (Tipo > Marca)
  treemapInventario: Array<{
    nombre: string;
    cantidad: number;
    porcentaje: number;
    marcas: Array<{ nombre: string; cantidad: number }>;
  }>;

  // 5. Distribución y Relación: Dispersión (Antigüedad vs Fallas)
  scatterAntiguedadFallas: Array<{
    etiqueta: string;
    tipo: string;
    antiguedadAnios: number;
    cantidadFallas: number;
    estado: string;
  }>;

  // Métricas Específicas por Módulo
  moduloEquipos: {
    antiguedadPromedioAnios: number;
    obsoletosMayor4Anios: number;
    marcasParticipacion: Array<{ nombre: string; cantidad: number; porcentaje: number }>;
    ingresosPorAnio: Array<{ anio: string; cantidad: number }>;
  };

  moduloOrdenes: {
    porPrioridad: Array<{ prioridad: string; cantidad: number; color: string }>;
    tecnicosProductividad: Array<{ tecnico: string; resueltas: number; activas: number }>;
    cumplimientoSlaPercent: number;
    tiempoPromedioDias: number;
  };

  moduloFuncionarios: {
    porDepartamento: Array<{ departamento: string; cantidad: number; porcentaje: number }>;
    porSucursal: Array<{ sucursal: string; cantidad: number }>;
    equipadosPercent: number;
    promedioEquiposPorPersona: number;
  };

  moduloAsignaciones: {
    enCustodia: number;
    disponiblesAlmacen: number;
    actasGeneradas: number;
    porTipoHardware: Array<{ tipo: string; asignados: number; disponibles: number }>;
  };

  moduloIncidencias: {
    totalIncidencias: number;
    abiertas: number;
    enAnalisis: number;
    escaladasOrden: number;
    resueltas: number;
    criticasUrgentes: number;
    reincidentesCount: number;
    tiempoPrimeraAtencionMinutos: number;
    porSeveridad: Array<{ severidad: string; cantidad: number; color: string }>;
    porCategoria: Array<{ categoria: string; cantidad: number; color: string }>;
    topEquiposFallas: Array<{ etiqueta: string; tipo: string; fallas: number; estado: string }>;
  };

  moduloAgenteArkora: {
    equiposMonitoreados: number;
    coberturaAgentePercent: number;
    cumplimientoPercent: number;
    equiposConAlertas: number;
    nodosTotal: number;
    nodosOnline: number;
    perfilesActivos: number;
    paquetesActivos: number;
    totalInstalacionesPaquetes: number;
    ramPromedioAgenteMb: number;
    porSistemaOperativo: Array<{ sistema: string; cantidad: number; porcentaje: number; color: string }>;
    porRangoRam: Array<{ rango: string; cantidad: number; color: string }>;
    topPaquetes: Array<{ nombre: string; version: string; categoria: string; instalaciones: number }>;
    nodosEstado: Array<{ nombre: string; codigo: string; tipo: string; online: boolean; equipos: number; ramMb: number }>;
  };

  moduloVisitas: {
    totalVisitas: number;
    borradores: number;
    emitidas: number;
    cerradas: number;
    anuladas: number;
    conPdfFirmado: number;
    coberturaAgenciasPercent: number;
    agenciasVisitadas: number;
    equiposIntervenidos: number;
    incidenciasEnCampo: number;
    porAlcance: Array<{ tipo: string; cantidad: number; color: string }>;
    porCategoriaTrabajo: Array<{ categoria: string; cantidad: number; color: string }>;
    porTecnico: Array<{ tecnico: string; total: number; cerradas: number }>;
    topAgenciasVisitadas: Array<{ agencia: string; visitas: number; equipos: number }>;
  };

  moduloBitacora: {
    totalEventos: number;
    enLaboratorio: number;
    prestamosActivos: number;
    prestamosVencidos: number;
    trasvasesPieza: number;
    cambiosRepuesto: number;
    devueltosFinalizados: number;
    porTipoEvento: Array<{ tipo: string; cantidad: number; color: string }>;
    porEstado: Array<{ estado: string; cantidad: number; color: string }>;
    eventosActivosRecientes: Array<{
      codigo: string;
      titulo: string;
      tipo: string;
      estado: string;
      equipo: string;
      fechaRetornoEstimada: string | null;
      vencido: boolean;
    }>;
  };

  moduloAppMovil: {
    dispositivosTotal: number;
    dispositivosActivos: number;
    dispositivosRevocados: number;
    sesionesActivas: number;
    versionActual: string;
    totalDescargas: number;
    adopcionVersionActualPercent: number;
    usuariosMovilesUnicos: number;
    porAndroidVersion: Array<{ version: string; cantidad: number; color: string }>;
    topModelos: Array<{ modelo: string; cantidad: number }>;
    versionesHistorial: Array<{ version: string; descargas: number; activa: boolean; obligatoria: boolean }>;
  };

  moduloInformes: {
    totalEmitidos: number;
    porTipoInforme: Array<{ tipo: string; cantidad: number }>;
    porTecnico: Array<{ tecnico: string; cantidad: number }>;
    coberturaDocumentalPercent: number;
  };

  moduloAgencias: {
    totalSucursales: number;
    totalAgencias: number;
    sedesRanking: Array<{ nombre: string; ciudad: string; equipos: number; fallas: number }>;
  };

  moduloUsuarios: {
    totalUsuarios: number;
    activos: number;
    porRol: Array<{ rol: string; cantidad: number; porcentaje: number }>;
    cargaTrabajoTecnicos: Array<{ nombre: string; ordenes: number }>;
  };

  resumenModulos: {
    totalInformes: number;
    informesPorTipo: Array<{ tipo: string; cantidad: number }>;
    usuariosPorRol: Array<{ rol: string; cantidad: number }>;
    equiposPorSucursal: Array<{ sucursal: string; cantidad: number }>;
    departamentosMasEquipados: Array<{ departamento: string; cantidad: number }>;
  };
}
