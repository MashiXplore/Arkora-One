// src/frontend/components/modules/dashboard/charts/TimeRangeSelector.tsx
// Selector de rango temporal ultra-compacto en una sola fila (sin saltos ni emojis)
// Skill: react-modernization

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button, Input } from '@/frontend/components/ui';
import { Calendar, RefreshCw, X, Check } from 'lucide-react';
import type { TimeRange } from '@/types/dashboard.types';

interface TimeRangeSelectorProps {
  currentRange: TimeRange;
  onChangeRange: (range: TimeRange, customFrom?: string, customTo?: string) => void;
  isLoading?: boolean;
  onRefresh?: () => void;
}

const PRESETS: Array<{ id: TimeRange; label: string; fullLabel: string }> = [
  { id: '7d', label: '7 Días', fullLabel: 'Últimos 7 Días' },
  { id: '30d', label: '30 Días', fullLabel: 'Últimos 30 Días' },
  { id: 'month', label: 'Este Mes', fullLabel: 'Este Mes' },
  { id: 'quarter', label: 'Trimestre', fullLabel: 'Este Trimestre' },
  { id: 'year', label: 'Este Año', fullLabel: 'Este Año' },
  { id: 'all', label: 'Histórico', fullLabel: 'Histórico Completo' },
];

export function TimeRangeSelector({
  currentRange,
  onChangeRange,
  isLoading = false,
  onRefresh,
}: TimeRangeSelectorProps) {
  const [showCustom, setShowCustom] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);

  const handleCustomApply = () => {
    if (customFrom) {
      onChangeRange('custom', customFrom, customTo || undefined);
      setShowCustom(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowCustom(false);
      }
    }
    if (showCustom) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showCustom]);

  return (
    <div className="relative flex items-center h-8 gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5 rounded-xl shadow-sm">
      {/* Botones de Presets Compactos */}
      <div className="flex items-center gap-0.5">
        {PRESETS.map((preset) => {
          const isActive = currentRange === preset.id;
          return (
            <Button
              key={preset.id}
              type="button"
              variant={isActive ? 'primary' : 'ghost'}
              size="sm"
              title={preset.fullLabel}
              onClick={() => {
                setShowCustom(false);
                onChangeRange(preset.id);
              }}
              className="px-2 py-1 h-7 text-[11px] font-bold rounded-lg"
            >
              {preset.label}
            </Button>
          );
        })}

        {/* Botón Personalizado con Icono Lucide */}
        <Button
          type="button"
          variant={currentRange === 'custom' || showCustom ? 'primary' : 'ghost'}
          size="sm"
          leftIcon={<Calendar className="w-3.5 h-3.5 shrink-0" />}
          title="Rango de Fechas Personalizado"
          onClick={() => setShowCustom(!showCustom)}
          className="px-2.5 py-1 h-7 text-[11px] font-bold rounded-lg"
        >
          <span>Personalizado</span>
        </Button>
      </div>

      {/* Botón de Refresco Integrado */}
      {onRefresh && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isLoading}
          className="p-1 h-7 w-7 rounded-lg text-slate-400 hover:text-blue-500 ml-0.5 border-l border-slate-100 dark:border-slate-800 pl-1.5"
          title="Actualizar métricas en tiempo real"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-blue-500' : ''}`} />
        </Button>
      )}

      {/* Popover Flotante de Rango Personalizado (No rompe la fila) */}
      {showCustom && (
        <div
          ref={popoverRef}
          className="absolute right-0 top-full mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3 min-w-[260px] animate-in fade-in duration-100"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Rango de Fechas
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowCustom(false)}
              className="p-0.5 h-auto w-auto text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="space-y-2">
            <div>
              <Input
                label="Desde"
                type="date"
                size="sm"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>

            <div>
              <Input
                label="Hasta"
                type="date"
                size="sm"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Check className="w-3.5 h-3.5" />}
              onClick={handleCustomApply}
              disabled={!customFrom}
              className="w-full mt-1 justify-center text-xs font-bold"
            >
              Aplicar Filtro
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
