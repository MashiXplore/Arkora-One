// src/backend/utils/api-error.ts
// Helper centralizado de respuestas HTTP estándar para Route Handlers (Regla 3 AGENTS.md)

import { NextResponse } from 'next/server';
import { VisitaServiceError } from '@/backend/services/visita.service';

export function unauthorizedResponse() {
  return NextResponse.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: 'No autorizado' } },
    { status: 401 }
  );
}

export function validationErrorResponse(message: string) {
  return NextResponse.json(
    { success: false, error: { code: 'VALIDATION_ERROR', message } },
    { status: 400 }
  );
}

export function handleVisitaApiError(context: string, error: unknown) {
  if (error instanceof VisitaServiceError) {
    return NextResponse.json(
      { success: false, error: { code: error.code, message: error.message } },
      { status: error.statusCode }
    );
  }

  console.error(`[${context}]`, error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Error interno del servidor',
      },
    },
    { status: 500 }
  );
}
