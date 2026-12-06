// src/backend/middleware/auth.middleware.ts
// Verificación de sesión JWT dual (Cookie HttpOnly Web + Authorization Bearer Móvil)
// Skill: security-auditor, typescript-pro

import { jwtVerify, SignJWT } from 'jose';
import { cookies, headers } from 'next/headers';
import type { NextRequest } from 'next/server';
import { prisma } from '@/backend/db/prisma';
import type { AuthSession } from '@/types/user.types';

function resolveJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET debe estar definido en producción');
  }
  return new TextEncoder().encode(secret || 'fallback-dev-secret');
}

const COOKIE_NAME = 'arkora_session';
export const MOBILE_ACCESS_TTL_SECONDS = 30 * 60; // 30 minutos

interface MobileTokenClaims extends AuthSession {
  dispositivoId?: number;
  tokenType?: 'web_session' | 'mobile_access' | 'apk_download';
}

// Caché corta (10 s) de estado de revocación de dispositivos móviles
const deviceRevokedCache = new Map<number, { revoked: boolean; expiresAt: number }>();

export function invalidateDeviceAuthCache(dispositivoId?: number): void {
  if (typeof dispositivoId === 'number') {
    deviceRevokedCache.delete(dispositivoId);
  } else {
    deviceRevokedCache.clear();
  }
}

async function isMobileDeviceRevoked(dispositivoId: number): Promise<boolean> {
  const now = Date.now();
  const cached = deviceRevokedCache.get(dispositivoId);
  if (cached && cached.expiresAt > now) {
    return cached.revoked;
  }

  try {
    const disp = await prisma.dispositivoMovil.findUnique({
      where: { id: dispositivoId },
      select: { revocado: true, usuario: { select: { isActive: true } } },
    });
    const revoked = !disp || disp.revocado || !disp.usuario.isActive;
    deviceRevokedCache.set(dispositivoId, { revoked, expiresAt: now + 10_000 });
    return revoked;
  } catch {
    return false;
  }
}

/** Firma y genera un token JWT para la sesión web */
export async function signSession(payload: AuthSession): Promise<string> {
  return new SignJWT({ ...payload, tokenType: 'web_session' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN ?? '8h')
    .sign(resolveJwtSecret());
}

/** Firma y genera un access token corto para la aplicación móvil */
export async function signMobileAccessToken(
  payload: AuthSession,
  dispositivoId: number
): Promise<string> {
  return new SignJWT({
    ...payload,
    dispositivoId,
    tokenType: 'mobile_access',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MOBILE_ACCESS_TTL_SECONDS}s`)
    .sign(resolveJwtSecret());
}

/** Firma un token temporal (24 h) para descarga de APK mediante código QR */
export async function signApkDownloadToken(versionId: number): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const token = await new SignJWT({
    versionId,
    tokenType: 'apk_download',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(resolveJwtSecret());

  return { token, expiresAt };
}

/** Verifica un token temporal de descarga de APK */
export async function verifyApkDownloadToken(
  token: string,
  expectedVersionId: number
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, resolveJwtSecret());
    return (
      payload.tokenType === 'apk_download' && Number(payload.versionId) === expectedVersionId
    );
  } catch {
    return false;
  }
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

/** Verifica un token JWT crudo y valida revocación si proviene de un dispositivo móvil */
export async function verifyRawSessionToken(
  token: string
): Promise<(AuthSession & { dispositivoId?: number }) | null> {
  try {
    const { payload } = await jwtVerify(token, resolveJwtSecret());
    const claims = payload as unknown as MobileTokenClaims;

    if (claims.tokenType === 'apk_download') {
      return null;
    }

    if (!claims.userId || !claims.role) {
      return null;
    }

    if (claims.tokenType === 'mobile_access' && typeof claims.dispositivoId === 'number') {
      const revoked = await isMobileDeviceRevoked(claims.dispositivoId);
      if (revoked) return null;
    }

    return {
      userId: Number(claims.userId),
      name: String(claims.name ?? ''),
      username: claims.username ? String(claims.username) : undefined,
      email: String(claims.email ?? ''),
      avatar: claims.avatar ?? null,
      role: claims.role,
      isActive: Boolean(claims.isActive),
      dispositivoId: claims.dispositivoId,
    };
  } catch {
    return null;
  }
}

/**
 * Verifica y decodifica la sesión actual desde:
 * 1) Cookie HttpOnly `arkora_session` (Web)
 * 2) Header `Authorization: Bearer <token>` (App Android / clientes API)
 */
export async function verifySession(
  request?: NextRequest
): Promise<(AuthSession & { dispositivoId?: number }) | null> {
  try {
    let token: string | null = null;

    if (request) {
      token =
        request.cookies.get(COOKIE_NAME)?.value ??
        extractBearerToken(request.headers.get('authorization'));
    } else {
      const cookieStore = await cookies();
      token = cookieStore.get(COOKIE_NAME)?.value ?? null;

      if (!token) {
        const headerStore = await headers();
        token = extractBearerToken(headerStore.get('authorization'));
      }
    }

    if (!token) return null;
    return await verifyRawSessionToken(token);
  } catch {
    return null;
  }
}

export { COOKIE_NAME };
