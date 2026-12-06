// src/frontend/components/ui/Table.tsx
// Componente atómico de Tabla con personalización de columnas, redimensión interactiva (drag-to-resize)
// y persistencia automática en localStorage por tableId (Skill: persistent-table-state, enterprise-ui-design)

'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Columns, Check, RotateCcw } from 'lucide-react';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
  className?: string;
  id?: string;
  defaultWidth?: number; // Ancho predeterminado en píxeles
  minWidth?: number;     // Ancho mínimo permitido en píxeles (default: 70)
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  allowColumnToggle?: boolean;
  tableId?: string;               // Identificador persistente único del módulo (ej: "equipos")
  enableColumnResizing?: boolean; // Habilita el control interactivo de redimensión
}

export function Table<T extends { id?: string | number }>({
  columns,
  data,
  isLoading = false,
  emptyMessage = 'No hay registros para mostrar',
  allowColumnToggle = true,
  tableId,
  enableColumnResizing = false,
}: TableProps<T>) {
  const getColId = (col: Column<T>, idx: number) =>
    col.id || (col.accessorKey as string) || col.header || String(idx);

  // 1. Estado de columnas ocultas con sincronización post-hidratación para evitar Hydration Error
  const [hiddenColumnIds, setHiddenColumnIds] = useState<string[]>([]);

  // 2. Estado de anchos de columna con sincronización post-hidratación para evitar Hydration Error
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});

  const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);

  // Sincronizar lectura de localStorage estrictamente después del montaje (Client-side)
  useEffect(() => {
    if (tableId && typeof window !== 'undefined') {
      try {
        const savedCols = localStorage.getItem(`arkora_table_cols_${tableId}`);
        if (savedCols) {
          const parsed = JSON.parse(savedCols);
          if (Array.isArray(parsed)) setHiddenColumnIds(parsed);
        }

        const savedWidths = localStorage.getItem(`arkora_table_widths_${tableId}`);
        if (savedWidths) {
          const parsed = JSON.parse(savedWidths);
          if (parsed && typeof parsed === 'object') setColumnWidths(parsed);
        }
      } catch {
        // fallback
      }
    }
  }, [tableId]);

  // Filtrado de columnas visibles
  const visibleColumns = columns.filter(
    (col, idx) => !hiddenColumnIds.includes(getColId(col, idx))
  );

  // Toggle de visibilidad de columna con guardado inmediato
  const toggleColumnVisibility = (colId: string) => {
    setHiddenColumnIds((prev) => {
      const next = prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId];
      if (tableId && typeof window !== 'undefined') {
        try {
          localStorage.setItem(`arkora_table_cols_${tableId}`, JSON.stringify(next));
        } catch {
          // fallback
        }
      }
      return next;
    });
  };

  // Restablecer todas las preferencias de la tabla (anchos y columnas)
  const handleResetPreferences = () => {
    setHiddenColumnIds([]);
    setColumnWidths({});
    if (tableId && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(`arkora_table_cols_${tableId}`);
        localStorage.removeItem(`arkora_table_widths_${tableId}`);
      } catch {
        // fallback
      }
    }
  };

  // Restablecer ancho de una columna específica a su default (doble clic)
  const handleResetColWidth = (colId: string) => {
    setColumnWidths((prev) => {
      const next = { ...prev };
      delete next[colId];
      if (tableId && typeof window !== 'undefined') {
        try {
          localStorage.setItem(`arkora_table_widths_${tableId}`, JSON.stringify(next));
        } catch {
          // fallback
        }
      }
      return next;
    });
  };

  // Manejador interactivo de arrastre (drag-to-resize)
  const handleMouseDownResize = (
    e: React.MouseEvent,
    colId: string,
    currentWidth: number,
    minWidth: number = 70
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startWidth = currentWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(minWidth, Math.round(startWidth + delta));
      setColumnWidths((prev) => ({
        ...prev,
        [colId]: newWidth,
      }));
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      const delta = upEvent.clientX - startX;
      const finalWidth = Math.max(minWidth, Math.round(startWidth + delta));

      setColumnWidths((prev) => {
        const next = { ...prev, [colId]: finalWidth };
        if (tableId && typeof window !== 'undefined') {
          try {
            localStorage.setItem(`arkora_table_widths_${tableId}`, JSON.stringify(next));
          } catch {
            // fallback
          }
        }
        return next;
      });
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const hasConfiguredWidths = enableColumnResizing && visibleColumns.some(
    (col, idx) => columnWidths[getColId(col, idx)] || col.defaultWidth
  );

  return (
    <div className="w-full overflow-hidden rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col">
      {/* Selector de Columnas Personalizables */}
      {allowColumnToggle && (
        <div className="px-3 py-1 bg-[#faf9f8] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end text-xs">
          <div className="relative">
            <button
              onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)}
              className="flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold text-[#404752] dark:text-[#c0c7d4] hover:text-[#1a1c1c] dark:hover:text-white bg-white dark:bg-[#1f2120] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] border border-[#c0c7d4] dark:border-[#404752] rounded-[4px] shadow-2xs transition-colors cursor-pointer"
              title="Personalizar columnas visibles y anchos"
            >
              <Columns className="w-3.5 h-3.5 text-[#0078d4]" />
              <span>Columnas</span>
            </button>

            {isColumnDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsColumnDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-[#1f2120] rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.08)] border border-[#edebe9] dark:border-[#2f3130] p-2 z-40 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d] px-2 block mb-1">
                    Mostrar Columnas
                  </span>
                  {columns.map((col, idx) => {
                    const colId = getColId(col, idx);
                    const isVisible = !hiddenColumnIds.includes(colId);

                    return (
                      <button
                        key={colId}
                        onClick={() => toggleColumnVisibility(colId)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] text-xs font-medium transition-colors cursor-pointer ${
                          isVisible
                            ? 'text-[#1a1c1c] dark:text-[#f1f0ef] bg-[#f4f3f2] dark:bg-[#252726]'
                            : 'text-[#605e5c] dark:text-[#a19f9d] hover:bg-[#f4f3f2]/60 dark:hover:bg-[#252726]/50'
                        }`}
                      >
                        <span className="truncate">{col.header}</span>
                        {isVisible && <Check className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />}
                      </button>
                    );
                  })}

                  {tableId && (
                    <div className="pt-1.5 mt-1 border-t border-[#edebe9] dark:border-[#2f3130]">
                      <button
                        onClick={handleResetPreferences}
                        className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-[4px] text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] hover:text-[#0078d4] dark:hover:text-[#a3c9ff] hover:bg-[#eff6fc] dark:hover:bg-[#002e5a]/30 transition-colors cursor-pointer"
                        title="Restablecer visibilidad y anchos predeterminados"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restablecer Fábrica</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tabla Principal con ColGroup y Redimensión Interactiva */}
      <div className="overflow-x-auto [scrollbar-width:thin] scrollbar-thin scrollbar-thumb-[#c0c7d4] dark:scrollbar-thumb-[#404752] scrollbar-track-transparent">
        <table
          className="w-full text-left text-sm text-[#1a1c1c] dark:text-[#f1f0ef]"
          style={hasConfiguredWidths ? { tableLayout: 'fixed' } : undefined}
        >
          {enableColumnResizing && (
            <colgroup suppressHydrationWarning>
              {visibleColumns.map((col, idx) => {
                const colId = getColId(col, idx);
                const width = columnWidths[colId] || col.defaultWidth;
                return (
                  <col
                    key={colId}
                    suppressHydrationWarning
                    style={
                      width
                        ? { width: `${width}px`, minWidth: `${col.minWidth || 70}px` }
                        : undefined
                    }
                  />
                );
              })}
            </colgroup>
          )}

          <thead className="bg-[#faf9f8] dark:bg-[#252726] text-[11px] uppercase font-semibold text-[#605e5c] dark:text-[#a19f9d] border-b border-[#edebe9] dark:border-[#2f3130] tracking-wider">
            <tr>
              {visibleColumns.map((col, idx) => {
                const colId = getColId(col, idx);
                const assignedWidth = columnWidths[colId] || col.defaultWidth;
                const minWidth = col.minWidth || 70;

                return (
                  <th
                    key={colId}
                    suppressHydrationWarning
                    style={assignedWidth ? { width: `${assignedWidth}px` } : undefined}
                    className={`relative px-3 py-2 select-none align-middle ${col.className || ''}`}
                  >
                    <div className="pr-2 leading-tight whitespace-normal break-words text-[11px] font-semibold">
                      {col.header}
                    </div>

                    {enableColumnResizing && (
                      <div
                        onMouseDown={(e) =>
                          handleMouseDownResize(
                            e,
                            colId,
                            assignedWidth || 150,
                            minWidth
                          )
                        }
                        onDoubleClick={() => handleResetColWidth(colId)}
                        className="absolute top-0 right-0 bottom-0 w-2.5 cursor-col-resize group flex items-center justify-center hover:bg-[#0078d4]/15 active:bg-[#0078d4]/30 select-none z-10"
                        title="Ajustar columna"
                      >
                        <div className="w-px h-4 bg-[#c0c7d4] dark:bg-[#404752] group-hover:bg-[#0078d4] group-active:bg-[#005faa] transition-colors" />
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edebe9] dark:divide-[#2f3130]">
            {isLoading ? (
              <tr>
                <td colSpan={visibleColumns.length} className="py-10 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-[#605e5c]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0078d4]" />
                    <span className="text-xs font-medium">Cargando información...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length} className="py-10 text-center text-[#605e5c] dark:text-[#a19f9d] text-xs">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr
                  key={row.id || rowIdx}
                  className="hover:bg-[#f5f5f5] dark:hover:bg-[#252726] transition-colors"
                >
                  {visibleColumns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={`px-3 py-2 text-xs align-middle leading-snug break-words ${col.className || ''}`}
                    >
                      {col.cell
                        ? col.cell(row)
                        : col.accessorKey
                        ? (row[col.accessorKey] as React.ReactNode)
                        : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
