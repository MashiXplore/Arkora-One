// src/frontend/hooks/useReports.ts
// Hooks reactivos con TanStack Query para el módulo de reportes
// Skill: react-modernization

'use client';

import { useQuery } from '@tanstack/react-query';
import { reportService } from '@/frontend/services/report.service';
import type { ReportFilterParams, ReportCatalogOption } from '@/types/report.types';

export const REPORTS_QUERY_KEY = 'reports';

export const REPORT_CATALOG: ReportCatalogOption[] = [
  {
    id: 'inventario_general',
    title: 'Inventario General de Activos TI',
    category: 'inventario',
    description: 'Catálogo consolidado de hardware, estado operativo y custodio asignado',
    icon: 'Laptop',
    badge: 'Inventario',
  },
  {
    id: 'equipos_obsolescencia',
    title: 'Obsolescencia y Ciclo de Vida (> 3 Años)',
    category: 'inventario',
    description: 'Equipos con alta antigüedad candidatos a recambio o renovación',
    icon: 'Clock',
    badge: 'Ciclo de Vida',
  },
  {
    id: 'equipos_stock',
    title: 'Disponibilidad en Almacén / Stock TI',
    category: 'inventario',
    description: 'Equipos funcionales libres sin funcionario asignado en bodega central',
    icon: 'Package',
    badge: 'Stock Libre',
  },
  {
    id: 'dotacion_funcionarios',
    title: 'Padrón de Dotación por Funcionario',
    category: 'asignaciones',
    description: 'Listado de personal con activos TI asignados bajo su custodia',
    icon: 'Users',
    badge: 'Custodia',
  },
  {
    id: 'ordenes_mantenimiento',
    title: 'Historial de Servicios Técnicos y Reparaciones',
    category: 'mantenimiento',
    description: 'Registro de mantenimientos preventivos y correctivos atendidos',
    icon: 'Wrench',
    badge: 'Servicios',
  },
  {
    id: 'productividad_tecnicos',
    title: 'Productividad y Rendimiento Técnico',
    category: 'mantenimiento',
    description: 'Carga de trabajo, órdenes resueltas y tasa de atención por técnico',
    icon: 'Award',
    badge: 'Desempeño',
  },
  {
    id: 'equipos_reincidentes',
    title: 'Equipos Crónicos y Fallas Recurrentes',
    category: 'mantenimiento',
    description: 'Equipos con múltiples ingresos al taller técnico para dictamen pericial',
    icon: 'AlertTriangle',
    badge: 'Críticos',
  },
  {
    id: 'bajas_raee',
    title: 'Activos Dados de Baja y Disposición RAEE',
    category: 'auditoria',
    description: 'Equipos desincorporados del inventario por daño irreversible o desuso',
    icon: 'Trash2',
    badge: 'Bajas / RAEE',
  },
  {
    id: 'informes_tecnicos',
    title: 'Compendio de Informes Técnicos Emitidos',
    category: 'auditoria',
    description: 'Diagnósticos formales, dictámenes y soluciones aplicadas con valor legal',
    icon: 'FileText',
    badge: 'Documental',
  },
];

export function useReportMetrics() {
  return useQuery({
    queryKey: [REPORTS_QUERY_KEY, 'metrics'],
    queryFn: () => reportService.getMetrics(),
    staleTime: 1000 * 60 * 5, // 5 min
  });
}

export function useReportData(params: ReportFilterParams) {
  return useQuery({
    queryKey: [REPORTS_QUERY_KEY, 'data', params],
    queryFn: () => reportService.getReportData(params),
    staleTime: 1000 * 30, // 30s
  });
}
