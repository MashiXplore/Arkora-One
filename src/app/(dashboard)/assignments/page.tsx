// src/app/(dashboard)/assignments/page.tsx
// Redirección compatible hacia la vista unificada de Órdenes de Servicio filtrada por Asignación / Custodia

import { redirect } from 'next/navigation';

export default function AssignmentsRoute() {
  redirect('/work-orders?categoria=asignacion');
}
