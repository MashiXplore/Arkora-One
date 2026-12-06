// src/frontend/components/layout/Sidebar.tsx
// Componente de navegación lateral (Sidebar) compacto y limpio
// Skill: react-modernization

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Laptop,
  ClipboardList,
  AlertTriangle,
  Wrench,
  FileText,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Settings,
  Cpu,
  BookOpen,
  X,
} from 'lucide-react';
import { equipoService } from '@/frontend/services/equipo.service';
import { funcionarioService } from '@/frontend/services/funcionario.service';
import { ordenService } from '@/frontend/services/orden.service';
import { incidenciaService } from '@/frontend/services/incidencia.service';
import { bitacoraService } from '@/frontend/services/bitacora.service';
import { dashboardService } from '@/frontend/services/dashboard.service';
import { userService } from '@/frontend/services/user.service';
import { agenteArkoraFrontendService } from '@/agente-arkora/frontend/services/agente-arkora.service';
import { EQUIPOS_QUERY_KEY } from '@/frontend/hooks/useEquipos';
import { FUNCIONARIOS_QUERY_KEY } from '@/frontend/hooks/useFuncionarios';
import { ORDENES_QUERY_KEY, INFORMES_QUERY_KEY } from '@/frontend/hooks/useOrdenes';
import { INCIDENCIAS_QUERY_KEY } from '@/frontend/hooks/useIncidencias';
import { BITACORA_QUERY_KEY } from '@/frontend/hooks/useBitacora';
import { DASHBOARD_QUERY_KEY } from '@/frontend/hooks/useDashboard';
import { USERS_QUERY_KEY } from '@/frontend/hooks/useUsers';
import { AGENTE_ARKORA_QUERY_KEY } from '@/agente-arkora/frontend/hooks/useAgenteArkora';
import { useConfig } from '@/frontend/hooks/useConfig';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Usuarios y Roles',
    href: '/users',
    icon: Users,
  },
  {
    label: 'Funcionarios',
    href: '/funcionarios',
    icon: UserCheck,
  },
  {
    label: 'Equipo',
    href: '/inventory',
    icon: Laptop,
  },
  {
    label: 'Agente Arkora',
    href: '/agente-arkora',
    icon: Cpu,
  },
  {
    label: 'Asignaciones',
    href: '/assignments',
    icon: ClipboardList,
  },
  {
    label: 'Órdenes de Servicio',
    href: '/work-orders',
    icon: Wrench,
  },
  {
    label: 'Informes Técnicos',
    href: '/informes',
    icon: FileText,
  },
  {
    label: 'Incidencias',
    href: '/incidents',
    icon: AlertTriangle,
  },
  {
    label: 'Bitácora Técnica',
    href: '/bitacora',
    icon: BookOpen,
  },
  {
    label: 'Reportes',
    href: '/reports',
    icon: BarChart3,
  },
];

