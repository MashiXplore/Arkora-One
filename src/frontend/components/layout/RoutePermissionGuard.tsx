// src/frontend/components/layout/RoutePermissionGuard.tsx
// Guard de rutas RBAC: redirige automáticamente al módulo principal permitido si el rol no tiene acceso
// Skill: security-auditor, react-modernization

'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldAlert, LogOut } from 'lucide-react';
import { useAuth, useMyPermissions, resolveModuleSlugFromPath } from '@/frontend/hooks/useAuth';
import { Button } from '@/frontend/components/ui';

export function RoutePermissionGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const { isLoading, isAdmin, canRead, firstAllowedHref, session } = useMyPermissions();

  const requiredSlug = resolveModuleSlugFromPath(pathname);
  const isAllowed = !requiredSlug || isAdmin || canRead(requiredSlug);

  useEffect(() => {
    if (isLoading || !session) return;
    if (!isAllowed && firstAllowedHref && firstAllowedHref !== pathname) {
      router.replace(firstAllowedHref);
    }
  }, [isLoading, session, isAllowed, firstAllowedHref, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 rounded-full border-2 border-[#0078d4] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (session && !isAllowed) {
    // Si tiene al menos un módulo permitido, mostramos spinner mientras se ejecuta router.replace
    if (firstAllowedHref && firstAllowedHref !== pathname) {
      return (
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-6 h-6 rounded-full border-2 border-[#0078d4] border-t-transparent animate-spin" />
        </div>
      );
    }

    // Caso extremo: rol recién creado sin ningún módulo habilitado todavía
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="max-w-md w-full bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-6 text-center space-y-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <div className="w-10 h-10 rounded-[6px] bg-[#fde7e9] dark:bg-rose-950/50 text-[#ba1a1a] dark:text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Sin módulos asignados
            </h2>
            <p className="text-xs text-[#605e5c] dark:text-[#a19f9d]">
              Tu rol (<strong>{session.role}</strong>) aún no tiene módulos habilitados. Solicita al Administrador que asigne los permisos correspondientes.
            </p>
          </div>
          <div className="pt-1 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              onClick={() => logout()}
            >
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
