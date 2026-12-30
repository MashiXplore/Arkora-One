// src/frontend/components/layout/Sidebar.tsx
// Componente de navegación lateral (Sidebar) compacto y limpio
// Skill: react-modernization, enterprise-ui-design

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Laptop,
  AlertTriangle,
  Wrench,
  FileText,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Settings,
  Cpu,
  Building2,
  Smartphone,
  X,
} from 'lucide-react';
import { equipoService } from '@/frontend/services/equipo.service';
import { funcionarioService } from '@/frontend/services/funcionario.service';
import { ordenService } from '@/frontend/services/orden.service';
import { incidenciaService } from '@/frontend/services/incidencia.service';
import { visitaService } from '@/frontend/services/visita.service';
import { appMovilFrontendService } from '@/frontend/services/app-movil.service';
import { dashboardService } from '@/frontend/services/dashboard.service';
import { userService } from '@/frontend/services/user.service';
import { agenteArkoraFrontendService } from '@/agente-arkora/frontend/services/agente-arkora.service';
import { EQUIPOS_QUERY_KEY } from '@/frontend/hooks/useEquipos';
import { FUNCIONARIOS_QUERY_KEY } from '@/frontend/hooks/useFuncionarios';
import { ORDENES_QUERY_KEY, INFORMES_QUERY_KEY } from '@/frontend/hooks/useOrdenes';
import { INCIDENCIAS_QUERY_KEY } from '@/frontend/hooks/useIncidencias';
import { VISITAS_QUERY_KEY } from '@/frontend/hooks/useVisitas';
import { APP_MOVIL_QUERY_KEY } from '@/frontend/hooks/useAppMovil';
import { DASHBOARD_QUERY_KEY } from '@/frontend/hooks/useDashboard';
import { USERS_QUERY_KEY } from '@/frontend/hooks/useUsers';
import { AGENTE_ARKORA_QUERY_KEY } from '@/agente-arkora/frontend/hooks/useAgenteArkora';
import { useConfig } from '@/frontend/hooks/useConfig';
import { useMyPermissions } from '@/frontend/hooks/useAuth';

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
    moduleSlug: 'dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Usuarios y Roles',
    href: '/users',
    moduleSlug: 'users',
    icon: Users,
  },
  {
    label: 'Funcionarios',
    href: '/funcionarios',
    moduleSlug: 'funcionarios',
    icon: UserCheck,
  },
  {
    label: 'Equipo',
    href: '/inventory',
    moduleSlug: 'inventory',
    icon: Laptop,
  },
  {
    label: 'Agente Arkora',
    href: '/agente-arkora',
    moduleSlug: 'agente-arkora',
    icon: Cpu,
  },
  {
    label: 'Órdenes de Servicio',
    href: '/work-orders',
    moduleSlug: 'work-orders',
    icon: Wrench,
  },
  {
    label: 'Informes Técnicos',
    href: '/informes',
    moduleSlug: 'informes',
    icon: FileText,
  },
  {
    label: 'Incidencias',
    href: '/incidents',
    moduleSlug: 'incidents',
    icon: AlertTriangle,
  },
  {
    label: 'Visitas a Agencias',
    href: '/visitas',
    moduleSlug: 'visitas',
    icon: Building2,
  },
  {
    label: 'App Móvil',
    href: '/app-movil',
    moduleSlug: 'app-movil',
    icon: Smartphone,
  },
  {
    label: 'Reportes',
    href: '/reports',
    moduleSlug: 'reports',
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
  const { isLoading: isPermLoading, isAdmin, canRead } = useMyPermissions();

  const visibleNavItems = isPermLoading
    ? []
    : isAdmin
      ? navItems
      : navItems.filter((item) => canRead(item.moduleSlug));

  const showSettings = !isPermLoading && (isAdmin || canRead('settings'));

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
        queryClient.prefetchQuery({
          queryKey: [EQUIPOS_QUERY_KEY, 'metrics'],
          queryFn: () => equipoService.getMetrics(),
        });
        break;
      case '/work-orders':
        queryClient.prefetchQuery({
          queryKey: [ORDENES_QUERY_KEY, 'unified-metrics'],
          queryFn: () => ordenService.getUnifiedMetrics(),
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
      case '/visitas':
        queryClient.prefetchQuery({
          queryKey: [VISITAS_QUERY_KEY, 'metrics'],
          queryFn: () => visitaService.getMetrics(),
        });
        break;
      case '/agente-arkora':
        queryClient.prefetchQuery({
          queryKey: [AGENTE_ARKORA_QUERY_KEY, ''],
          queryFn: () => agenteArkoraFrontendService.getAllState(),
        });
        break;
      case '/app-movil':
        queryClient.prefetchQuery({
          queryKey: [...APP_MOVIL_QUERY_KEY, 'estado'],
          queryFn: () => appMovilFrontendService.getEstadoIntegrado(),
        });
        break;
    }
  };

  const isSettingsActive = pathname === '/settings' || pathname.startsWith('/settings/');

  const content = (
    <div className="flex flex-col h-full bg-[#f4f3f2] dark:bg-[#1a1c1c] text-[#1a1c1c] dark:text-[#f1f0ef] border-r border-[#edebe9] dark:border-[#2f3130] select-none transition-colors duration-200 relative">
      {/* Brand Header */}
      <div
        className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'
          } h-12 px-3 border-b border-[#edebe9] dark:border-[#2f3130] shrink-0 relative`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          {logoPrincipal ? (
            <div className="w-7 h-7 rounded-[4px] overflow-hidden flex items-center justify-center p-0.5 bg-white dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] shadow-2xs shrink-0">
              <img
                src={logoPrincipal}
                alt="Arkora Logo"
                className="w-full h-full object-contain rounded-[2px]"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center w-7 h-7 rounded-[4px] bg-[#0078d4] text-white font-black text-sm shadow-xs shrink-0">
              A
            </div>
          )}
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 transition-opacity duration-200">
              <span className="font-bold text-sm text-[#1a1c1c] dark:text-[#f1f0ef] leading-tight tracking-tight truncate">
                Arkora
              </span>
              <span className="text-[9px] text-[#0078d4] dark:text-[#a3c9ff] font-semibold tracking-wider uppercase truncate">
                {config.institucion.nombre?.split(' ')[0] || 'Diaconía'} TI
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className={`hidden md:flex items-center justify-center rounded-[4px] text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c] dark:hover:text-white hover:bg-[#e9e8e7] dark:hover:bg-[#2f3130] transition-colors ${isCollapsed
            ? 'absolute -right-3 top-3.5 w-6 h-6 bg-white dark:bg-[#252726] border border-[#c0c7d4] dark:border-[#404752] shadow-md z-50'
            : 'w-6 h-6 bg-white/80 dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]'
            }`}
          title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Mobile Close Button */}
        <button
          onClick={onCloseMobile}
          className="md:hidden p-1 rounded-[4px] text-[#605e5c] dark:text-[#a19f9d] hover:bg-[#e9e8e7] dark:hover:bg-[#2f3130]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2 py-2.5 space-y-1 overflow-y-auto">
        {isPermLoading ? (
          <div className="space-y-1.5 px-1">
            {[...Array(5)].map((_, idx) => (
              <div
                key={idx}
                className="h-8 rounded-[4px] bg-[#edebe9] dark:bg-[#252726] animate-pulse"
              />
            ))}
          </div>
        ) : (
          visibleNavItems.map((item) => {
          const isActive =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`) ||
            (item.href === '/work-orders' && pathname === '/ordenes');
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              onMouseEnter={() => handlePrefetch(item.href)}
              onFocus={() => handlePrefetch(item.href)}
              className={`flex items-center gap-2.5 text-[13px] transition-all duration-150 group relative ${isCollapsed
                ? 'justify-center w-9 h-9 mx-auto rounded-[4px] px-0'
                : 'px-2.5 py-1.5 rounded-[4px]'
                } ${isActive
                  ? 'bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] dark:text-[#a3c9ff] font-semibold before:content-[\'\'] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:bg-[#0078d4] before:rounded-r shadow-2xs'
                  : 'text-[#404752] dark:text-[#c0c7d4] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-[#edebe9] dark:hover:bg-[#2f3130] font-normal'
                }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${isActive
                  ? 'text-[#0078d4] dark:text-[#a3c9ff]'
                  : 'text-[#605e5c] dark:text-[#a19f9d] group-hover:text-[#1a1c1c] dark:group-hover:text-[#f1f0ef]'
                  }`}
              />

              {!isCollapsed && (
                <span className="truncate flex-1">{item.label}</span>
              )}

              {/* Tooltip visible solo cuando la barra está colapsada */}
              {isCollapsed && (
                <div className="fixed left-16 z-50 hidden group-hover:block px-2.5 py-1 bg-[#1a1c1c] dark:bg-[#252726] text-white text-xs font-semibold rounded-[4px] shadow-xl whitespace-nowrap border border-[#404752] pointer-events-none">
                  {item.label}
                </div>
              )}
            </Link>
          );
          })
        )}
      </nav>

      {/* Pinned Configuración at the bottom */}
      {showSettings && (
      <div className="px-2 py-2 border-t border-[#edebe9] dark:border-[#2f3130] shrink-0">
        <Link
          href="/settings"
          onClick={onCloseMobile}
          className={`flex items-center gap-2.5 text-[13px] transition-all duration-150 group relative ${isCollapsed
            ? 'justify-center w-9 h-9 mx-auto rounded-[4px] px-0'
            : 'px-2.5 py-1.5 rounded-[4px]'
            } ${isSettingsActive
              ? 'bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] dark:text-[#a3c9ff] font-semibold before:content-[\'\'] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:bg-[#0078d4] before:rounded-r shadow-2xs'
              : 'text-[#404752] dark:text-[#c0c7d4] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-[#edebe9] dark:hover:bg-[#2f3130] font-normal'
            }`}
        >
          <Settings
            className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:rotate-45 ${isSettingsActive
              ? 'text-[#0078d4] dark:text-[#a3c9ff]'
              : 'text-[#605e5c] dark:text-[#a19f9d] group-hover:text-[#1a1c1c] dark:group-hover:text-[#f1f0ef]'
              }`}
          />
          {!isCollapsed && <span className="truncate flex-1">Configuración</span>}
          {isCollapsed && (
            <div className="fixed left-16 z-50 hidden group-hover:block px-2.5 py-1 bg-[#1a1c1c] dark:bg-[#252726] text-white text-xs font-semibold rounded-[4px] shadow-xl whitespace-nowrap border border-[#404752] pointer-events-none">
              Configuración
            </div>
          )}
        </Link>
      </div>
      )}

      {/* Footer Info */}
      <div className="p-2.5 border-t border-[#edebe9] dark:border-[#2f3130] shrink-0">
        <div
          className={`flex items-center gap-2 p-2 rounded-[4px] bg-white dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] ${isCollapsed ? 'justify-center' : ''
            }`}
        >
          <ShieldCheck className="w-4 h-4 text-[#107c10] dark:text-emerald-400 shrink-0" />
          {!isCollapsed && (
            <div className="flex flex-col text-[11px] truncate leading-tight">
              <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">
                Arkora TI
              </span>
              <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                v1.0 • Diaconía
              </span>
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
        className={`hidden md:block h-screen sticky top-0 transition-all duration-300 z-30 ${isCollapsed ? 'w-16' : 'w-[240px]'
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
