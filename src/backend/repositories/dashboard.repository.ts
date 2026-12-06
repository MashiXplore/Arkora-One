// src/backend/repositories/dashboard.repository.ts
// Repositorio de analítica de datos 100% reales para el Master Dashboard de Arkora TI
// Cumple Regla 11.2 de AGENTS.md: Cero cifras inventadas, simuladas o Math.random()

import { prisma } from '@/backend/db/prisma';
import type { DashboardMetrics, TimeRange, DashboardModule } from '@/types/dashboard.types';

export const dashboardRepository = {
  async getMetrics(
    timeRange: TimeRange = '30d',
    customFrom?: string,
    customTo?: string,
    _module: DashboardModule = 'general'
  ): Promise<DashboardMetrics> {
    const now = new Date();
    let startDate: Date | undefined;
    let endDate: Date = now;
    let prevStartDate: Date | undefined;
    let prevEndDate: Date | undefined;

    // Calcular límites temporales del filtro
    if (timeRange === '7d') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      prevEndDate = new Date(startDate.getTime());
      prevStartDate = new Date(prevEndDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === '30d') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      prevEndDate = new Date(startDate.getTime());
      prevStartDate = new Date(prevEndDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeRange === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      prevStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevEndDate = new Date(now.getFullYear(), now.getMonth(), 0);
    } else if (timeRange === 'quarter') {
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      prevEndDate = new Date(startDate.getTime());
      prevStartDate = new Date(prevEndDate.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (timeRange === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
      prevStartDate = new Date(now.getFullYear() - 1, 0, 1);
      prevEndDate = new Date(now.getFullYear() - 1, 11, 31);
    } else if (timeRange === 'custom' && customFrom) {
      startDate = new Date(customFrom);
      if (customTo) endDate = new Date(customTo);
    }

    const dateFilter = startDate ? { gte: startDate, lte: endDate } : undefined;
    const prevDateFilter = prevStartDate && prevEndDate ? { gte: prevStartDate, lte: prevEndDate } : undefined;

    // Consultas reales consolidadas en base de datos
    const [
      totalEquipos,
      operativos,
      enMantenimiento,
      deBaja,
      enDesuso,
      asignados,
      totalFuncionarios,
      funcionariosConEquipo,
      usuariosActivos,
      totalUsuarios,
      ordenesTotal,
      ordenesPrevTotal,
      ordenesActivas,
      ordenesFinalizadas,
      ordenesEntregadas,
      ordenesUrgentes,
      totalInformes,
      tiposEquipoDetalle,
      marcasConConteo,
      ordenesPorServicioRaw,
      ordenesPorPrioridadRaw,
      agenciasDetalle,
      sucursalesConEquipos,
      usuariosPorRolRaw,
      informesPorTipoRaw,
      funcionariosPorAreaRaw,
      todosEquipos,
      ordenesPeriodo,
      incidenciasPeriodo,
      tecnicosConOrdenes,
      sucursalesCount,
      agenciasCount,
    ] = await Promise.all([
      prisma.equipo.count(),
      prisma.equipo.count({ where: { estado_operativo: 'operativo' } }),
      prisma.equipo.count({ where: { estado_operativo: 'en_mantenimiento' } }),
      prisma.equipo.count({ where: { estado_operativo: 'de_baja' } }),
      prisma.equipo.count({ where: { estado_operativo: 'en_desuso' } }),
      prisma.equipo.count({ where: { funcionario_id: { not: null } } }),
      prisma.funcionario.count({ where: { estado: true } }),
      prisma.funcionario.count({ where: { estado: true, equipos: { some: {} } } }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.orden.count({ where: dateFilter ? { fecha: dateFilter } : undefined }),
      prisma.orden.count({ where: prevDateFilter ? { fecha: prevDateFilter } : undefined }),
      prisma.orden.count({
        where: {
          estado: { in: ['creado', 'en_proceso'] },
          ...(dateFilter ? { fecha: dateFilter } : {}),
        },
      }),
      prisma.orden.count({
        where: {
          estado: 'finalizado',
          ...(dateFilter ? { fecha: dateFilter } : {}),
        },
      }),
      prisma.orden.count({
        where: {
          estado: 'entregado',
          ...(dateFilter ? { fecha: dateFilter } : {}),
        },
      }),
      prisma.orden.count({
        where: {
          prioridad: { in: ['urgente', 'alta'] },
          ...(dateFilter ? { fecha: dateFilter } : {}),
        },
      }),
      prisma.informe.count({ where: dateFilter ? { fecha: dateFilter } : undefined }),
      prisma.tipoEquipo.findMany({
        select: {
          id: true,
          nombre: true,
          equipos: {
            select: {
              id: true,
              estado_operativo: true,
              funcionario_id: true,
              marca: { select: { nombre: true } },
            },
          },
        },
      }),
      prisma.marca.findMany({
        select: {
          id: true,
          nombre: true,
          _count: { select: { equipos: true } },
        },
        orderBy: { equipos: { _count: 'desc' } },
        take: 8,
      }),
      prisma.orden.groupBy({
        by: ['tipo_servicio'],
        _count: { id: true },
        where: dateFilter ? { fecha: dateFilter } : undefined,
      }),
      prisma.orden.groupBy({
        by: ['prioridad'],
        _count: { id: true },
        where: dateFilter ? { fecha: dateFilter } : undefined,
      }),
      prisma.agencia.findMany({
        select: {
          id: true,
          nombre: true,
          sucursal: { select: { nombre: true } },
          funcionarios: {
            select: {
              _count: { select: { equipos: true, ordenes: true } },
            },
          },
          _count: {
            select: {
              informes: true,
              funcionarios: true,
            },
          },
        },
      }),
      prisma.sucursal.findMany({
        select: {
          id: true,
          nombre: true,
          agencias: {
            select: {
              _count: {
                select: { funcionarios: true },
              },
            },
          },
        },
      }),
      prisma.role.findMany({
        select: {
          name: true,
          _count: { select: { users: true } },
        },
      }),
      prisma.informe.groupBy({
        by: ['tipo_informe'],
        _count: { id: true },
      }),
      prisma.funcionario.groupBy({
        by: ['departamento_area'],
        _count: { id: true },
        where: { departamento_area: { not: null } },
        orderBy: { _count: { id: 'desc' } },
        take: 6,
      }),
      prisma.equipo.findMany({
        select: {
          numero_etiqueta: true,
          fecha_ingreso: true,
          createdAt: true,
          estado_operativo: true,
          tipo_equipo: { select: { nombre: true } },
          marca: { select: { nombre: true } },
          _count: { select: { ordenes: true, incidencias: true } },
        },
      }),
      prisma.orden.findMany({
        select: {
          id: true,
          fecha: true,
          estado: true,
          tipo_servicio: true,
          prioridad: true,
          createdAt: true,
          updatedAt: true,
          id_tecnico: true,
        },
        where: dateFilter ? { fecha: dateFilter } : undefined,
        orderBy: { fecha: 'asc' },
      }),
      prisma.incidencia.findMany({
        select: {
          id: true,
          categoria: true,
          severidad: true,
          estado: true,
          createdAt: true,
          updatedAt: true,
        },
        where: dateFilter ? { createdAt: dateFilter } : undefined,
      }),
      prisma.user.findMany({
        where: {
          role: { name: { in: ['Técnico', 'tecnico', 'TECNICO', 'Administrador', 'ADMINISTRADOR'] } },
        },
        select: {
          id: true,
          name: true,
          ordenesAsignadas: {
            select: {
              id: true,
              estado: true,
            },
            where: dateFilter ? { fecha: dateFilter } : undefined,
          },
          _count: { select: { ordenesAsignadas: true, informes: true } },
        },
        take: 8,
      }),
      prisma.sucursal.count(),
      prisma.agencia.count(),
    ]);

    // Consultas reales de los nuevos módulos especializados (Agente Arkora, Visitas, Bitácora, App Móvil)
    const [
      telemetrias,
      nodosDistribucion,
      perfilesAgenteActivos,
      paquetesDistribucion,
      visitasPeriodo,
      visitaTrabajosRaw,
      bitacorasPeriodo,
      dispositivosMoviles,
      sesionesMovilesActivas,
      versionesMovil,
    ] = await Promise.all([
      prisma.equipoTelemetria.findMany({
        select: {
          id: true,
          equipo_id: true,
          sistema_operativo: true,
          ram_total_gb: true,
          ram_agente_mb: true,
          cumplimiento_ok: true,
          alertas_json: true,
        },
      }),
      prisma.puntoDistribucion.findMany({
        where: { estado: true },
        select: {
          nombre: true,
          codigo: true,
          tipo: true,
          estado_online: true,
          equipos_conectados: true,
          ram_nodo_mb: true,
        },
        orderBy: { equipos_conectados: 'desc' },
      }),
      prisma.agentePerfil.count({ where: { estado: true } }),
      prisma.paqueteDistribucion.findMany({
        where: { estado: true },
        select: {
          nombre: true,
          version: true,
          categoria: true,
          instalaciones_count: true,
        },
        orderBy: { instalaciones_count: 'desc' },
      }),
      prisma.visitaAgencia.findMany({
        where: dateFilter ? { fecha_visita: dateFilter } : undefined,
        select: {
          id: true,
          estado: true,
          agencia_id: true,
          incluye_mant_hardware: true,
          incluye_act_software: true,
          incluye_revision: true,
          incluye_incidencia: true,
          pdf_firmado_ruta: true,
          agencia: { select: { nombre: true } },
          tecnico: { select: { name: true } },
          _count: { select: { equipos: true, incidencias: true } },
        },
      }),
      prisma.visitaTrabajo.groupBy({
        by: ['categoria'],
        _count: { id: true },
        where: dateFilter ? { visita: { fecha_visita: dateFilter } } : undefined,
      }),
      prisma.bitacoraEvento.findMany({
        where: dateFilter ? { fecha_evento: dateFilter } : undefined,
        select: {
          codigo: true,
          titulo: true,
          tipo_evento: true,
          estado: true,
          fecha_retorno_estimada: true,
          fecha_retorno_real: true,
          equipo: { select: { numero_etiqueta: true } },
        },
        orderBy: { fecha_evento: 'desc' },
      }),
      prisma.dispositivoMovil.findMany({
        select: {
          id: true,
          user_id: true,
          marca_modelo: true,
          android_version: true,
          app_version: true,
          revocado: true,
        },
      }),
      prisma.sesionMovil.count({
        where: {
          revocada_en: null,
          expira_en: { gt: now },
        },
      }),
      prisma.appMovilVersion.findMany({
        select: {
          version_nombre: true,
          version_codigo: true,
          activa: true,
          obligatoria: true,
          descargas: true,
        },
        orderBy: { version_codigo: 'desc' },
      }),
    ]);

    // 1. Cálculos de porcentajes reales (0 cuando no hay datos)
    const disponibles = Math.max(0, totalEquipos - asignados);
    const opPercent = totalEquipos > 0 ? Math.round((operativos / totalEquipos) * 100) : 0;
    const asigPercent = totalEquipos > 0 ? Math.round((asignados / totalEquipos) * 100) : 0;
    const dispPercent = totalEquipos > 0 ? Math.max(0, 100 - asigPercent) : 0;

    // Variación de órdenes vs periodo anterior
    let ordenesChange = 0;
    if (ordenesPrevTotal > 0) {
      ordenesChange = Math.round(((ordenesTotal - ordenesPrevTotal) / ordenesPrevTotal) * 100);
    }

    // Resoluciones y SLA real
    const resueltosTotal = ordenesFinalizadas + ordenesEntregadas;
    const slaPercent = ordenesTotal > 0 ? Math.round((resueltosTotal / ordenesTotal) * 100) : 0;
    const coberturaInformes = resueltosTotal > 0 ? Math.min(100, Math.round((totalInformes / resueltosTotal) * 100)) : 0;

    // MTTR Promedio real en Horas
    let mttrPromedio = 0;
    const ordenesCerradas = ordenesPeriodo.filter(
      (o) => o.estado === 'finalizado' || o.estado === 'entregado'
    );
    if (ordenesCerradas.length > 0) {
      const duraciones = ordenesCerradas.map((o) =>
        Math.max(0.5, (new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60))
      );
      mttrPromedio = Math.round((duraciones.reduce((a, b) => a + b, 0) / duraciones.length) * 10) / 10;
    }

    // Mantenimiento preventivo real
    const countPreventivo =
      ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'mantenimiento_preventivo')?._count.id ?? 0;
    const prevPercent = ordenesTotal > 0 ? Math.round((countPreventivo / ordenesTotal) * 100) : 0;

    // Celeridad de respuesta real (basada en MTTR vs meta de 48h)
    const celeridadPercent =
      ordenesCerradas.length > 0
        ? Math.max(0, Math.min(100, Math.round(100 - (mttrPromedio / 72) * 100)))
        : 0;

    // 2. Tendencia Temporal Real dividida en 4 semanas del periodo
    const rangeStart = startDate ? startDate.getTime() : now.getTime() - 30 * 24 * 60 * 60 * 1000;
    const rangeEnd = endDate.getTime();
    const stepMs = Math.max(1, (rangeEnd - rangeStart) / 4);

    const tendenciaTemporal = [0, 1, 2, 3].map((idx) => {
      const bStart = rangeStart + idx * stepMs;
      const bEnd = idx === 3 ? rangeEnd + 1000 : rangeStart + (idx + 1) * stepMs;

      const ordBucket = ordenesPeriodo.filter((o) => {
        const t = new Date(o.fecha).getTime();
        return t >= bStart && t < bEnd;
      });
      const incBucket = incidenciasPeriodo.filter((inc) => {
        const t = new Date(inc.createdAt).getTime();
        return t >= bStart && t < bEnd;
      });
      const resBucket = ordBucket.filter((o) => o.estado === 'finalizado' || o.estado === 'entregado');

      let bucketMttr = 0;
      if (resBucket.length > 0) {
        const durs = resBucket.map((o) =>
          Math.max(0.5, (new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60))
        );
        bucketMttr = Math.round(durs.reduce((a, b) => a + b, 0) / durs.length);
      }

      return {
        periodo: `Sem ${idx + 1}`,
        incidencias: ordBucket.length + incBucket.length,
        resueltas: resBucket.length + incBucket.filter((i) => i.estado === 'resuelta' || i.estado === 'cerrada').length,
        mttrHoras: bucketMttr,
      };
    });

    // Sparklines basados en datos reales de los periodos
    const sparkOrdenes = tendenciaTemporal.map((t) => t.incidencias);
    const sparkMttr = tendenciaTemporal.map((t) => t.mttrHoras);
    const sparkEquipos = [totalEquipos, totalEquipos, totalEquipos, totalEquipos];

    // 3. Radar de 6 Ejes de Calidad TI (100% calculado)
    const radarMadurez = [
      { eje: 'Disponibilidad Infra', valor: opPercent, meta: 95 },
      { eje: 'Cumplimiento SLA', valor: slaPercent, meta: 90 },
      { eje: 'Cobertura Informes', valor: coberturaInformes, meta: 90 },
      { eje: 'Mantenimiento Prev.', valor: prevPercent, meta: 80 },
      { eje: 'Celeridad Respuesta', valor: celeridadPercent, meta: 85 },
      { eje: 'Tasa Equipamiento', valor: asigPercent, meta: 85 },
    ];

    // 4. Embudo (Funnel) de Ciclo de Vida de Órdenes (100% real)
    const enTaller = ordenesActivas + resueltosTotal;
    const funnelOrdenes = [
      {
        etapa: 'Órdenes Ingresadas',
        cantidad: ordenesTotal,
        porcentaje: ordenesTotal > 0 ? 100 : 0,
      },
      {
        etapa: 'En Taller / Diagnóstico',
        cantidad: enTaller,
        porcentaje: ordenesTotal > 0 ? Math.round((enTaller / ordenesTotal) * 100) : 0,
      },
      {
        etapa: 'Finalizadas con Informe',
        cantidad: resueltosTotal,
        porcentaje: ordenesTotal > 0 ? Math.round((resueltosTotal / ordenesTotal) * 100) : 0,
      },
      {
        etapa: 'Entregadas a Funcionario',
        cantidad: ordenesEntregadas,
        porcentaje: ordenesTotal > 0 ? Math.round((ordenesEntregadas / ordenesTotal) * 100) : 0,
      },
    ];

    // 5. Top Agencias Críticas (100% real desde BD)
    const topAgenciasCriticas = agenciasDetalle
      .map((ag) => {
        const eqCount = ag.funcionarios.reduce((acc, f) => acc + f._count.equipos, 0);
        const ordCount = ag.funcionarios.reduce((acc, f) => acc + f._count.ordenes, 0);
        const incCount = ag._count.informes + ordCount;
        const tasaFallaPercent = eqCount > 0 ? Math.min(100, Math.round((incCount / eqCount) * 100)) : 0;
        return {
          id: ag.id,
          nombre: ag.nombre,
          sucursal: ag.sucursal?.nombre || 'Central',
          totalIncidencias: incCount,
          equiposInstalados: eqCount,
          tasaFallaPercent,
        };
      })
      .sort((a, b) => b.totalIncidencias - a.totalIncidencias)
      .slice(0, 8);

    // 6. Equipos por Tipo y Estado Operativo (100% real desde relación prisma)
    const equiposPorTipoEstado = tiposEquipoDetalle.map((t) => {
      const tOp = t.equipos.filter((e) => e.estado_operativo === 'operativo').length;
      const tMant = t.equipos.filter((e) => e.estado_operativo === 'en_mantenimiento').length;
      const tBaj = t.equipos.filter(
        (e) => e.estado_operativo === 'de_baja' || e.estado_operativo === 'en_desuso'
      ).length;
      return {
        tipo: t.nombre,
        operativo: tOp,
        mantenimiento: tMant,
        baja: tBaj,
        total: t.equipos.length,
      };
    });

    // 7. Heatmap: Días vs Horas Pico (100% calculado de fechas reales de órdenes e incidencias)
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
    const horas = [8, 10, 12, 14, 16, 18];
    const eventosFechas: Date[] = [
      ...ordenesPeriodo.map((o) => new Date(o.createdAt)),
      ...incidenciasPeriodo.map((i) => new Date(i.createdAt)),
    ];

    const rawCells: { dia: string; diaNum: number; hora: string; horaNum: number; cantidad: number }[] = [];
    let maxCellCount = 1;

    for (let d = 0; d < dias.length; d++) {
      const targetDay = d + 1; // 1 = Lunes .. 5 = Viernes
      for (let h = 0; h < horas.length; h++) {
        const hourStart = horas[h];
        const hourEnd = h < horas.length - 1 ? horas[h + 1] : 24;
        const count = eventosFechas.filter((dt) => {
          const day = dt.getDay();
          const hr = dt.getHours();
          return day === targetDay && hr >= hourStart && hr < hourEnd;
        }).length;
        if (count > maxCellCount) maxCellCount = count;
        rawCells.push({
          dia: dias[d],
          diaNum: targetDay,
          hora: `${hourStart}:00`,
          horaNum: hourStart,
          cantidad: count,
        });
      }
    }

    const heatmapIncidencias = rawCells.map((cell) => ({
      ...cell,
      intensidad: maxCellCount > 0 ? Math.min(1, cell.cantidad / maxCellCount) : 0,
    }));

    // 8. Treemap de Inventario (100% real agrupando marcas por cada tipo de equipo)
    const treemapInventario = tiposEquipoDetalle.map((t) => {
      const count = t.equipos.length;
      const pct = totalEquipos > 0 ? Math.round((count / totalEquipos) * 100) : 0;
      const brandMap = new Map<string, number>();
      for (const eq of t.equipos) {
        const bName = eq.marca?.nombre || 'Genérico';
        brandMap.set(bName, (brandMap.get(bName) ?? 0) + 1);
      }
      const marcasList = Array.from(brandMap.entries())
        .map(([nombre, cantidad]) => ({ nombre, cantidad }))
        .sort((a, b) => b.cantidad - a.cantidad)
        .slice(0, 4);

      return {
        nombre: t.nombre,
        cantidad: count,
        porcentaje: pct,
        marcas: marcasList,
      };
    });

    // 9. Scatter Plot: Antigüedad vs Fallas (100% real desde todosEquipos)
    const scatterAntiguedadFallas = todosEquipos.slice(0, 30).map((eq) => {
      const baseDate = eq.fecha_ingreso ? new Date(eq.fecha_ingreso) : new Date(eq.createdAt);
      const diffAnios = Math.max(
        0.1,
        Math.round(((now.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)) * 10) / 10
      );
      return {
        etiqueta: eq.numero_etiqueta,
        tipo: eq.tipo_equipo.nombre,
        antiguedadAnios: diffAnios,
        cantidadFallas: eq._count.ordenes + eq._count.incidencias,
        estado: eq.estado_operativo,
      };
    });

    // 10. Órdenes por Tipo de Servicio (100% real)
    const ordenesPorServicio = [
      {
        nombre: 'Reparación',
        cantidad: ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'reparacion')?._count.id ?? 0,
        color: '#3b82f6',
      },
      {
        nombre: 'Mant. Preventivo',
        cantidad: ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'mantenimiento_preventivo')?._count.id ?? 0,
        color: '#10b981',
      },
      {
        nombre: 'Mant. Correctivo',
        cantidad: ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'mantenimiento_correctivo')?._count.id ?? 0,
        color: '#f59e0b',
      },
      {
        nombre: 'Diagnóstico',
        cantidad: ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'diagnostico')?._count.id ?? 0,
        color: '#8b5cf6',
      },
      {
        nombre: 'Instalación',
        cantidad: ordenesPorServicioRaw.find((s) => s.tipo_servicio === 'instalacion')?._count.id ?? 0,
        color: '#06b6d4',
      },
    ];

    // 11. Métricas reales de Equipos (Antigüedad media real e ingresos por año reales)
    let antiguedadMedia = 0;
    if (todosEquipos.length > 0) {
      const sumaAnios = todosEquipos.reduce((acc, e) => {
        const dt = e.fecha_ingreso ? new Date(e.fecha_ingreso) : new Date(e.createdAt);
        return acc + Math.max(0, (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
      }, 0);
      antiguedadMedia = Math.round((sumaAnios / todosEquipos.length) * 10) / 10;
    }

    const obsoletosCount = todosEquipos.filter((e) => {
      if (!e.fecha_ingreso) return false;
      return now.getTime() - new Date(e.fecha_ingreso).getTime() > 4 * 365.25 * 24 * 60 * 60 * 1000;
    }).length;

    const yearMap = new Map<string, number>();
    const currentYear = now.getFullYear();
    for (let y = currentYear - 4; y <= currentYear; y++) {
      yearMap.set(String(y), 0);
    }
    for (const eq of todosEquipos) {
      const dt = eq.fecha_ingreso ? new Date(eq.fecha_ingreso) : new Date(eq.createdAt);
      const yr = String(dt.getFullYear());
      yearMap.set(yr, (yearMap.get(yr) ?? 0) + 1);
    }

    const moduloEquipos = {
      antiguedadPromedioAnios: antiguedadMedia,
      obsoletosMayor4Anios: obsoletosCount,
      marcasParticipacion: marcasConConteo.map((m) => ({
        nombre: m.nombre,
        cantidad: m._count.equipos,
        porcentaje: totalEquipos > 0 ? Math.round((m._count.equipos / totalEquipos) * 100) : 0,
      })),
      ingresosPorAnio: Array.from(yearMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([anio, cantidad]) => ({ anio, cantidad })),
    };

    // 12. Métricas reales de Órdenes
    const moduloOrdenes = {
      porPrioridad: [
        {
          prioridad: 'Urgente',
          cantidad: ordenesPorPrioridadRaw.find((p) => p.prioridad === 'urgente')?._count.id ?? 0,
          color: '#f43f5e',
        },
        {
          prioridad: 'Alta',
          cantidad: ordenesPorPrioridadRaw.find((p) => p.prioridad === 'alta')?._count.id ?? 0,
          color: '#f59e0b',
        },
        {
          prioridad: 'Media',
          cantidad: ordenesPorPrioridadRaw.find((p) => p.prioridad === 'media')?._count.id ?? 0,
          color: '#3b82f6',
        },
        {
          prioridad: 'Baja',
          cantidad: ordenesPorPrioridadRaw.find((p) => p.prioridad === 'baja')?._count.id ?? 0,
          color: '#10b981',
        },
      ],
      tecnicosProductividad: tecnicosConOrdenes.map((t) => {
        const resCount = t.ordenesAsignadas.filter(
          (o) => o.estado === 'finalizado' || o.estado === 'entregado'
        ).length;
        const actCount = t.ordenesAsignadas.filter(
          (o) => o.estado === 'creado' || o.estado === 'en_proceso'
        ).length;
        return {
          tecnico: t.name,
          resueltas: resCount,
          activas: actCount,
        };
      }),
      cumplimientoSlaPercent: slaPercent,
      tiempoPromedioDias: Math.round((mttrPromedio / 24) * 10) / 10,
    };

    // 13. Métricas reales de Funcionarios
    const moduloFuncionarios = {
      porDepartamento: funcionariosPorAreaRaw.map((f) => ({
        departamento: f.departamento_area || 'General',
        cantidad: f._count.id,
        porcentaje: totalFuncionarios > 0 ? Math.round((f._count.id / totalFuncionarios) * 100) : 0,
      })),
      porSucursal: sucursalesConEquipos.map((s) => ({
        sucursal: s.nombre,
        cantidad: s.agencias.reduce((acc, a) => acc + a._count.funcionarios, 0),
      })),
      equipadosPercent: totalFuncionarios > 0 ? Math.round((funcionariosConEquipo / totalFuncionarios) * 100) : 0,
      promedioEquiposPorPersona:
        totalFuncionarios > 0 ? Math.round((asignados / totalFuncionarios) * 10) / 10 : 0,
    };

    // 14. Métricas reales de Asignaciones
    const moduloAsignaciones = {
      enCustodia: asignados,
      disponiblesAlmacen: disponibles,
      actasGeneradas: totalInformes,
      porTipoHardware: tiposEquipoDetalle.map((t) => {
        const asig = t.equipos.filter((e) => e.funcionario_id !== null).length;
        const disp = t.equipos.length - asig;
        return {
          tipo: t.nombre,
          asignados: asig,
          disponibles: disp,
        };
      }),
    };

    // 15. Métricas reales de Incidencias
    const equiposConFallasOrdenados = [...todosEquipos]
      .map((e) => ({
        etiqueta: e.numero_etiqueta,
        tipo: e.tipo_equipo.nombre,
        fallas: e._count.ordenes + e._count.incidencias,
        estado: e.estado_operativo,
      }))
      .sort((a, b) => b.fallas - a.fallas);

    const reincidentesReal = equiposConFallasOrdenados.filter((e) => e.fallas >= 2).length;

    let tiempoPrimeraAtencionMin = 0;
    if (incidenciasPeriodo.length > 0) {
      const mins = incidenciasPeriodo.map((i) =>
        Math.max(1, Math.round((new Date(i.updatedAt).getTime() - new Date(i.createdAt).getTime()) / (1000 * 60)))
      );
      tiempoPrimeraAtencionMin = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
    }

    const moduloIncidencias = {
      totalIncidencias: incidenciasPeriodo.length,
      abiertas: incidenciasPeriodo.filter((i) => i.estado === 'abierta').length,
      enAnalisis: incidenciasPeriodo.filter((i) => i.estado === 'en_analisis').length,
      escaladasOrden: incidenciasPeriodo.filter((i) => i.estado === 'escalada_orden').length,
      resueltas: incidenciasPeriodo.filter((i) => i.estado === 'resuelta' || i.estado === 'cerrada').length,
      criticasUrgentes:
        incidenciasPeriodo.filter((i) => i.severidad === 'critica' || i.severidad === 'alta').length +
        ordenesUrgentes,
      reincidentesCount: reincidentesReal,
      tiempoPrimeraAtencionMinutos: tiempoPrimeraAtencionMin,
      porSeveridad: [
        {
          severidad: 'Crítica',
          cantidad: incidenciasPeriodo.filter((i) => i.severidad === 'critica').length,
          color: '#ba1a1a',
        },
        {
          severidad: 'Alta',
          cantidad: incidenciasPeriodo.filter((i) => i.severidad === 'alta').length,
          color: '#d83b01',
        },
        {
          severidad: 'Media',
          cantidad: incidenciasPeriodo.filter((i) => i.severidad === 'media').length,
          color: '#0078d4',
        },
        {
          severidad: 'Baja',
          cantidad: incidenciasPeriodo.filter((i) => i.severidad === 'baja').length,
          color: '#107c10',
        },
      ],
      porCategoria: [
        {
          categoria: 'Hardware',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'hardware').length,
          color: '#0078d4',
        },
        {
          categoria: 'Software',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'software').length,
          color: '#8764b8',
        },
        {
          categoria: 'Red',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'red').length,
          color: '#06b6d4',
        },
        {
          categoria: 'Periférico',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'periferico').length,
          color: '#d83b01',
        },
        {
          categoria: 'Usuario',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'usuario').length,
          color: '#107c10',
        },
        {
          categoria: 'Otro',
          cantidad: incidenciasPeriodo.filter((i) => i.categoria === 'otro').length,
          color: '#64748b',
        },
      ],
      topEquiposFallas: equiposConFallasOrdenados.slice(0, 5),
    };

    // 15b. Métricas reales de Agente Arkora (Telemetría, Nodos, Paquetes)
    const equiposMonitoreados = telemetrias.length;
    const coberturaAgentePercent =
      totalEquipos > 0 ? Math.min(100, Math.round((equiposMonitoreados / totalEquipos) * 100)) : 0;
    const telemetriasOk = telemetrias.filter((t) => t.cumplimiento_ok).length;
    const cumplimientoPercent =
      equiposMonitoreados > 0 ? Math.round((telemetriasOk / equiposMonitoreados) * 100) : 0;
    const equiposConAlertas = telemetrias.filter((t) => {
      if (!t.cumplimiento_ok) return true;
      if (!t.alertas_json) return false;
      try {
        const parsed = JSON.parse(t.alertas_json);
        return Array.isArray(parsed) && parsed.length > 0;
      } catch {
        return false;
      }
    }).length;
    const ramPromedioAgenteMb =
      equiposMonitoreados > 0
        ? Math.round((telemetrias.reduce((acc, t) => acc + (t.ram_agente_mb || 0), 0) / equiposMonitoreados) * 10) / 10
        : 0;

    const soMap = new Map<string, number>();
    for (const t of telemetrias) {
      const rawSo = (t.sistema_operativo || 'Desconocido').trim();
      let label = rawSo;
      if (/windows 11/i.test(rawSo)) label = 'Windows 11';
      else if (/windows 10/i.test(rawSo)) label = 'Windows 10';
      else if (/windows server/i.test(rawSo)) label = 'Windows Server';
      else if (/linux|ubuntu|debian/i.test(rawSo)) label = 'Linux';
      else if (rawSo.length > 24) label = rawSo.slice(0, 24);
      soMap.set(label, (soMap.get(label) ?? 0) + 1);
    }
    const soColors = ['#0078d4', '#107c10', '#8764b8', '#d83b01', '#06b6d4', '#ec4899'];
    const porSistemaOperativo = Array.from(soMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([sistema, cantidad], idx) => ({
        sistema,
        cantidad,
        porcentaje: equiposMonitoreados > 0 ? Math.round((cantidad / equiposMonitoreados) * 100) : 0,
        color: soColors[idx % soColors.length],
      }));

    const porRangoRam = [
      {
        rango: '≤ 4 GB',
        cantidad: telemetrias.filter((t) => t.ram_total_gb <= 4).length,
        color: '#ba1a1a',
      },
      {
        rango: '8 GB',
        cantidad: telemetrias.filter((t) => t.ram_total_gb > 4 && t.ram_total_gb <= 8).length,
        color: '#d83b01',
      },
      {
        rango: '16 GB',
        cantidad: telemetrias.filter((t) => t.ram_total_gb > 8 && t.ram_total_gb <= 16).length,
        color: '#0078d4',
      },
      {
        rango: '≥ 32 GB',
        cantidad: telemetrias.filter((t) => t.ram_total_gb > 16).length,
        color: '#107c10',
      },
    ];

    const moduloAgenteArkora = {
      equiposMonitoreados,
      coberturaAgentePercent,
      cumplimientoPercent,
      equiposConAlertas,
      nodosTotal: nodosDistribucion.length,
      nodosOnline: nodosDistribucion.filter((n) => n.estado_online).length,
      perfilesActivos: perfilesAgenteActivos,
      paquetesActivos: paquetesDistribucion.length,
      totalInstalacionesPaquetes: paquetesDistribucion.reduce((acc, p) => acc + p.instalaciones_count, 0),
      ramPromedioAgenteMb,
      porSistemaOperativo,
      porRangoRam,
      topPaquetes: paquetesDistribucion.slice(0, 6).map((p) => ({
        nombre: p.nombre,
        version: p.version,
        categoria: p.categoria,
        instalaciones: p.instalaciones_count,
      })),
      nodosEstado: nodosDistribucion.slice(0, 6).map((n) => ({
        nombre: n.nombre,
        codigo: n.codigo,
        tipo: n.tipo,
        online: n.estado_online,
        equipos: n.equipos_conectados,
        ramMb: Math.round(n.ram_nodo_mb * 10) / 10,
      })),
    };

    // 15c. Métricas reales de Visitas a Agencias
    const totalVisitas = visitasPeriodo.length;
    const visitasBorrador = visitasPeriodo.filter((v) => v.estado === 'borrador').length;
    const visitasEmitidas = visitasPeriodo.filter((v) => v.estado === 'emitido').length;
    const visitasCerradas = visitasPeriodo.filter((v) => v.estado === 'cerrado').length;
    const visitasAnuladas = visitasPeriodo.filter((v) => v.estado === 'anulado').length;
    const visitasConPdf = visitasPeriodo.filter((v) => Boolean(v.pdf_firmado_ruta)).length;
    const agenciasVisitadasSet = new Set(visitasPeriodo.map((v) => v.agencia_id));
    const coberturaAgenciasPercent =
      agenciasCount > 0 ? Math.min(100, Math.round((agenciasVisitadasSet.size / agenciasCount) * 100)) : 0;
    const equiposIntervenidosVisitas = visitasPeriodo.reduce((acc, v) => acc + v._count.equipos, 0);
    const incidenciasEnCampoVisitas = visitasPeriodo.reduce((acc, v) => acc + v._count.incidencias, 0);

    const visitaTecnicoMap = new Map<string, { total: number; cerradas: number }>();
    const visitaAgenciaMap = new Map<string, { visitas: number; equipos: number }>();
    for (const v of visitasPeriodo) {
      const tecName = v.tecnico?.name || 'Técnico';
      const prevTec = visitaTecnicoMap.get(tecName) ?? { total: 0, cerradas: 0 };
      prevTec.total += 1;
      if (v.estado === 'cerrado') prevTec.cerradas += 1;
      visitaTecnicoMap.set(tecName, prevTec);

      const agName = v.agencia?.nombre || 'Agencia';
      const prevAg = visitaAgenciaMap.get(agName) ?? { visitas: 0, equipos: 0 };
      prevAg.visitas += 1;
      prevAg.equipos += v._count.equipos;
      visitaAgenciaMap.set(agName, prevAg);
    }

    const moduloVisitas = {
      totalVisitas,
      borradores: visitasBorrador,
      emitidas: visitasEmitidas,
      cerradas: visitasCerradas,
      anuladas: visitasAnuladas,
      conPdfFirmado: visitasConPdf,
      coberturaAgenciasPercent,
      agenciasVisitadas: agenciasVisitadasSet.size,
      equiposIntervenidos: equiposIntervenidosVisitas,
      incidenciasEnCampo: incidenciasEnCampoVisitas,
      porAlcance: [
        {
          tipo: 'Mant. Hardware',
          cantidad: visitasPeriodo.filter((v) => v.incluye_mant_hardware).length,
          color: '#0078d4',
        },
        {
          tipo: 'Act. Software',
          cantidad: visitasPeriodo.filter((v) => v.incluye_act_software).length,
          color: '#8764b8',
        },
        {
          tipo: 'Revisión General',
          cantidad: visitasPeriodo.filter((v) => v.incluye_revision).length,
          color: '#107c10',
        },
        {
          tipo: 'Atención Incidencia',
          cantidad: visitasPeriodo.filter((v) => v.incluye_incidencia).length,
          color: '#d83b01',
        },
      ],
      porCategoriaTrabajo: [
        {
          categoria: 'Hardware',
          cantidad: visitaTrabajosRaw.find((w) => w.categoria === 'hardware')?._count.id ?? 0,
          color: '#0078d4',
        },
        {
          categoria: 'Software',
          cantidad: visitaTrabajosRaw.find((w) => w.categoria === 'software')?._count.id ?? 0,
          color: '#8764b8',
        },
        {
          categoria: 'General',
          cantidad: visitaTrabajosRaw.find((w) => w.categoria === 'general')?._count.id ?? 0,
          color: '#107c10',
        },
      ],
      porTecnico: Array.from(visitaTecnicoMap.entries())
        .map(([tecnico, stats]) => ({ tecnico, ...stats }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6),
      topAgenciasVisitadas: Array.from(visitaAgenciaMap.entries())
        .map(([agencia, stats]) => ({ agencia, ...stats }))
        .sort((a, b) => b.visitas - a.visitas)
        .slice(0, 6),
    };

    // 15d. Métricas reales de Bitácora Operativa
    const enLaboratorioCount = bitacorasPeriodo.filter((b) => b.estado === 'en_laboratorio').length;
    const prestamosActivosCount = bitacorasPeriodo.filter((b) => b.estado === 'prestado').length;
    const prestamosVencidosCount = bitacorasPeriodo.filter(
      (b) =>
        b.estado === 'prestado' &&
        b.fecha_retorno_estimada !== null &&
        b.fecha_retorno_real === null &&
        new Date(b.fecha_retorno_estimada).getTime() < now.getTime()
    ).length;

    const moduloBitacora = {
      totalEventos: bitacorasPeriodo.length,
      enLaboratorio: enLaboratorioCount,
      prestamosActivos: prestamosActivosCount,
      prestamosVencidos: prestamosVencidosCount,
      trasvasesPieza: bitacorasPeriodo.filter((b) => b.tipo_evento === 'trasvase_pieza').length,
      cambiosRepuesto: bitacorasPeriodo.filter((b) => b.tipo_evento === 'cambio_repuesto').length,
      devueltosFinalizados: bitacorasPeriodo.filter(
        (b) => b.estado === 'devuelto' || b.estado === 'finalizado'
      ).length,
      porTipoEvento: [
        {
          tipo: 'Recepción Técnico',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'recepcion_tecnico').length,
          color: '#0078d4',
        },
        {
          tipo: 'Laboratorio',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'laboratorio').length,
          color: '#d83b01',
        },
        {
          tipo: 'Préstamo',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'prestamo').length,
          color: '#8764b8',
        },
        {
          tipo: 'Trasvase Pieza',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'trasvase_pieza').length,
          color: '#06b6d4',
        },
        {
          tipo: 'Cambio Repuesto',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'cambio_repuesto').length,
          color: '#107c10',
        },
        {
          tipo: 'Observación',
          cantidad: bitacorasPeriodo.filter((b) => b.tipo_evento === 'observacion').length,
          color: '#64748b',
        },
      ],
      porEstado: [
        {
          estado: 'Activo',
          cantidad: bitacorasPeriodo.filter((b) => b.estado === 'activo').length,
          color: '#0078d4',
        },
        {
          estado: 'En Laboratorio',
          cantidad: enLaboratorioCount,
          color: '#d83b01',
        },
        {
          estado: 'Prestado',
          cantidad: prestamosActivosCount,
          color: '#8764b8',
        },
        {
          estado: 'Devuelto',
          cantidad: bitacorasPeriodo.filter((b) => b.estado === 'devuelto').length,
          color: '#06b6d4',
        },
        {
          estado: 'Finalizado',
          cantidad: bitacorasPeriodo.filter((b) => b.estado === 'finalizado').length,
          color: '#107c10',
        },
      ],
      eventosActivosRecientes: bitacorasPeriodo
        .filter((b) => b.estado === 'prestado' || b.estado === 'en_laboratorio' || b.estado === 'activo')
        .slice(0, 6)
        .map((b) => {
          const vencido =
            b.estado === 'prestado' &&
            b.fecha_retorno_estimada !== null &&
            b.fecha_retorno_real === null &&
            new Date(b.fecha_retorno_estimada).getTime() < now.getTime();
          return {
            codigo: b.codigo,
            titulo: b.titulo,
            tipo: b.tipo_evento,
            estado: b.estado,
            equipo: b.equipo?.numero_etiqueta || 'N/A',
            fechaRetornoEstimada: b.fecha_retorno_estimada
              ? new Date(b.fecha_retorno_estimada).toISOString().split('T')[0]
              : null,
            vencido,
          };
        }),
    };

    // 15e. Métricas reales de App Móvil
    const dispActivos = dispositivosMoviles.filter((d) => !d.revocado);
    const dispRevocados = dispositivosMoviles.filter((d) => d.revocado).length;
    const versionActivaObj = versionesMovil.find((v) => v.activa) || versionesMovil[0];
    const versionActual = versionActivaObj?.version_nombre || 'Sin versión';
    const totalDescargasApk = versionesMovil.reduce((acc, v) => acc + v.descargas, 0);
    const dispEnVersionActual = dispActivos.filter(
      (d) => d.app_version && versionActivaObj && d.app_version === versionActivaObj.version_nombre
    ).length;
    const adopcionVersionActualPercent =
      dispActivos.length > 0 ? Math.round((dispEnVersionActual / dispActivos.length) * 100) : 0;
    const usuariosMovilesUnicos = new Set(dispActivos.map((d) => d.user_id)).size;

    const androidMap = new Map<string, number>();
    const modeloMap = new Map<string, number>();
    for (const d of dispActivos) {
      const av = d.android_version ? `Android ${d.android_version.replace(/^android\s*/i, '')}` : 'Desconocido';
      androidMap.set(av, (androidMap.get(av) ?? 0) + 1);
      const mod = (d.marca_modelo || 'Genérico').trim();
      modeloMap.set(mod, (modeloMap.get(mod) ?? 0) + 1);
    }
    const androidColors = ['#107c10', '#0078d4', '#8764b8', '#d83b01', '#06b6d4'];

    const moduloAppMovil = {
      dispositivosTotal: dispositivosMoviles.length,
      dispositivosActivos: dispActivos.length,
      dispositivosRevocados: dispRevocados,
      sesionesActivas: sesionesMovilesActivas,
      versionActual,
      totalDescargas: totalDescargasApk,
      adopcionVersionActualPercent,
      usuariosMovilesUnicos,
      porAndroidVersion: Array.from(androidMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([version, cantidad], idx) => ({
          version,
          cantidad,
          color: androidColors[idx % androidColors.length],
        })),
      topModelos: Array.from(modeloMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([modelo, cantidad]) => ({ modelo, cantidad })),
      versionesHistorial: versionesMovil.slice(0, 6).map((v) => ({
        version: v.version_nombre,
        descargas: v.descargas,
        activa: v.activa,
        obligatoria: v.obligatoria,
      })),
    };

    // 16. Métricas reales de Informes
    const moduloInformes = {
      totalEmitidos: totalInformes,
      porTipoInforme: informesPorTipoRaw.map((i) => ({ tipo: i.tipo_informe, cantidad: i._count.id })),
      porTecnico: tecnicosConOrdenes.map((t) => ({ tecnico: t.name, cantidad: t._count.informes })),
      coberturaDocumentalPercent: coberturaInformes,
    };

    // 17. Métricas reales de Agencias
    const moduloAgencias = {
      totalSucursales: sucursalesCount,
      totalAgencias: agenciasCount,
      sedesRanking: topAgenciasCriticas.map((a) => ({
        nombre: a.nombre,
        ciudad: a.sucursal,
        equipos: a.equiposInstalados,
        fallas: a.totalIncidencias,
      })),
    };

    // 18. Métricas reales de Usuarios
    const moduloUsuarios = {
      totalUsuarios,
      activos: usuariosActivos,
      porRol: usuariosPorRolRaw.map((r) => ({
        rol: r.name,
        cantidad: r._count.users,
        porcentaje: totalUsuarios > 0 ? Math.round((r._count.users / totalUsuarios) * 100) : 0,
      })),
      cargaTrabajoTecnicos: tecnicosConOrdenes.map((t) => ({
        nombre: t.name,
        ordenes: t._count.ordenesAsignadas,
      })),
    };

    return {
      kpis: {
        totalEquipos: {
          value: totalEquipos,
          changePercent: 0,
          trend: 'neutral',
          sparkline: sparkEquipos,
        },
        disponibilidadSLA: {
          value: `${opPercent}%`,
          changePercent: 0,
          trend: opPercent >= 90 ? 'up' : 'neutral',
          sparkline: [opPercent, opPercent, opPercent, opPercent],
        },
        ordenesActivas: {
          value: ordenesActivas,
          changePercent: ordenesChange,
          trend: ordenesChange <= 0 ? 'down' : 'up',
          sparkline: sparkOrdenes,
        },
        mttrPromedioHoras: {
          value: `${mttrPromedio}h`,
          changePercent: 0,
          trend: 'neutral',
          sparkline: sparkMttr,
        },
        tasaAsignacion: {
          value: `${asigPercent}%`,
          changePercent: 0,
          trend: 'neutral',
          sparkline: [asigPercent, asigPercent, asigPercent, asigPercent],
        },
        coberturaInformes: {
          value: `${coberturaInformes}%`,
          changePercent: 0,
          trend: 'neutral',
          sparkline: [coberturaInformes, coberturaInformes, coberturaInformes, coberturaInformes],
        },
        totalFuncionarios: {
          value: totalFuncionarios,
          changePercent: 0,
          trend: 'neutral',
          sparkline: [totalFuncionarios, totalFuncionarios, totalFuncionarios, totalFuncionarios],
        },
        usuariosActivos: {
          value: usuariosActivos,
          changePercent: 0,
          trend: 'neutral',
          sparkline: [usuariosActivos, usuariosActivos, usuariosActivos, usuariosActivos],
        },
      },
      saludParque: {
        total: totalEquipos,
        operativo: operativos,
        enMantenimiento,
        deBaja,
        enDesuso,
        operativoPercent: opPercent,
        mantenimientoPercent: totalEquipos > 0 ? Math.round((enMantenimiento / totalEquipos) * 100) : 0,
        bajaPercent: totalEquipos > 0 ? Math.round((deBaja / totalEquipos) * 100) : 0,
        desusoPercent: totalEquipos > 0 ? Math.round((enDesuso / totalEquipos) * 100) : 0,
      },
      asignacionStock: {
        totalEquipos,
        asignados,
        disponibles,
        asignadosPercent: asigPercent,
        disponiblesPercent: dispPercent,
        funcionariosTotal: totalFuncionarios,
        funcionariosEquipados: funcionariosConEquipo,
      },
      disponibilidadSlaGauge: {
        actualPercent: opPercent,
        metaPercent: 95,
        zonaCritica: 75,
        zonaAlerta: 90,
        zonaOptima: 100,
      },
      metaPreventivoBullet: {
        actual: countPreventivo,
        meta: Math.max(10, Math.round(totalEquipos * 0.5)),
        rangoDeficiente: Math.max(5, Math.round(totalEquipos * 0.25)),
        rangoAceptable: Math.max(8, Math.round(totalEquipos * 0.4)),
        rangoExcelente: Math.max(12, Math.round(totalEquipos * 0.6)),
      },
      radarMadurez,
      tendenciaTemporal,
      funnelOrdenes,
      ordenesPorServicio,
      topAgenciasCriticas,
      equiposPorTipoEstado,
      heatmapIncidencias,
      treemapInventario,
      scatterAntiguedadFallas,
      moduloEquipos,
      moduloOrdenes,
      moduloFuncionarios,
      moduloAsignaciones,
      moduloIncidencias,
      moduloAgenteArkora,
      moduloVisitas,
      moduloBitacora,
      moduloAppMovil,
      moduloInformes,
      moduloAgencias,
      moduloUsuarios,
      resumenModulos: {
        totalInformes,
        informesPorTipo: informesPorTipoRaw.map((i) => ({ tipo: i.tipo_informe, cantidad: i._count.id })),
        usuariosPorRol: usuariosPorRolRaw.map((u) => ({ rol: u.name, cantidad: u._count.users })),
        equiposPorSucursal: sucursalesConEquipos.map((s) => ({
          sucursal: s.nombre,
          cantidad: s.agencias.reduce((acc, a) => acc + a._count.funcionarios, 0),
        })),
        departamentosMasEquipados: funcionariosPorAreaRaw.map((f) => ({
          departamento: f.departamento_area || 'General',
          cantidad: f._count.id,
        })),
      },
    };
  },
};
