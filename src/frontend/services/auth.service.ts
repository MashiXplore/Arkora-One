// src/frontend/services/auth.service.ts
// Servicio frontend para operaciones de Autenticación y Perfil de Sesión
// Skill: typescript-pro, react-modernization

import type { ApiResponse } from '@/types/api.types';
import type { AuthSession, UserDTO } from '@/types/user.types';
import type { PermisoModuloItem } from '@/types/app-movil.types';
import type { LoginInput, UpdateMeInput } from '@/backend/validators/user.validator';

export interface MyPermissionsResponse {
  user: AuthSession;
  permisos: PermisoModuloItem[];
}

export const authService = {
  /** Inicia sesión */
  async login(credentials: LoginInput): Promise<ApiResponse<AuthSession>> {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });

    return res.json();
  },

  /** Cierra la sesión activa */
  async logout(): Promise<void> {
    const res = await fetch('/api/v1/auth/logout', { method: 'POST' });
    const json: ApiResponse<null> = await res.json();
    if (!json.success) {
      throw new Error(json.error.message);
    }
    window.location.href = '/login';
  },

  /** Obtiene la sesión actual */
  async getMe(): Promise<AuthSession | null> {
    const res = await fetch('/api/v1/auth/me');
    if (!res.ok) return null;
    const json: ApiResponse<AuthSession> = await res.json();
    if (!json.success) return null;
    return json.data;
  },

  /** Obtiene la sesión actual junto con la matriz efectiva de permisos del rol */
  async getMyPermissions(): Promise<MyPermissionsResponse | null> {
    const res = await fetch('/api/v1/auth/me/permisos');
    if (!res.ok) return null;
    const json: ApiResponse<MyPermissionsResponse> = await res.json();
    if (!json.success) return null;
    return json.data;
  },

  /** Actualiza el perfil o contraseña del usuario autenticado */
  async updateMe(data: UpdateMeInput): Promise<ApiResponse<UserDTO>> {
    const res = await fetch('/api/v1/auth/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
};