export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { config } = useConfig();

  const logoPrincipal =
    config.institucion.usarLogoSistemaComoPrincipal !== false
      ? config.institucion.logoSistema || config.institucion.logoInformes
      : config.institucion.logoSistema;

  // Prefetching inteligente en hover/focus para navegación instantánea (<50ms)
  const handlePrefetch = (href: string) => {
    switch (href) {
      case '/dashboard':
        queryClient.prefetchQuery({
          queryKey: [DASHBOARD_QUERY_KEY, '30d', 'general', undefined, undefined],
          queryFn: () => dashboardService.getMetrics('30d', undefined, undefined, 'general'),
        });
        break;
      case '/users':
        queryClient.prefetchQuery({
          queryKey: [USERS_QUERY_KEY, 'metrics'],
          queryFn: () => userService.getMetrics(),
        });
        break;
      case '/funcionarios':
        queryClient.prefetchQuery({
          queryKey: [FUNCIONARIOS_QUERY_KEY, 'metrics'],
          queryFn: () => funcionarioService.getMetrics(),
        });
        break;
      case '/inventory':
      case '/assignments':
        queryClient.prefetchQuery({
          queryKey: [EQUIPOS_QUERY_KEY, 'metrics'],
          queryFn: () => equipoService.getMetrics(),
        });
        break;
      case '/work-orders':
        queryClient.prefetchQuery({
          queryKey: [ORDENES_QUERY_KEY, 'metrics'],
          queryFn: () => ordenService.getMetrics(),
        });
        break;
      case '/informes':
        queryClient.prefetchQuery({
          queryKey: [INFORMES_QUERY_KEY, 'metrics'],
          queryFn: () => ordenService.getInformeMetrics(),
        });
        break;
      case '/incidents':
        queryClient.prefetchQuery({
          queryKey: [INCIDENCIAS_QUERY_KEY, 'metrics'],
          queryFn: () => incidenciaService.getMetrics(),
        });
        break;
      case '/bitacora':
        queryClient.prefetchQuery({
          queryKey: [BITACORA_QUERY_KEY, 'metrics'],
          queryFn: () => bitacoraService.getMetrics(),
        });
        break;
      case '/agente-arkora':
        queryClient.prefetchQuery({
          queryKey: [AGENTE_ARKORA_QUERY_KEY, ''],
          queryFn: () => agenteArkoraFrontendService.getAllState(),
        });
        break;
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-r border-slate-300 dark:border-slate-800/80 select-none transition-colors duration-200 relative">
      {/* Brand Header */}
      <div
        className={`flex items-center ${
          isCollapsed ? 'justify-center' : 'justify-between'
        } h-14 px-3 border-b border-slate-300 dark:border-slate-800/80 shrink-0 relative`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          {logoPrincipal ? (
            <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center p-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0">
              <img
                src={logoPrincipal}
                alt="Arkora Logo"
                className="w-full h-full object-contain rounded"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-lg shadow-sm shadow-blue-500/20 shrink-0">
              A
            </div>
          )}
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 transition-opacity duration-200">
              <span className="font-bold text-base text-slate-900 dark:text-white leading-tight tracking-wide truncate">
                Arkora
              </span>
              <span className="text-[9px] text-blue-600 dark:text-blue-400 font-semibold tracking-wider uppercase">
                {config.institucion.nombre?.split(' ')[0] || 'Diaconía'} TI
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className={`hidden md:flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            isCollapsed
              ? 'absolute -right-3 top-4 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 shadow-md z-50'
              : 'w-6 h-6 bg-slate-100 dark:bg-slate-800/60'
          }`}
          title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={onCloseMobile}
          className="md:hidden p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2 py-2.5 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              onMouseEnter={() => handlePrefetch(item.href)}
              onFocus={() => handlePrefetch(item.href)}
              className={`flex items-center gap-2.5 text-xs font-medium transition-all duration-150 group relative ${
                isCollapsed
                  ? 'justify-center w-10 h-10 mx-auto rounded-xl px-0'
                  : 'px-3 py-2 rounded-xl'
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                }`}
              />

              {!isCollapsed && (
                <span className="truncate flex-1">{item.label}</span>
              )}

              {/* Tooltip visible solo cuando la barra está colapsada */}
              {isCollapsed && (
                <div className="fixed left-16 z-50 hidden group-hover:block px-2.5 py-1 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap border border-slate-700 pointer-events-none">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Pinned Configuración at the bottom */}
      <div className="px-2 py-2 border-t border-slate-300 dark:border-slate-800/80 shrink-0">
        <Link
          href="/settings"
          onClick={onCloseMobile}
          className={`flex items-center gap-2.5 text-xs font-medium transition-all duration-150 group relative ${
            isCollapsed
              ? 'justify-center w-10 h-10 mx-auto rounded-xl px-0'
              : 'px-3 py-2 rounded-xl'
          } ${
            pathname === '/settings' || pathname.startsWith('/settings/')
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25 font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <Settings
            className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:rotate-45 ${
              pathname === '/settings' || pathname.startsWith('/settings/')
                ? 'text-white'
                : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
            }`}
          />
          {!isCollapsed && <span className="truncate flex-1">Configuración</span>}
          {isCollapsed && (
            <div className="fixed left-16 z-50 hidden group-hover:block px-2.5 py-1 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap border border-slate-700 pointer-events-none">
              Configuración
            </div>
          )}
        </Link>
      </div>

      {/* Footer Info */}
      <div className="p-2.5 border-t border-slate-300 dark:border-slate-800/80 shrink-0">
        <div
          className={`flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-800 ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          {!isCollapsed && (
            <div className="flex flex-col text-[11px] truncate leading-tight">
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                Arkora TI
              </span>
              <span className="text-[10px] text-slate-400">v1.0 • Diaconía</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block h-screen sticky top-0 transition-all duration-300 z-30 ${
          isCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        {content}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[80vw] h-full shadow-2xl z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
