// src/middleware.ts
// Protección global de rutas de Next.js App Router (Cookie Web + Bearer Móvil)
// Skill: nextjs-app-router-patterns, security-auditor

import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET debe estar definido en producción');
  }
  return new TextEncoder().encode(secret || 'fallback-dev-secret');
}

const COOKIE_NAME = 'arkora_session';

const PUBLIC_PAGE_ROUTES = ['/login'];
const PUBLIC_API_PREFIXES = [
  '/api/v1/auth/login',
  '/api/v1/auth/logout',
  '/api/v1/auth/mobile/login',
  '/api/v1/auth/mobile/refresh',
  '/api/v1/auth/mobile/logout',
  '/api/v1/config/branding',
  '/api/v1/agente-arkora/sync',
  '/api/v1/agente-arkora/download',
  '/api/v1/agente-arkora/branding',
  '/api/v1/app-movil/descargar',
  '/api/v1/app-movil/version-actual',
];

function applyCorsHeaders(request: NextRequest, response: NextResponse): NextResponse {
  const origin = request.headers.get('origin');
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Vary', 'Origin');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  } else {
    response.headers.set('Access-Control-Allow-Origin', '*');
  }
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept'
  );
  return response;
}

function extractBearer(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname.startsWith('/api/');

  // Preflight CORS para peticiones desde app móvil / vista previa Expo
  if (isApiRoute && request.method === 'OPTIONS') {
    return applyCorsHeaders(request, new NextResponse(null, { status: 204 }));
  }

  // Rutas públicas de páginas o assets
  if (
    PUBLIC_PAGE_ROUTES.some((r) => pathname.startsWith(r)) ||
    pathname.startsWith('/_next')
  ) {
    return NextResponse.next();
  }

  // Rutas públicas de API
  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return applyCorsHeaders(request, NextResponse.next());
  }

  // Extraer token desde cookie HttpOnly (web) o Authorization Bearer (app móvil)
  const cookieToken = request.cookies.get(COOKIE_NAME)?.value ?? null;
  const bearerToken = extractBearer(request.headers.get('authorization'));
  const token = cookieToken ?? bearerToken;

  if (!token) {
    if (isApiRoute) {
      return applyCorsHeaders(
        request,
        NextResponse.json(
          {
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'No autorizado. Inicie sesión.' },
          },
          { status: 401 }
        )
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.tokenType === 'apk_download') {
      throw new Error('Token exclusivo de descarga');
    }
    const nextRes = NextResponse.next();
    return isApiRoute ? applyCorsHeaders(request, nextRes) : nextRes;
  } catch {
    if (isApiRoute) {
      return applyCorsHeaders(
        request,
        NextResponse.json(
          {
            success: false,
            error: { code: 'TOKEN_EXPIRED', message: 'Sesión inválida o expirada' },
          },
          { status: 401 }
        )
      );
    }
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
