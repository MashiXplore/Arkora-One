// src/app/(dashboard)/reports/page.tsx
// Ruta del módulo de Reportes y Auditoría en el dashboard de Arkora TI
// Skill: nextjs-app-router-patterns

import { ReportsPage } from '@/frontend/components/modules/reports/ReportsPage';

export const metadata = {
  title: 'Centro de Reportes y Auditoría | Arkora',
  description: 'Generación, analítica y exportación de reportes oficiales de inventario, dotación y mantenimiento',
};

export default function ReportsRoute() {
  return <ReportsPage />;
}
