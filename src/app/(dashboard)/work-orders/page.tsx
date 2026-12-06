// src/app/(dashboard)/work-orders/page.tsx
// Ruta principal del módulo unificado de Órdenes de Servicio

import { OrdenesPage } from '@/frontend/components/modules/ordenes/OrdenesPage';
import type { CategoriaOperacionOrden } from '@/types/orden.types';

export const metadata = {
  title: 'Órdenes de Servicio | Arkora',
  description:
    'Gestión unificada de órdenes de servicio, asignaciones y custodia, y bitácora técnica de TI',
};

function resolveInitialCategoria(raw?: string | string[]): CategoriaOperacionOrden | '' {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === 'servicio' || val === 'asignacion' || val === 'bitacora') return val;
  if (val === 'asignaciones') return 'asignacion';
  return '';
}

export default async function WorkOrdersRoute({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string | string[]; tab?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialCategoria = resolveInitialCategoria(params.categoria ?? params.tab);

  return <OrdenesPage initialCategoria={initialCategoria} />;
}
