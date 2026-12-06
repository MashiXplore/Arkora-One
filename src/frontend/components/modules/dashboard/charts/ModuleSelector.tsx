// src/frontend/components/modules/dashboard/charts/ModuleSelector.tsx
// Selector de Módulo profesional con iconos vectoriales Lucide (sin emojis ni stickers)
// Diseño compacto en una sola fila para control de métricas de Arkora TI
// Skill: react-modernization

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/frontend/components/ui';
import {
  SlidersHorizontal,
  ChevronDown,
  Check,
  LayoutGrid,
  Laptop,
  Wrench,
  Users,
  ClipboardCheck,
  AlertTriangle,
  FileText,
  Building2,
  Shield,
  Cpu,
  MapPin,
  BookOpen,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import type { DashboardModule } from '@/types/dashboard.types';

export interface ModuleOption {
  id: DashboardModule;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  colorClass: string;
}

export const MODULE_OPTIONS: ModuleOption[] = [
  {
    id: 'general',
    label: 'Vista General (Todos)',
    shortLabel: 'Vista General',
    icon: LayoutGrid,
    colorClass: 'text-blue-500',
  },
  {
    id: 'equipos',
    label: 'Equipos e Inventario',
    shortLabel: 'Equipos',
    icon: Laptop,
    colorClass: 'text-indigo-500',
  },
  {
    id: 'agente_arkora',
    label: 'Agente Arkora (Telemetría)',
    shortLabel: 'Agente Arkora',
    icon: Cpu,
    colorClass: 'text-[#0078d4]',
  },
  {
    id: 'ordenes',
    label: 'Órdenes de Servicio',
    shortLabel: 'Órdenes',
    icon: Wrench,
    colorClass: 'text-amber-500',
  },
  {
    id: 'funcionarios',
    label: 'Funcionarios y Personal',
    shortLabel: 'Funcionarios',
    icon: Users,
    colorClass: 'text-cyan-500',
  },
  {
    id: 'asignaciones',
    label: 'Asignaciones y Custodia',
    shortLabel: 'Asignaciones',
    icon: ClipboardCheck,
    colorClass: 'text-emerald-500',
  },
  {
    id: 'incidencias',
    label: 'Incidencias y Fallas',
    shortLabel: 'Incidencias',
    icon: AlertTriangle,
    colorClass: 'text-rose-500',
  },
  {
    id: 'informes',
    label: 'Informes Técnicos',
    shortLabel: 'Informes',
    icon: FileText,
    colorClass: 'text-purple-500',
  },
  {
    id: 'visitas',
    label: 'Visitas a Agencias',
    shortLabel: 'Visitas',
    icon: MapPin,
    colorClass: 'text-[#107c10]',
  },
  {
    id: 'bitacora',
    label: 'Bitácora y Préstamos TI',
    shortLabel: 'Bitácora',
    icon: BookOpen,
    colorClass: 'text-[#d83b01]',
  },
  {
    id: 'app_movil',
    label: 'App Móvil y Dispositivos',
    shortLabel: 'App Móvil',
    icon: Smartphone,
    colorClass: 'text-[#8764b8]',
  },
  {
    id: 'agencias',
    label: 'Sucursales y Agencias',
    shortLabel: 'Sucursales',
    icon: Building2,
    colorClass: 'text-teal-500',
  },
  {
    id: 'usuarios',
    label: 'Usuarios y Roles',
    shortLabel: 'Usuarios',
    icon: Shield,
    colorClass: 'text-violet-500',
  },
];

interface ModuleSelectorProps {
  activeModule: DashboardModule;
  onChange: (module: DashboardModule) => void;
}

export function ModuleSelector({ activeModule, onChange }: ModuleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = MODULE_OPTIONS.find((m) => m.id === activeModule) || MODULE_OPTIONS[0];
  const ActiveIcon = activeOption.icon;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      {/* Botón Trigger Compacto en Una Sola Fila */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center h-8 gap-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-xl shadow-sm hover:border-slate-300 dark:hover:border-slate-700"
      >
        {/* Etiqueta MÓDULO */}
        <div className="flex items-center gap-1.5 text-slate-400 border-r border-slate-200 dark:border-slate-800 pr-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:inline">
            Módulo
          </span>
        </div>

        {/* Módulo Activo con Icono SVG */}
        <div className="flex items-center gap-1.5">
          <ActiveIcon className={`w-3.5 h-3.5 ${activeOption.colorClass} shrink-0`} />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            {activeOption.label}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </Button>

      {/* Menú Desplegable Profesional con Iconos Vectoriales */}
      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1 z-50 animate-in fade-in duration-100">
          <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Seleccionar Vista por Módulo
            </span>
          </div>

          <div className="p-1 space-y-0.5 max-h-72 overflow-y-auto">
            {MODULE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = opt.id === activeModule;

              return (
                <Button
                  key={opt.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onChange(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 h-auto rounded-lg text-xs font-semibold ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={`w-3.5 h-3.5 ${opt.colorClass} shrink-0`} />
                    <span className="text-left">{opt.label}</span>
                  </div>

                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
