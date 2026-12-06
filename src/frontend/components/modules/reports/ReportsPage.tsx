// src/frontend/components/modules/reports/ReportsPage.tsx
// Vista principal contenedora del Módulo de Reportes de Arkora TI
// Cumple con la Regla 2 y Regla 11 de AGENTS.md: Solo ensambla, sin h1, botón toggle de métricas, space-y-3
// Skill: react-modernization

'use client';

import React, { useState } from 'react';
import { Breadcrumbs, Button } from '@/frontend/components/ui';
import { Eye, EyeOff, FileText } from 'lucide-react';
import type { ReportFilterParams } from '@/types/report.types';
import { useReportData } from '@/frontend/hooks/useReports';
import { ReportsMetrics } from './ReportsMetrics';
import { ReportsFilters } from './ReportsFilters';
import { ReportsTable } from './ReportsTable';
import { ReportPrintModal } from './ReportPrintModal';
import { exportToExcelTable, exportToCsv } from '@/frontend/utils/excelGenerator';
import { useConfig } from '@/frontend/hooks/useConfig';

export function ReportsPage() {
  const { config } = useConfig();
  const [showMetrics, setShowMetrics] = useState<boolean>(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_metrics_visible_reports');
      if (saved !== null) {
        setShowMetrics(saved === 'true');
      }
    }
  }, []);

  const handleToggleMetrics = () => {
    setShowMetrics((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('arkora_metrics_visible_reports', String(next));
      }
      return next;
    });
  };

  const [filters, setFilters] = useState<ReportFilterParams>(() => {
    let initialSize = 50;
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arkora_page_size_reports');
      if (saved) initialSize = Number(saved) || 50;
    }
    return {
      type: 'inventario_general',
      page: 1,
      pageSize: initialSize,
    };
  });

  const { data: reportQueryData, isLoading } = useReportData(filters);
  const reportResult =
    reportQueryData && 'data' in reportQueryData && reportQueryData.success
      ? reportQueryData.data
      : null;

  const handleUpdateFilters = (newFilters: Partial<ReportFilterParams>) => {
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  const handleExportExcel = () => {
    const items = reportResult?.items || [];
    if (!items.length) return;

    const sample = items[0];
    const columns = Object.keys(sample)
      .filter((k) => k !== 'id')
      .map((k) => ({
        header: k.toUpperCase(),
        key: k,
      }));

    exportToExcelTable(
      `${filters.type}_${new Date().toISOString().split('T')[0]}`,
      reportResult?.title || 'Reporte de Arkora TI',
      columns,
      items,
      {
        institution: config.institucion?.nombre || 'Diaconía FRIF IFD',
        subtitle: reportResult?.title,
        date: new Date().toLocaleDateString('es-BO'),
      }
    );
  };

  const handleExportCsv = () => {
    const items = reportResult?.items || [];
    if (!items.length) return;

    const sample = items[0];
    const columns = Object.keys(sample)
      .filter((k) => k !== 'id')
      .map((k) => ({
        header: k.toUpperCase(),
        key: k,
      }));

    exportToCsv(
      `${filters.type}_${new Date().toISOString().split('T')[0]}`,
      columns,
      items
    );
  };

  return (
    <div className="space-y-2">
      {/* ─────────────────────────────────────────────────────────────
          CABECERA COMPACTA EN UNA FILA: BREADCRUMBS + BOTONES ACCIÓN
          (Regla 11 de AGENTS.md: Sin h1, navegación en una sola fila)
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <Breadcrumbs
          items={[
            { label: 'Inicio', href: '/dashboard' },
            { label: 'Centro de Reportes y Auditoría' },
          ]}
        />

        {/* Botón Toggle de Métricas */}
        <div className="flex items-center gap-2">
          <Button
            id="btn-toggle-metrics-reports"
            variant="outline"
            size="sm"
            onClick={handleToggleMetrics}
            className="h-8 text-xs font-semibold gap-1.5 border-slate-300 dark:border-slate-700 shadow-xs"
            title="Alternar visibilidad de las métricas visuales"
          >
            {showMetrics ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                <span>Ocultar Métricas</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-blue-500" />
                <span>Mostrar Métricas</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECCIÓN DE MÉTRICAS VISUALES (Con toggle)
         ───────────────────────────────────────────────────────────── */}
      {showMetrics && <ReportsMetrics />}

      {/* ─────────────────────────────────────────────────────────────
          BARRA DE FILTROS Y SELECTOR DE REPORTES
         ───────────────────────────────────────────────────────────── */}
      <ReportsFilters
        filters={filters}
        onChangeFilters={handleUpdateFilters}
        onOpenPreview={() => setIsPreviewOpen(true)}
        onExportExcel={handleExportExcel}
        onExportCsv={handleExportCsv}
        isLoading={isLoading}
      />

      {/* ─────────────────────────────────────────────────────────────
          TABLA CON DATOS DEL REPORTE ACTIVO
         ───────────────────────────────────────────────────────────── */}
      <ReportsTable
        reportResult={reportResult}
        isLoading={isLoading}
        currentPage={filters.page || 1}
        pageSize={filters.pageSize || 50}
        onPageChange={handlePageChange}
        onPageSizeChange={(newSize) => {
          handleUpdateFilters({ pageSize: newSize, page: 1 });
          if (typeof window !== 'undefined') {
            localStorage.setItem('arkora_page_size_reports', String(newSize));
          }
        }}
      />

      {/* ─────────────────────────────────────────────────────────────
          MODAL DE PREVISUALIZACIÓN E IMPRESIÓN OFICIAL
         ───────────────────────────────────────────────────────────── */}
      <ReportPrintModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        reportResult={reportResult}
      />
    </div>
  );
}
