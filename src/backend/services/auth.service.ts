// src/backend/services/auth.service.ts
// Servicio de autenticación y gestión del perfil de sesión actual
// Skill: api-design-principles, security-auditor, typescript-pro

import { userRepository } from '@/backend/repositories/user.repository';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { LoginInput, UpdateMeInput } from '@/backend/validators/user.validator';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-for-jwt-signing-arkora-32chars'
);

export const authService = {
  async login(data: LoginInput) {
    const user = await userRepository.findByEmailWithHash(data.email);
    if (!user) {
      throw new Error('Credenciales inválidas');
    }

    if (!user.isActive) {
      throw new Error('El usuario se encuentra inactivo. Contacte al administrador.');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error('Credenciales inválidas');
    }

    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(process.env.JWT_EXPIRES_IN || '8h')
      .sign(SECRET_KEY);

    const safeUser = await userRepository.findById(user.id);

    return { token, user: safeUser };
  },

  async verifyToken(token: string) {
    try {
      const { payload } = await jwtVerify(token, SECRET_KEY);
      return payload;
    } catch {
      return null;
    }
  },

  async getMe(userId: number) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new Error('NOT_FOUND:Usuario no encontrado');
    }
    return user;
  },

  async updateMe(sessionEmail: string, data: UpdateMeInput) {
    const currentUser = await userRepository.findByEmailWithHash(sessionEmail);
    if (!currentUser) {
      throw new Error('NOT_FOUND:Usuario no encontrado');
    }

    const updateData: {
      name?: string;
      email?: string;
      avatar?: string | null;
      password?: string;
    } = {};

    if (data.avatar !== undefined) {
      updateData.avatar = data.avatar || null;
    }

    if (data.name && data.name.trim().length >= 3) {
      updateData.name = data.name.trim();
    }

    if (data.email && data.email.trim() !== currentUser.email) {
      const existingEmail = await userRepository.findByEmailWithHash(data.email.trim());
      if (existingEmail && existingEmail.id !== currentUser.id) {
        throw new Error('DUPLICATE_EMAIL:El correo electrónico ya está registrado por otro usuario');
      }
      updateData.email = data.email.trim();
    }

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new Error('MISSING_CURRENT_PASSWORD:Ingresa tu contraseña actual para confirmar el cambio');
      }
      const isValid = await bcrypt.compare(data.currentPassword, currentUser.passwordHash);
      if (!isValid) {
        throw new Error('INVALID_CURRENT_PASSWORD:La contraseña actual ingresada es incorrecta');
      }
      updateData.password = data.newPassword;
    }

    const updatedUser = await userRepository.update(currentUser.id, updateData);
    return updatedUser;
  },
};
