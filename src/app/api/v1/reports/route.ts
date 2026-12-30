// src/app/api/v1/reports/route.ts
// GET /api/v1/reports — Generación y consulta de reportes con filtros analíticos
// Skills: api-design-principles, security-auditor, typescript-pro

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/backend/middleware/auth.middleware';
import { requirePermission } from '@/backend/middleware/permission.middleware';
import { reportService } from '@/backend/services/report.service';
import { getReportQuerySchema } from '@/backend/validators/report.validator';

export async function GET(request: NextRequest) {
  try {
    const session = await verifySession();
    const denied = await requirePermission(session, 'reports', 'read');
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const rawParams = Object.fromEntries(searchParams.entries());

    const parseResult = getReportQuerySchema.safeParse(rawParams);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Parámetros de reporte inválidos',
            details: parseResult.error.flatten(),
          },
        },
        { status: 400 }
      );
    }

    const reportData = await reportService.generateReport(parseResult.data);

    return NextResponse.json({
      success: true,
      data: reportData,
      pagination: {
        total: reportData.total,
        page: parseResult.data.page,
        pageSize: parseResult.data.pageSize,
        totalPages: Math.ceil(reportData.total / parseResult.data.pageSize),
      },
      message: 'Reporte generado correctamente',
    });
  } catch (error) {
    console.error('Error generando reporte:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Error interno al generar el reporte',
        },
      },
      { status: 500 }
    );
  }
}
