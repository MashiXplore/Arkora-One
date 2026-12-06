// src/app/api/v1/ordenes/unified/route.ts
// GET /api/v1/ordenes/unified — Lista unificada paginada (Servicio Técnico + Asignaciones + Bitácora)
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { ordenUnifiedService } from '@/backend/services/orden-unified.service';
import type { CategoriaOperacionOrden, Prioridad } from '@/types/orden.types';

const VALID_CATEGORIAS: CategoriaOperacionOrden[] = ['servicio', 'asignacion', 'bitacora'];
const VALID_PRIORIDADES: Prioridad[] = ['baja', 'media', 'alta', 'urgente'];

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'work-orders', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') ?? '10')));
    const search = searchParams.get('search') ?? undefined;
    const rawCat = searchParams.get('categoria') as CategoriaOperacionOrden | null;
    const categoria = rawCat && VALID_CATEGORIAS.includes(rawCat) ? rawCat : undefined;
    const subtipo = searchParams.get('subtipo') ?? undefined;
    const estado = searchParams.get('estado') ?? undefined;
    const rawPrio = searchParams.get('prioridad') as Prioridad | null;
    const prioridad = rawPrio && VALID_PRIORIDADES.includes(rawPrio) ? rawPrio : undefined;

    const { items, pagination } = await ordenUnifiedService.getUnifiedOperaciones({
      page,
      pageSize,
      search,
      categoria,
      subtipo,
      estado,
      prioridad,
    });

    return NextResponse.json({
      success: true,
      data: items,
      pagination,
      message: 'Operaciones obtenidas correctamente',
    });
  } catch (error) {
    console.error('[GET /api/v1/ordenes/unified]', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'Error interno del servidor' } },
      { status: 500 }
    );
  }
}
