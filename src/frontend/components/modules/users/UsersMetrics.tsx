// src/frontend/components/modules/users/UsersMetrics.tsx
// Métricas ejecutivas de Usuarios y Roles - Fluent UI v9 / SharePoint Migration Enterprise
// Skill: react-modernization

'use client';

import { Users, UserCheck, UserX, PieChart as PieIcon, BarChart2 } from 'lucide-react';
import { useUserMetrics } from '@/frontend/hooks/useUsers';

interface RoleMetricItem {
  roleId: number;
  roleName: string;
  count: number;
}

interface UserMetricsResponse {
  total: number;
  active: number;
  inactive: number;
  byRole?: RoleMetricItem[];
}

export function UsersMetrics() {
  const { data, isLoading } = useUserMetrics();

  const metrics: UserMetricsResponse =
    data && 'success' in data && data.success && data.data
      ? (data.data as UserMetricsResponse)
      : { total: 0, active: 0, inactive: 0, byRole: [] };

  const total = metrics.total || 0;
  const activeCount = metrics.active || 0;
  const inactiveCount = metrics.inactive || 0;

  const activePercent = total > 0 ? Math.round((activeCount / total) * 100) : 0;
  const inactivePercent = total > 0 ? Math.round((inactiveCount / total) * 100) : 0;

  // Proporciones SVG Donut Chart (circunferencia r=36 -> 226.19)
  const circumference = 2 * Math.PI * 36;
  const activeStroke = (activePercent / 100) * circumference;
  const inactiveStroke = (inactivePercent / 100) * circumference;

  const roleMetrics: RoleMetricItem[] =
    metrics.byRole && metrics.byRole.length > 0
      ? metrics.byRole
      : [
          { roleId: 1, roleName: 'Administrador', count: 0 },
          { roleId: 2, roleName: 'Técnico', count: 0 },
          { roleId: 3, roleName: 'Supervisor', count: 0 },
          { roleId: 4, roleName: 'Solicitante', count: 0 },
        ];

  const maxRoleCount = Math.max(...roleMetrics.map((r: RoleMetricItem) => r.count), 1);

  // Paleta Enterprise Fluent: Primary #0078d4, SharePoint Purple #8764b8, Teal #028388, Neutral #605e5c
  const roleStyles: Record<string, { bg: string; text: string; hex: string }> = {
    Administrador: { bg: 'bg-[#8764b8]', text: 'text-[#8764b8]', hex: '#8764b8' },
    ADMINISTRADOR: { bg: 'bg-[#8764b8]', text: 'text-[#8764b8]', hex: '#8764b8' },
    Técnico: { bg: 'bg-[#0078d4]', text: 'text-[#0078d4]', hex: '#0078d4' },
    TECNICO: { bg: 'bg-[#0078d4]', text: 'text-[#0078d4]', hex: '#0078d4' },
    Supervisor: { bg: 'bg-[#028388]', text: 'text-[#028388]', hex: '#028388' },
    SUPERVISOR: { bg: 'bg-[#028388]', text: 'text-[#028388]', hex: '#028388' },
    Solicitante: { bg: 'bg-[#605e5c]', text: 'text-[#605e5c]', hex: '#605e5c' },
    SOLICITANTE: { bg: 'bg-[#605e5c]', text: 'text-[#605e5c]', hex: '#605e5c' },
  };

  return (
    <div className="space-y-3">
      {/* Fila 1: Tarjetas Resumen KPI con elevación Level 1 (6px radius, border #edebe9) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Card 1: Total Cuentas */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Total Cuentas
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef] leading-tight">
              {isLoading ? '—' : total}
            </div>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">
              Identidades registradas en el directorio
            </span>
          </div>
          {/* Fluent Thick Progress Bar (8px height, pill caps) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div className="h-full bg-[#0078d4] rounded-full transition-all duration-500 w-full" />
          </div>
        </div>

        {/* Card 2: Usuarios Activos */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Cuentas Habilitadas
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#dff6dd] dark:bg-[#107c10]/20 text-[#107c10] dark:text-[#a8e5a7] border border-[#a8e5a7] dark:border-[#107c10]/40">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#107c10] dark:text-[#a8e5a7] leading-tight">
                {isLoading ? '—' : activeCount}
              </span>
              <span className="text-xs font-semibold text-[#107c10] dark:text-[#a8e5a7] bg-[#dff6dd] dark:bg-[#107c10]/30 px-2 py-0.5 rounded-[4px] border border-[#a8e5a7]/60">
                {isLoading ? '—' : `${activePercent}%`}
              </span>
            </div>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">
              Sesión y autenticación permitida
            </span>
          </div>
          {/* Fluent Thick Progress Bar (8px height) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#107c10] rounded-full transition-all duration-500"
              style={{ width: `${activePercent}%` }}
            />
          </div>
        </div>

        {/* Card 3: Usuarios Inactivos */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider block">
              Cuentas Bloqueadas / Inactivas
            </span>
            <div className="p-1.5 rounded-[4px] bg-[#fde7e9] dark:bg-[#d83b01]/20 text-[#d83b01] dark:text-[#ffaa8a] border border-[#f3b2b8] dark:border-[#d83b01]/40">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#d83b01] dark:text-[#ffaa8a] leading-tight">
                {isLoading ? '—' : inactiveCount}
              </span>
              <span className="text-xs font-semibold text-[#d83b01] dark:text-[#ffaa8a] bg-[#fde7e9] dark:bg-[#d83b01]/30 px-2 py-0.5 rounded-[4px] border border-[#f3b2b8]/60">
                {isLoading ? '—' : `${inactivePercent}%`}
              </span>
            </div>
            <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] block mt-0.5">
              Acceso restringido o revocado
            </span>
          </div>
          {/* Fluent Thick Progress Bar (8px height) */}
          <div className="w-full h-2 bg-[#f4f3f2] dark:bg-[#252726] rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#d83b01] rounded-full transition-all duration-500"
              style={{ width: `${inactivePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Fila 2: Gráficos Visuales de Composición Donut y Distribución de Roles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Gráfico 1: Estado de Accesos Donut */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-2 mb-2">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-[#0078d4]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1a1c1c] dark:text-[#f1f0ef]">
                Composición de Estado de Accesos
              </h2>
            </div>
            <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Proporción</span>
          </div>

          <div className="flex items-center justify-around gap-4 py-1">
            {/* SVG Donut Ring */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 90 90">
                {/* Background Ring */}
                <circle
                  cx="45"
                  cy="45"
                  r="36"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-[#edebe9] dark:text-[#2f3130]"
                  fill="transparent"
                />
                {/* Inactive Arc */}
                {inactiveCount > 0 && (
                  <circle
                    cx="45"
                    cy="45"
                    r="36"
                    stroke="#d83b01"
                    strokeWidth="8"
                    strokeDasharray={`${inactiveStroke} ${circumference}`}
                    strokeDashoffset={0}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700"
                  />
                )}
                {/* Active Arc */}
                {activeCount > 0 && (
                  <circle
                    cx="45"
                    cy="45"
                    r="36"
                    stroke="#107c10"
                    strokeWidth="8"
                    strokeDasharray={`${activeStroke} ${circumference}`}
                    strokeDashoffset={-inactiveStroke}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700"
                  />
                )}
              </svg>
              {/* Etiqueta Central */}
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-lg font-bold text-[#1a1c1c] dark:text-[#f1f0ef] leading-none">
                  {total}
                </span>
                <span className="text-[9px] font-medium text-[#605e5c] dark:text-[#a19f9d]">Total</span>
              </div>
            </div>

            {/* Leyenda Fluent */}
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex items-center justify-between p-2 rounded-[4px] bg-[#dff6dd]/60 dark:bg-[#107c10]/20 border border-[#a8e5a7]/80">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#107c10]" />
                  <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">Habilitados</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-[#107c10] dark:text-[#a8e5a7]">{activeCount}</span>
                  <span className="text-[10px] text-[#605e5c]">({activePercent}%)</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-[4px] bg-[#fde7e9]/60 dark:bg-[#d83b01]/20 border border-[#f3b2b8]/80">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#d83b01]" />
                  <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">Bloqueados</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-[#d83b01] dark:text-[#ffaa8a]">{inactiveCount}</span>
                  <span className="text-[10px] text-[#605e5c]">({inactivePercent}%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Gráfico 2: Distribución de Roles (Barras con SharePoint Purple y Fluent Blue) */}
        <div className="p-3.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-2 mb-2">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#8764b8]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1a1c1c] dark:text-[#f1f0ef]">
                Distribución de Usuarios por Rol (RBAC)
              </h2>
            </div>
            <span className="text-[10px] font-semibold text-[#8764b8]">M365 Security</span>
          </div>

          {/* Barras verticales */}
          <div className="grid grid-cols-4 gap-2 items-end h-28 pt-2 px-1">
            {roleMetrics.map((r: RoleMetricItem) => {
              const heightPercent = Math.max(12, Math.round((r.count / maxRoleCount) * 100));
              const styleConfig = roleStyles[r.roleName] || roleStyles['Solicitante'];

              return (
                <div key={r.roleId || r.roleName} className="flex flex-col items-center h-full justify-end group">
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef] mb-1">
                    {r.count}
                  </span>

                  <div className="w-full bg-[#f4f3f2] dark:bg-[#252726] rounded-t-[4px] h-full max-h-20 flex items-end p-0.5">
                    <div
                      className={`w-full rounded-t-[3px] ${styleConfig.bg} transition-all duration-500 group-hover:brightness-110 shadow-2xs`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>

                  <span className="text-[11px] font-medium text-[#605e5c] dark:text-[#a19f9d] mt-1.5 truncate max-w-full text-center">
                    {r.roleName === 'Administrador' ? 'Admin' : r.roleName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
