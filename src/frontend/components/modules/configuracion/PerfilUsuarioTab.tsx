// src/frontend/components/modules/configuracion/PerfilUsuarioTab.tsx
// Pestaña de Configuración de Perfil de Usuario con foto de perfil, datos personales y seguridad
// Skill: react-modernization, modern-web-guidance

'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileInput,
  type ChangePasswordInput,
} from '@/backend/validators/user.validator';
import { useAuth, useUpdateMe } from '@/frontend/hooks/useAuth';
import { Button, Input, showToast } from '@/frontend/components/ui';
import {
  User,
  KeyRound,
  Mail,
  CheckCircle2,
  Lock,
  Save,
  AtSign,
  Camera,
  Trash2,
  Upload,
} from 'lucide-react';

export function PerfilUsuarioTab() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { session: user, isLoading } = useAuth();
  const updateMeMutation = useUpdateMe();

  const [avatar, setAvatar] = useState<string | null>(null);

  // Formulario 1: Información Personal (React Hook Form + Zod)
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfile,
    formState: { errors: profileErrors, isSubmitting: isSubmittingProfile },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      avatar: '',
    },
  });

  // Formulario 2: Cambio de Contraseña (React Hook Form + Zod)
  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: isSubmittingPassword },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      resetProfile({
        name: user.name || '',
        email: user.email || '',
        avatar: user.avatar || '',
      });
      setAvatar(user.avatar || null);
    }
  }, [user, resetProfile]);

  // Carga de foto local a Base64
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast.error('La imagen no debe superar los 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setAvatar(base64);
        showToast.success('Foto cargada. Haz clic en "Guardar Información" para confirmar.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatar(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast.info('Foto eliminada. Guarda los cambios para aplicar.');
  };

  // Manejo de actualización de datos de perfil y foto
  const onSubmitProfile = async (data: UpdateProfileInput) => {
    try {
      const result = await updateMeMutation.mutateAsync({
        name: data.name.trim(),
        email: data.email.trim(),
        avatar: avatar || null,
      });
      if (result.success) {
        showToast.success('Perfil y fotografía actualizados correctamente');
      } else {
        showToast.error(result.error?.message || 'Error al actualizar perfil');
      }
    } catch {
      showToast.error('Error de comunicación con el servidor');
    }
  };

  // Manejo de actualización de contraseña
  const onSubmitPassword = async (data: ChangePasswordInput) => {
    try {
      const result = await updateMeMutation.mutateAsync({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      if (result.success) {
        showToast.success('Contraseña cambiada exitosamente');
        resetPassword();
      } else {
        showToast.error(result.error?.message || 'Error al cambiar contraseña');
      }
    } catch {
      showToast.error('Error de comunicación con el servidor');
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-400">
        Cargando perfil de usuario...
      </div>
    );
  }

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n: string) => n[0])
        .slice(0, 2)
        .join('')
    : 'U';

  return (
    <div className="space-y-4 text-xs">
      {/* Tarjeta de Resumen de Identidad con Avatar Real */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-center gap-4 justify-between">
        <div className="flex items-center gap-4">
          {/* Avatar con botón de carga fotográfica */}
          <div className="relative group shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-blue-500 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-md relative">
              {avatar ? (
                <img
                  src={avatar}
                  alt={user?.name || 'Foto de perfil'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-lg flex items-center justify-center">
                  {userInitials}
                </div>
              )}

              {/* Overlay hover para subir foto */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                title="Cambiar foto de perfil"
              >
                <Camera className="w-4 h-4" />
                <span className="text-[9px] font-semibold mt-0.5">Cambiar</span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {user?.name || 'Usuario del Sistema'}
              </h3>
              <span className="font-semibold text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                {user?.role || 'USUARIO'}
              </span>
            </div>

            <p className="text-slate-500 text-[11px] flex items-center gap-1.5 flex-wrap">
              <AtSign className="w-3 h-3 text-slate-400" />
              <span>{user?.username || 'usuario'}</span>
              <span>·</span>
              <Mail className="w-3 h-3 text-slate-400" />
              <span>{user?.email || 'correo@diaconia.bo'}</span>
            </p>

            <div className="flex items-center gap-2 pt-0.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<Upload className="w-3 h-3" />}
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] text-blue-600 dark:text-blue-400 px-2 py-1 h-auto"
              >
                Subir foto
              </Button>
              {avatar && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<Trash2 className="w-3 h-3" />}
                  onClick={handleRemoveAvatar}
                  className="text-[11px] text-rose-600 px-2 py-1 h-auto"
                >
                  Quitar foto
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 self-end sm:self-center">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Sesión Activa Protegida (JWT / HttpOnly)</span>
        </div>
      </div>

      {/* Grid de 2 Bloques: Datos Personales | Seguridad y Contraseña */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Bloque 1: Datos Personales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <User className="w-4 h-4 text-blue-600" />
            <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
              Información Personal y Fotografía
            </h4>
          </div>

          <form onSubmit={handleSubmitProfile(onSubmitProfile)} className="space-y-3">
            <div>
              <Input
                label="Nombre Completo *"
                autoComplete="name"
                error={profileErrors.name?.message}
                {...registerProfile('name')}
              />
            </div>

            <div>
              <Input
                label="Correo Electrónico Institucional *"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                error={profileErrors.email?.message}
                {...registerProfile('email')}
              />
            </div>

            <div>
              <Input
                label="Nombre de Usuario (Login)"
                type="text"
                value={user?.username || ''}
                disabled
                helperText="El nombre de usuario institucional no es modificable."
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                type="submit"
                isLoading={isSubmittingProfile || updateMeMutation.isPending}
                leftIcon={<Save className="w-3.5 h-3.5" />}
              >
                Guardar Información
              </Button>
            </div>
          </form>
        </div>

        {/* Bloque 2: Cambio de Contraseña */}
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
              Seguridad y Cambio de Contraseña
            </h4>
          </div>

          <form onSubmit={handleSubmitPassword(onSubmitPassword)} className="space-y-3">
            <div>
              <Input
                label="Contraseña Actual *"
                type="password"
                autoComplete="current-password"
                error={passwordErrors.currentPassword?.message}
                {...registerPassword('currentPassword')}
              />
            </div>

            <div>
              <Input
                label="Nueva Contraseña (Mínimo 8 caracteres) *"
                type="password"
                autoComplete="new-password"
                error={passwordErrors.newPassword?.message}
                {...registerPassword('newPassword')}
              />
            </div>

            <div>
              <Input
                label="Confirmar Nueva Contraseña *"
                type="password"
                autoComplete="new-password"
                error={passwordErrors.confirmPassword?.message}
                {...registerPassword('confirmPassword')}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                type="submit"
                isLoading={isSubmittingPassword || updateMeMutation.isPending}
                leftIcon={<Lock className="w-3.5 h-3.5" />}
              >
                Actualizar Contraseña
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
