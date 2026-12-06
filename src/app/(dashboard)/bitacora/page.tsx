// src/app/(dashboard)/bitacora/page.tsx
// Redirección compatible hacia la vista unificada de Órdenes de Servicio filtrada por Bitácora Interna

import { redirect } from 'next/navigation';

export default function BitacoraRoute() {
  redirect('/work-orders?categoria=bitacora');
}
