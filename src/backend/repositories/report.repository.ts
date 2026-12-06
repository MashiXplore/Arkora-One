// src/backend/repositories/report.repository.ts
// Repositorio de consultas analíticas y generación de datos para reportes de Arkora TI
// Skill: api-design-principles, typescript-pro

import { prisma } from '@/backend/db/prisma';
import type { GetReportQueryInput } from '@/backend/validators/report.validator';
import type { ReportResult, ReportMetricsData, ReportSummaryKpi } from '@/types/report.types';
import type { Prisma } from '@prisma/client';

export const reportRepository = {
  /**
   * Obtiene métricas globales consolidadas para el módulo de reportes
   */
  async getMetrics(): Promise<ReportMetricsData> {
    const [
      totalEquipos,
      operativos,
      mantenimiento,
      deBaja,
      asignados,
      disponibles,
      totalOrdenes,
      ordenesFinalizadas,
      totalInformes,
      totalFuncionarios,
    ] = await Promise.all([
      prisma.equipo.count(),
      prisma.equipo.count({ where: { estado_operativo: 'operativo' } }),
      prisma.equipo.count({ where: { estado_operativo: 'en_mantenimiento' } }),
      prisma.equipo.count({ where: { estado_operativo: 'de_baja' } }),
      prisma.equipo.count({ where: { funcionario_id: { not: null } } }),
      prisma.equipo.count({ where: { funcionario_id: null } }),
      prisma.orden.count(),
      prisma.orden.count({ where: { estado: { in: ['finalizado', 'entregado'] } } }),
      prisma.informe.count(),
      prisma.funcionario.count({ where: { estado: true } }),
    ]);

    const tasaOperatividad = totalEquipos > 0 ? Math.round((operativos / totalEquipos) * 100) : 0;
    const tasaAsignacion = totalEquipos > 0 ? Math.round((asignados / totalEquipos) * 100) : 0;
    const cumplimientoSLA =
      totalOrdenes > 0 ? Math.round((ordenesFinalizadas / totalOrdenes) * 100) : 0;

    return {
      totalEquipos,
      equiposOperativos: operativos,
      equiposEnMantenimiento: mantenimiento,
      equiposDeBaja: deBaja,
      tasaOperatividad,
      totalAsignados: asignados,
      totalEnStock: disponibles,
      tasaAsignacion,
      totalOrdenes,
      ordenesFinalizadas,
      cumplimientoSLA,
      totalInformes,
      totalFuncionarios,
    };
  },

  /**
   * Genera los datos detallados del reporte según el tipo y los filtros solicitados
   */
  async generateReport(params: GetReportQueryInput): Promise<ReportResult> {
    const {
      type,
      dateFrom,
      dateTo,
      sucursalId,
      agenciaId,
      tipoEquipoId,
      marcaId,
      estadoOperativo,
      estadoOrden,
      tipoServicio,
      prioridad,
      tecnicoId,
      funcionarioId,
      search,
      page = 1,
      pageSize = 50,
    } = params;

    const skip = (page - 1) * pageSize;
    const nowIso = new Date().toISOString();

    switch (type) {
      // ─────────────────────────────────────────────────────────────────
      // 1. INVENTARIO GENERAL
      // ─────────────────────────────────────────────────────────────────
      case 'inventario_general': {
        const where: Prisma.EquipoWhereInput = {};

        if (tipoEquipoId) where.tipo_equipo_id = tipoEquipoId;
        if (marcaId) where.marca_id = marcaId;
        if (estadoOperativo) where.estado_operativo = estadoOperativo;

        if (agenciaId || sucursalId || funcionarioId) {
          where.funcionario = {
            ...(funcionarioId ? { id: funcionarioId } : {}),
            ...(agenciaId ? { agenciaId } : {}),
            ...(sucursalId ? { agencia: { sucursalId } } : {}),
          };
        }

        if (dateFrom || dateTo) {
          where.fecha_ingreso = {
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
            ...(dateTo ? { lte: new Date(dateTo) } : {}),
          };
        }

        if (search) {
          where.OR = [
            { numero_etiqueta: { contains: search } },
            { numero_serie: { contains: search } },
            { modelo: { nombre: { contains: search } } },
            { funcionario: { nombre: { contains: search } } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.equipo.findMany({
            where,
            include: {
              tipo_equipo: { select: { nombre: true } },
              marca: { select: { nombre: true } },
              modelo: { select: { nombre: true } },
              funcionario: {
                select: {
                  nombre: true,
                  departamento_area: true,
                  agencia: {
                    select: {
                      nombre: true,
                      sucursal: { select: { nombre: true } },
                    },
                  },
                },
              },
            },
            orderBy: { numero_etiqueta: 'asc' },
            skip,
            take: pageSize,
          }),
          prisma.equipo.count({ where }),
        ]);

        const mappedItems = items.map((e) => ({
          id: e.id,
          etiqueta: e.numero_etiqueta,
          serie: e.numero_serie || 'S/N',
          tipo: e.tipo_equipo.nombre,
          marca: e.marca.nombre,
          modelo: e.modelo.nombre,
          estado: e.estado_operativo,
          fechaIngreso: e.fecha_ingreso ? e.fecha_ingreso.toISOString().split('T')[0] : 'N/A',
          custodio: e.funcionario?.nombre || 'En Almacén TI',
          area: e.funcionario?.departamento_area || '-',
          agencia: e.funcionario?.agencia?.nombre || 'Central',
          sucursal: e.funcionario?.agencia?.sucursal?.nombre || 'General',
        }));

        const operativosCount = mappedItems.filter((i) => i.estado === 'operativo').length;

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Equipos`,
          etiquetaPrimaria: 'Activos Inventariados',
          valorSecundario: `${operativosCount} Operativos`,
          etiquetaSecundaria: 'En Funcionamiento',
          tasaPorcentual: total > 0 ? Math.round((operativosCount / total) * 100) : 100,
        };

        return {
          reportType: 'inventario_general',
          title: 'Reporte Maestro de Inventario de Activos TI',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 2. EQUIPOS EN OBSOLESCENCIA / CICLO DE VIDA (> 3 AÑOS)
      // ─────────────────────────────────────────────────────────────────
      case 'equipos_obsolescencia': {
        const threeYearsAgo = new Date();
        threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);

        const where: Prisma.EquipoWhereInput = {
          fecha_ingreso: {
            lte: dateTo ? new Date(dateTo) : threeYearsAgo,
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          },
        };

        if (tipoEquipoId) where.tipo_equipo_id = tipoEquipoId;
        if (marcaId) where.marca_id = marcaId;
        if (agenciaId || sucursalId) {
          where.funcionario = {
            ...(agenciaId ? { agenciaId } : {}),
            ...(sucursalId ? { agencia: { sucursalId } } : {}),
          };
        }

        const [items, total] = await Promise.all([
          prisma.equipo.findMany({
            where,
            include: {
              tipo_equipo: { select: { nombre: true } },
              marca: { select: { nombre: true } },
              modelo: { select: { nombre: true } },
              funcionario: {
                select: {
                  nombre: true,
                  agencia: {
                    select: {
                      nombre: true,
                      sucursal: { select: { nombre: true } },
                    },
                  },
                },
              },
            },
            orderBy: { fecha_ingreso: 'asc' },
            skip,
            take: pageSize,
          }),
          prisma.equipo.count({ where }),
        ]);

        const mappedItems = items.map((e) => {
          const ingreso = e.fecha_ingreso ? new Date(e.fecha_ingreso) : new Date();
          const diffMs = Date.now() - ingreso.getTime();
          const antiguedadAnios = Math.max(1, Math.round((diffMs / (1000 * 60 * 60 * 24 * 365.25)) * 10) / 10);
          const nivelRiesgo = antiguedadAnios >= 5 ? 'Crítico (> 5 años)' : 'Alto (3 - 5 años)';

          return {
            id: e.id,
            etiqueta: e.numero_etiqueta,
            serie: e.numero_serie || 'S/N',
            tipo: e.tipo_equipo.nombre,
            marca: e.marca.nombre,
            modelo: e.modelo.nombre,
            fechaIngreso: e.fecha_ingreso ? e.fecha_ingreso.toISOString().split('T')[0] : 'N/A',
            antiguedadAnios,
            nivelRiesgo,
            estado: e.estado_operativo,
            custodio: e.funcionario?.nombre || 'En Almacén TI',
            agencia: e.funcionario?.agencia?.nombre || 'Central',
            sucursal: e.funcionario?.agencia?.sucursal?.nombre || 'General',
          };
        });

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Equipos`,
          etiquetaPrimaria: 'Candidatos a Recambio',
          valorSecundario: '> 3 Años de Servicio',
          etiquetaSecundaria: 'Criterio de Obsolescencia',
          tasaPorcentual: total > 0 ? 100 : 0,
        };

        return {
          reportType: 'equipos_obsolescencia',
          title: 'Reporte de Antigüedad y Obsolescencia Tecnológica',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 3. EQUIPOS EN STOCK (BODEGA / DISPONIBLES)
      // ─────────────────────────────────────────────────────────────────
      case 'equipos_stock': {
        const where: Prisma.EquipoWhereInput = {
          funcionario_id: null,
          estado_operativo: 'operativo',
        };

        if (tipoEquipoId) where.tipo_equipo_id = tipoEquipoId;
        if (marcaId) where.marca_id = marcaId;
        if (search) {
          where.OR = [
            { numero_etiqueta: { contains: search } },
            { numero_serie: { contains: search } },
            { modelo: { nombre: { contains: search } } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.equipo.findMany({
            where,
            include: {
              tipo_equipo: { select: { nombre: true } },
              marca: { select: { nombre: true } },
              modelo: { select: { nombre: true } },
            },
            orderBy: { tipo_equipo_id: 'asc' },
            skip,
            take: pageSize,
          }),
          prisma.equipo.count({ where }),
        ]);

        const mappedItems = items.map((e) => ({
          id: e.id,
          etiqueta: e.numero_etiqueta,
          serie: e.numero_serie || 'S/N',
          tipo: e.tipo_equipo.nombre,
          marca: e.marca.nombre,
          modelo: e.modelo.nombre,
          estado: 'Disponible',
          ubicacion: 'Bodega Central TI',
          observaciones: e.observaciones || 'Listo para entrega inmediata',
          fechaIngreso: e.fecha_ingreso ? e.fecha_ingreso.toISOString().split('T')[0] : 'N/A',
        }));

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Unidades`,
          etiquetaPrimaria: 'Disponibles en Bodega',
          valorSecundario: 'Listos para Asignar',
          etiquetaSecundaria: 'Capacidad de Despliegue',
          tasaPorcentual: total > 0 ? 100 : 0,
        };

        return {
          reportType: 'equipos_stock',
          title: 'Reporte de Disponibilidad de Equipos en Bodega / Stock TI',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 4. PADRÓN DE DOTACIÓN Y CUSTODIA POR FUNCIONARIOS
      // ─────────────────────────────────────────────────────────────────
      case 'dotacion_funcionarios': {
        const where: Prisma.FuncionarioWhereInput = {
          estado: true,
        };

        if (funcionarioId) where.id = funcionarioId;
        if (agenciaId) where.agenciaId = agenciaId;
        if (sucursalId) where.agencia = { sucursalId };
        if (search) {
          where.OR = [
            { nombre: { contains: search } },
            { departamento_area: { contains: search } },
            { cargo: { nombre: { contains: search } } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.funcionario.findMany({
            where,
            include: {
              cargo: { select: { nombre: true } },
              agencia: {
                select: {
                  nombre: true,
                  sucursal: { select: { nombre: true } },
                },
              },
              equipos: {
                select: {
                  numero_etiqueta: true,
                  estado_operativo: true,
                  tipo_equipo: { select: { nombre: true } },
                  marca: { select: { nombre: true } },
                  modelo: { select: { nombre: true } },
                },
              },
            },
            orderBy: { nombre: 'asc' },
            skip,
            take: pageSize,
          }),
          prisma.funcionario.count({ where }),
        ]);

        const mappedItems = items.map((f) => {
          const equipCount = f.equipos.length;
          const equiposList = f.equipos
            .map((e) => `${e.tipo_equipo.nombre} (${e.numero_etiqueta})`)
            .join(', ');

          return {
            id: f.id,
            funcionario: f.nombre,
            cargo: f.cargo?.nombre || 'Colaborador',
            area: f.departamento_area || 'Operaciones',
            agencia: f.agencia?.nombre || 'Central',
            sucursal: f.agencia?.sucursal?.nombre || 'General',
            telefono: f.telefono || '-',
            correo: f.correo || '-',
            totalEquipos: equipCount,
            estadoDotacion: equipCount > 0 ? 'Equipado' : 'Sin Asignación',
            detalleEquipos: equiposList || 'Ninguno',
          };
        });

        const equipados = mappedItems.filter((i) => i.totalEquipos > 0).length;

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${equipados} de ${total}`,
          etiquetaPrimaria: 'Personal con Equipo',
          valorSecundario: `${total > 0 ? Math.round((equipados / total) * 100) : 0}%`,
          etiquetaSecundaria: 'Tasa de Cobertura',
          tasaPorcentual: total > 0 ? Math.round((equipados / total) * 100) : 0,
        };

        return {
          reportType: 'dotacion_funcionarios',
          title: 'Padrón de Dotación y Custodia de Activos por Funcionario',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 5. HISTORIAL DE MANTENIMIENTOS Y ÓRDENES DE SERVICIO
      // ─────────────────────────────────────────────────────────────────
      case 'ordenes_mantenimiento': {
        const where: Prisma.OrdenWhereInput = {};

        if (estadoOrden) where.estado = estadoOrden;
        if (tipoServicio) where.tipo_servicio = tipoServicio;
        if (prioridad) where.prioridad = prioridad;
        if (tecnicoId) where.id_tecnico = tecnicoId;
        if (funcionarioId) where.id_funcionario = funcionarioId;

        if (dateFrom || dateTo) {
          where.fecha = {
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
            ...(dateTo ? { lte: new Date(dateTo) } : {}),
          };
        }

        if (search) {
          where.OR = [
            { numero_orden: { contains: search } },
            { diagnostico_inicial: { contains: search } },
            { equipo: { numero_etiqueta: { contains: search } } },
            { funcionario: { nombre: { contains: search } } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.orden.findMany({
            where,
            include: {
              equipo: {
                select: {
                  numero_etiqueta: true,
                  tipo_equipo: { select: { nombre: true } },
                  marca: { select: { nombre: true } },
                  modelo: { select: { nombre: true } },
                },
              },
              funcionario: {
                select: {
                  nombre: true,
                  agencia: { select: { nombre: true } },
                },
              },
              tecnico: { select: { name: true } },
              informe: { select: { id: true, tipo_informe: true } },
            },
            orderBy: { fecha: 'desc' },
            skip,
            take: pageSize,
          }),
          prisma.orden.count({ where }),
        ]);

        const mappedItems = items.map((o) => ({
          id: o.id,
          numeroOrden: o.numero_orden,
          fecha: o.fecha.toISOString().split('T')[0],
          servicio: o.tipo_servicio.replace('_', ' ').toUpperCase(),
          prioridad: o.prioridad.toUpperCase(),
          estado: o.estado.toUpperCase(),
          equipo: `${o.equipo.tipo_equipo.nombre} ${o.equipo.marca.nombre} (${o.equipo.numero_etiqueta})`,
          solicitante: o.funcionario.nombre,
          agencia: o.funcionario.agencia?.nombre || 'Central',
          tecnico: o.tecnico?.name || 'Por Asignar',
          tieneInforme: !!o.informe,
          diagnostico: o.diagnostico_inicial || 'Sin diagnóstico detallado',
        }));

        const finalizadas = mappedItems.filter((i) => i.estado === 'FINALIZADO' || i.estado === 'ENTREGADO').length;

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Órdenes`,
          etiquetaPrimaria: 'Atenciones Registradas',
          valorSecundario: `${finalizadas} Resueltas`,
          etiquetaSecundaria: 'Casos Solucionados',
          tasaPorcentual: total > 0 ? Math.round((finalizadas / total) * 100) : 100,
        };

        return {
          reportType: 'ordenes_mantenimiento',
          title: 'Historial de Mantenimientos y Órdenes de Servicio Técnico',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 6. PRODUCTIVIDAD Y CARGA DE TRABAJO TÉCNICA
      // ─────────────────────────────────────────────────────────────────
      case 'productividad_tecnicos': {
        const tecnicos = await prisma.user.findMany({
          where: {
            isActive: true,
            role: { name: { in: ['Técnico', 'Administrador'] } },
          },
          include: {
            ordenesAsignadas: {
              select: {
                id: true,
                estado: true,
                fecha: true,
              },
            },
            informes: {
              select: { id: true },
            },
          },
          orderBy: { name: 'asc' },
        });

        const mappedItems = tecnicos.map((t) => {
          const totalAsig = t.ordenesAsignadas.length;
          const resueltas = t.ordenesAsignadas.filter(
            (o) => o.estado === 'finalizado' || o.estado === 'entregado'
          ).length;
          const activas = totalAsig - resueltas;
          const tasaResolucion = totalAsig > 0 ? Math.round((resueltas / totalAsig) * 100) : 100;

          return {
            id: t.id,
            tecnico: t.name,
            usuario: t.username,
            email: t.email,
            ordenesAsignadas: totalAsig,
            ordenesResueltas: resueltas,
            ordenesEnProceso: activas,
            informesGenerados: t.informes.length,
            tasaResolucion: `${tasaResolucion}%`,
            rendimiento: tasaResolucion >= 80 ? 'Excelente' : tasaResolucion >= 50 ? 'Regular' : 'Atención',
          };
        });

        const totalOrdenesTec = mappedItems.reduce((acc, curr) => acc + curr.ordenesAsignadas, 0);
        const totalResueltasTec = mappedItems.reduce((acc, curr) => acc + curr.ordenesResueltas, 0);

        const summary: ReportSummaryKpi = {
          totalRegistros: mappedItems.length,
          valorPrimario: `${totalResueltasTec} / ${totalOrdenesTec}`,
          etiquetaPrimaria: 'Órdenes Solucionadas',
          valorSecundario: `${mappedItems.length} Técnicos`,
          etiquetaSecundaria: 'Equipo Técnico Activo',
          tasaPorcentual: totalOrdenesTec > 0 ? Math.round((totalResueltasTec / totalOrdenesTec) * 100) : 100,
        };

        return {
          reportType: 'productividad_tecnicos',
          title: 'Reporte de Productividad y Desempeño del Equipo Técnico',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total: mappedItems.length,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 7. EQUIPOS REINCIDENTES / CRÓNICOS
      // ─────────────────────────────────────────────────────────────────
      case 'equipos_reincidentes': {
        const items = await prisma.equipo.findMany({
          where: {
            ordenes: { some: {} },
          },
          include: {
            tipo_equipo: { select: { nombre: true } },
            marca: { select: { nombre: true } },
            modelo: { select: { nombre: true } },
            funcionario: {
              select: {
                nombre: true,
                agencia: { select: { nombre: true } },
              },
            },
            ordenes: {
              select: { id: true, fecha: true, tipo_servicio: true },
              orderBy: { fecha: 'desc' },
            },
          },
        });

        const filtered = items
          .map((e) => ({
            id: e.id,
            etiqueta: e.numero_etiqueta,
            serie: e.numero_serie || 'S/N',
            tipo: e.tipo_equipo.nombre,
            marca: e.marca.nombre,
            modelo: e.modelo.nombre,
            totalIngresos: e.ordenes.length,
            custodio: e.funcionario?.nombre || 'En Almacén TI',
            agencia: e.funcionario?.agencia?.nombre || 'Central',
            estado: e.estado_operativo,
            ultimaFalla: e.ordenes[0]?.fecha ? e.ordenes[0].fecha.toISOString().split('T')[0] : 'N/A',
            recomendacion:
              e.ordenes.length >= 3
                ? 'Sustitución recomendada (Falla recurrente)'
                : 'Mantenimiento preventivo intensivo',
          }))
          .filter((i) => i.totalIngresos >= 1)
          .sort((a, b) => b.totalIngresos - a.totalIngresos)
          .slice(skip, skip + pageSize);

        const summary: ReportSummaryKpi = {
          totalRegistros: filtered.length,
          valorPrimario: `${filtered.length} Equipos`,
          etiquetaPrimaria: 'Con Historial de Taller',
          valorSecundario: 'Frecuencia de Falla',
          etiquetaSecundaria: 'Diagnóstico Crónico',
          tasaPorcentual: 100,
        };

        return {
          reportType: 'equipos_reincidentes',
          title: 'Reporte de Equipos con Reincidencia en Taller Técnico',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: filtered,
          total: filtered.length,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 8. EQUIPOS DADOS DE BAJA / RAEE
      // ─────────────────────────────────────────────────────────────────
      case 'bajas_raee': {
        const where: Prisma.EquipoWhereInput = {
          estado_operativo: { in: ['de_baja', 'en_desuso'] },
        };

        if (tipoEquipoId) where.tipo_equipo_id = tipoEquipoId;
        if (marcaId) where.marca_id = marcaId;

        const [items, total] = await Promise.all([
          prisma.equipo.findMany({
            where,
            include: {
              tipo_equipo: { select: { nombre: true } },
              marca: { select: { nombre: true } },
              modelo: { select: { nombre: true } },
            },
            orderBy: { updatedAt: 'desc' },
            skip,
            take: pageSize,
          }),
          prisma.equipo.count({ where }),
        ]);

        const mappedItems = items.map((e) => ({
          id: e.id,
          etiqueta: e.numero_etiqueta,
          serie: e.numero_serie || 'S/N',
          tipo: e.tipo_equipo.nombre,
          marca: e.marca.nombre,
          modelo: e.modelo.nombre,
          estado: e.estado_operativo === 'de_baja' ? 'Baja Definitiva' : 'En Desuso',
          motivo: e.observaciones || 'Deterioro irreparable / Obsolescencia técnica',
          fechaActualizacion: e.updatedAt.toISOString().split('T')[0],
          disposicion: 'Almacén de Residuos RAEE',
        }));

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Activos`,
          etiquetaPrimaria: 'Desincorporados',
          valorSecundario: 'Tratamiento RAEE',
          etiquetaSecundaria: 'Auditoría Contable',
          tasaPorcentual: 100,
        };

        return {
          reportType: 'bajas_raee',
          title: 'Reporte de Activos Dados de Baja y Disposición RAEE',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      // ─────────────────────────────────────────────────────────────────
      // 9. COMPENDIO DE INFORMES TÉCNICOS
      // ─────────────────────────────────────────────────────────────────
      case 'informes_tecnicos': {
        const where: Prisma.InformeWhereInput = {};

        if (tecnicoId) where.user_id = tecnicoId;
        if (agenciaId) where.agencia_id = agenciaId;

        if (dateFrom || dateTo) {
          where.fecha = {
            ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
            ...(dateTo ? { lte: new Date(dateTo) } : {}),
          };
        }

        if (search) {
          where.OR = [
            { titulo: { contains: search } },
            { tipo_informe: { contains: search } },
            { orden: { numero_orden: { contains: search } } },
            { tecnico: { name: { contains: search } } },
          ];
        }

        const [items, total] = await Promise.all([
          prisma.informe.findMany({
            where,
            include: {
              tecnico: { select: { name: true } },
              agencia: { select: { nombre: true } },
              orden: {
                select: {
                  numero_orden: true,
                  equipo: {
                    select: {
                      numero_etiqueta: true,
                      tipo_equipo: { select: { nombre: true } },
                    },
                  },
                },
              },
            },
            orderBy: { fecha: 'desc' },
            skip,
            take: pageSize,
          }),
          prisma.informe.count({ where }),
        ]);

        const mappedItems = items.map((inf) => ({
          id: inf.id,
          orden: inf.orden.numero_orden,
          titulo: inf.titulo,
          tipoInforme: inf.tipo_informe,
          fecha: inf.fecha.toISOString().split('T')[0],
          tecnico: inf.tecnico.name,
          agencia: inf.agencia?.nombre || 'Central',
          equipo: `${inf.orden.equipo.tipo_equipo.nombre} (${inf.orden.equipo.numero_etiqueta})`,
          diagnostico: inf.diagnostico_final || 'Concluido',
          solucion: inf.solucion_aplicada || 'Solución implementada',
        }));

        const summary: ReportSummaryKpi = {
          totalRegistros: total,
          valorPrimario: `${total} Informes`,
          etiquetaPrimaria: 'Documentos Emitidos',
          valorSecundario: '100% Auditables',
          etiquetaSecundaria: 'Firma y Dictamen',
          tasaPorcentual: 100,
        };

        return {
          reportType: 'informes_tecnicos',
          title: 'Compendio Oficial de Informes Técnicos y Peritajes',
          generatedAt: nowIso,
          filtersApplied: { ...params },
          summary,
          items: mappedItems,
          total,
        };
      }

      default:
        throw new Error(`Tipo de reporte no soportado: ${type}`);
    }
  },
};
