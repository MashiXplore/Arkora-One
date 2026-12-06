// src/app/(dashboard)/incidents/page.tsx
// Ruta principal del módulo de Incidencias e Histórico 360° de Equipos TI

import { IncidenciasPage } from '@/frontend/components/modules/incidencias/IncidenciasPage';

export const metadata = {
  title: 'Incidencias e Histórico | Arkora',
  description: 'Registro de fallas TI e historial unificado 360° de activos informáticos',
};

export default function IncidentsRoute() {
  return <IncidenciasPage />;
}
