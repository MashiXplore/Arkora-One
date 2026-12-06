// src/frontend/components/layout/Navbar.tsx
// Componente de barra superior (Navbar) compacto con selector de Tema Claro/Oscuro
// Skill: react-modernization, enterprise-ui-design

'use client';

import { useState, useEffect } from 'react';
import { Menu, LogOut, ShieldAlert, Sun, Moon } from 'lucide-react';
import { useAuth } from '@/frontend/hooks/useAuth';
import { useTheme } from '@/frontend/context/ThemeContext';
import { useConfig } from '@/frontend/hooks/useConfig';

interface NavbarProps {
  onOpenMobileSidebar: () => void;
}

export function Navbar({ onOpenMobileSidebar }: NavbarProps) {
  const { session, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { config } = useConfig();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Sincronización dinámica e inmediata del Favicon en la pestaña del navegador
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const logoToUse =
      config.institucion.usarLogoSistemaComoPrincipal !== false
        ? config.institucion.logoSistema || config.institucion.logoInformes
        : config.institucion.logoSistema;

    if (logoToUse) {
      try {
        const oldIcons = document.querySelectorAll("link[rel*='icon']");
        oldIcons.forEach((el) => el.remove());

        const newLink = document.createElement('link');
        newLink.rel = 'shortcut icon';
        newLink.type = logoToUse.startsWith('data:image/svg')
          ? 'image/svg+xml'
          : logoToUse.startsWith('data:image/webp')
          ? 'image/webp'
          : 'image/png';
        newLink.href = logoToUse;
        document.head.appendChild(newLink);
      } catch (e) {
        console.warn('[Navbar] No se pudo actualizar el favicon:', e);
      }
    }
  }, [
    config.institucion.logoSistema,
    config.institucion.logoInformes,
    config.institucion.usarLogoSistemaComoPrincipal,
  ]);

  const logoToDisplay =
    config.institucion.usarLogoSistemaComoPrincipal !== false
      ? config.institucion.logoSistema || config.institucion.logoInformes
      : config.institucion.logoSistema;

  // Iniciales para el Avatar
  const initials = session?.name
    ? session.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AD';

  return (
    <header className="sticky top-0 z-20 h-12 bg-white dark:bg-[#1a1c1c] border-b border-[#edebe9] dark:border-[#2f3130] px-4 md:px-5 flex items-center justify-between transition-colors duration-200 shrink-0">
      {/* Lado Izquierdo: Botón Menú Móvil & Identificador */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-1.5 rounded-[4px] text-[#605e5c] hover:text-[#1a1c1c] hover:bg-[#f4f3f2] dark:text-[#c0c7d4] dark:hover:text-white dark:hover:bg-[#2f3130] transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          {logoToDisplay && (
            <img
              src={logoToDisplay}
              alt="Logo"
              className="w-5 h-5 object-contain rounded-[4px] shrink-0"
            />
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0078d4] dark:text-[#a3c9ff] bg-[#eff6fc] dark:bg-[#002e5a]/50 px-2 py-0.5 rounded-[4px] border border-[#c7e0f4] dark:border-[#004883] truncate max-w-[140px] sm:max-w-none">
            {config.institucion.nombre || 'Diaconía FRIF'}
          </span>
          <span className="text-xs font-semibold text-[#404752] dark:text-[#c0c7d4] hidden sm:inline">
            Sistema Arkora TI
          </span>
        </div>
      </div>

      {/* Lado Derecho: Switch Tema Claro/Oscuro + Usuario & Menú desplegable */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Toggle de Modo Claro / Modo Oscuro */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-[4px] text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c] dark:hover:text-white hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] transition-colors relative group"
          title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          aria-label="Alternar tema"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform duration-200 group-hover:rotate-45" />
          ) : (
            <Moon className="w-4 h-4 text-[#404752] transition-transform duration-200 group-hover:-rotate-12" />
          )}
        </button>

        {/* Separador vertical */}
        <div className="h-5 w-px bg-[#edebe9] dark:bg-[#2f3130] hidden sm:block" />

        {/* Dropdown de Usuario */}
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2.5 p-1 rounded-full hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0078d4]/40"
          >
            {/* Badge de Rol */}
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-[4px] text-[11px] font-semibold uppercase tracking-wider bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
              {session?.role ?? 'ADMINISTRADOR'}
            </span>

            {/* Avatar */}
            <div className="w-7 h-7 rounded-full bg-[#0078d4] text-white font-semibold text-xs flex items-center justify-center shadow-xs shrink-0">
              {initials}
            </div>
          </button>

          {/* Menú desplegable */}
          {isDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setIsDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#1f2120] rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.08)] border border-[#edebe9] dark:border-[#2f3130] p-2 z-40 divide-y divide-[#edebe9] dark:divide-[#2f3130]">
                {/* Info del usuario */}
                <div className="px-3 py-2">
                  <p className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">
                    {session?.name ?? 'Administrador Diaconía'}
                  </p>
                  <p className="text-xs text-[#605e5c] dark:text-[#a19f9d] truncate mt-0.5">
                    {session?.email ?? 'admin@diaconia.org.bo'}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/50 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 text-xs font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Sesión Activa</span>
                  </div>
                </div>

                {/* Selección directa de Tema */}
                <div className="py-2 px-3 space-y-1">
                  <span className="text-[10px] font-bold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block mb-1">
                    Tema visual
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-[#f4f3f2] dark:bg-[#252726] p-1 rounded-[4px]">
                    <button
                      onClick={() => {
                        if (theme !== 'light') toggleTheme();
                      }}
                      className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded-[4px] text-xs font-semibold transition-colors ${
                        theme === 'light'
                          ? 'bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-white shadow-2xs'
                          : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                      <span>Claro</span>
                    </button>
                    <button
                      onClick={() => {
                        if (theme !== 'dark') toggleTheme();
                      }}
                      className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded-[4px] text-xs font-semibold transition-colors ${
                        theme === 'dark'
                          ? 'bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-white shadow-2xs'
                          : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5 text-[#0078d4]" />
                      <span>Oscuro</span>
                    </button>
                  </div>
                </div>

                {/* Acciones */}
                <div className="pt-1.5">
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-sm font-medium text-[#ba1a1a] dark:text-rose-400 hover:bg-[#fde7e9]/60 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
