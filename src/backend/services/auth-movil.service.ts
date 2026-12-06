// src/backend/services/auth-movil.service.ts
// Lógica de autenticación móvil con tokens Bearer cortos + Refresh Token rotativo (SHA-256)

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { userRepository } from '@/backend/repositories/user.repository';
import { authMovilRepository } from '@/backend/repositories/auth-movil.repository';
import {
  invalidateDeviceAuthCache,
  MOBILE_ACCESS_TTL_SECONDS,
  signMobileAccessToken,
} from '@/backend/middleware/auth.middleware';
import { getPermisosForRole } from '@/backend/middleware/permission.middleware';
import type { MobileLoginInput } from '@/backend/validators/app-movil.validator';
import type { MobileLoginResponse } from '@/types/app-movil.types';
import type { UserRole } from '@/types/user.types';

const REFRESH_TTL_DAYS = 30;

export class AuthMovilError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 401, code = 'AUTH_ERROR') {
    super(message);
    this.name = 'AuthMovilError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateRawRefreshToken(): string {
  return crypto.randomBytes(48).toString('hex');
}

export const authMovilService = {
  async login(input: MobileLoginInput, ipUltimo: string | null): Promise<MobileLoginResponse> {
    const user = await userRepository.findByIdentifierWithHash(input.email);
    if (!user || !user.isActive) {
      throw new AuthMovilError('Credenciales inválidas o cuenta inactiva', 401, 'INVALID_CREDENTIALS');
    }

    const validPassword = await bcrypt.compare(input.password, user.passwordHash);
    if (!validPassword) {
      throw new AuthMovilError('Credenciales inválidas o cuenta inactiva', 401, 'INVALID_CREDENTIALS');
    }

    const existingDevice = await authMovilRepository.findDispositivo(
      user.id,
      input.dispositivo.device_id
    );
    if (existingDevice?.revocado) {
      throw new AuthMovilError(
        'Este dispositivo fue revocado por el Administrador de TI',
        403,
        'DEVICE_REVOKED'
      );
    }

    const dispositivo = await authMovilRepository.upsertDispositivoLogin(
      user.id,
      input.dispositivo,
      ipUltimo
    );
    invalidateDeviceAuthCache(dispositivo.id);

    const rawRefresh = generateRawRefreshToken();
    const refreshHash = hashRefreshToken(rawRefresh);
    const expiraEn = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await authMovilRepository.createSesion(dispositivo.id, refreshHash, expiraEn);

    const roleName = (user.role?.name ?? 'Solicitante') as UserRole;
    // Importante: nunca incrustar `avatar` (base64 grande) dentro del JWT para evitar HTTP 431
    const accessToken = await signMobileAccessToken(
      {
        userId: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatar: null,
        role: roleName,
        isActive: user.isActive,
      },
      dispositivo.id
    );

    const permisos = await getPermisosForRole(roleName);

    return {
      accessToken,
      refreshToken: rawRefresh,
      expiresInSeconds: MOBILE_ACCESS_TTL_SECONDS,
      dispositivoId: dispositivo.id,
      user: {
        userId: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatar: user.avatar ?? null,
        role: roleName,
        roleId: user.roleId,
      },
      permisos,
    };
  },

  async refresh(
    rawRefreshToken: string,
    appVersion?: string | null,
    ipUltimo?: string | null
  ): Promise<MobileLoginResponse> {
    const hash = hashRefreshToken(rawRefreshToken);
    const sesion = await authMovilRepository.findSesionByRefreshHash(hash);

    if (!sesion || sesion.revocada_en || sesion.expira_en.getTime() <= Date.now()) {
      throw new AuthMovilError('La sesión expiró. Vuelva a iniciar sesión.', 401, 'REFRESH_EXPIRED');
    }

    const { dispositivo } = sesion;
    if (dispositivo.revocado) {
      throw new AuthMovilError(
        'El acceso de este dispositivo fue revocado',
        403,
        'DEVICE_REVOKED'
      );
    }

    const user = dispositivo.usuario;
    if (!user || !user.isActive) {
      throw new AuthMovilError('Cuenta de usuario inactiva', 403, 'USER_INACTIVE');
    }

    const newRawRefresh = generateRawRefreshToken();
    const newRefreshHash = hashRefreshToken(newRawRefresh);
    const newExpiraEn = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await authMovilRepository.rotateSesion({
      oldSesionId: sesion.id,
      dispositivoId: dispositivo.id,
      newRefreshHash,
      newExpiraEn,
      appVersion,
      ipUltimo,
    });
    invalidateDeviceAuthCache(dispositivo.id);

    const roleName = (user.role?.name ?? 'Solicitante') as UserRole;
    // Importante: nunca incrustar `avatar` (base64 grande) dentro del JWT para evitar HTTP 431
    const accessToken = await signMobileAccessToken(
      {
        userId: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatar: null,
        role: roleName,
        isActive: user.isActive,
      },
      dispositivo.id
    );

    const permisos = await getPermisosForRole(roleName);

    return {
      accessToken,
      refreshToken: newRawRefresh,
      expiresInSeconds: MOBILE_ACCESS_TTL_SECONDS,
      dispositivoId: dispositivo.id,
      user: {
        userId: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatar: user.avatar ?? null,
        role: roleName,
        roleId: user.roleId,
      },
      permisos,
    };
  },

  async logout(params: {
    userId?: number;
    rawRefreshToken?: string | null;
    revocarTodos?: boolean;
  }) {
    if (params.revocarTodos && params.userId) {
      await authMovilRepository.revokeAllForUser(params.userId);
      invalidateDeviceAuthCache();
      return;
    }

    if (params.rawRefreshToken) {
      const hash = hashRefreshToken(params.rawRefreshToken);
      await authMovilRepository.revokeByRefreshHash(hash);
    }
  },
};
