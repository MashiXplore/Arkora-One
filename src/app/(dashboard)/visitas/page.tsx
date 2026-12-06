// src/app/(dashboard)/visitas/page.tsx
// Ruta principal del módulo de Visitas a Agencias e Informes de Visita Técnica

import { VisitasPage } from '@/frontend/components/modules/visitas/VisitasPage';

export const metadata = {
  title: 'Visitas a Agencias | Arkora',
  description: 'Registro de visitas técnicas a agencias, mantenimiento preventivo, incidencias e informes PDF',
};

export default function VisitasRoute() {
  return <VisitasPage />;
}
