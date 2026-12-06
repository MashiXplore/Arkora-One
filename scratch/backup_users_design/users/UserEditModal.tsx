// src/frontend/components/modules/users/UserEditModal.tsx
// Modal operativo compacto en 3 columnas con cero scroll para edición de usuario
// Cumple con: compact-operational-modals (Reglas 12 y 13 de AGENTS.md)

'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateUserSchema, type UpdateUserInput } from '@/backend/validators/user.validator';
import { useUpdateUser } from '@/frontend/hooks/useUsers';
import { useRoles } from '@/frontend/hooks/useRoles';
import { Button, Input, Select, Modal, showToast } from '@/frontend/components/ui';
import { UserCheck, User, Shield, Lock, Mail, AtSign, Save, X } from 'lucide-react';
import type { UserWithRole } from '@/types/user.types';

export interface UserEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserWithRole | null;
  onSuccess?: () => void;
}

export function UserEditModal({ isOpen, onClose, user, onSuccess }: UserEditModalProps) {
  const updateUserMutation = useUpdateUser();
  const { data: rolesData } = useRoles();

  const roleOptions = useMemo(
    () =>
      rolesData && rolesData.length > 0
        ? rolesData.map((r) => ({ value: String(r.id), label: r.name }))
        : [
            { value: '1', label: 'Administrador' },
            { value: '2', label: 'Técnico' },
            { value: '3', label: 'Supervisor' },
            { value: '4', label: 'Solicitante' },
          ],
    [rolesData]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        username: user.username,
        email: user.email,
        roleId: user.roleId,
        isActive: user.isActive,
      });
    }
  }, [user, reset]);

  const watchedName = watch('name');
  const watchedUsername = watch('username');
  const watchedEmail = watch('email');
  const watchedRoleId = watch('roleId');
  const watchedIsActive = watch('isActive');

  const selectedRoleLabel = useMemo(
    () =>
      roleOptions.find((r) => Number(r.value) === Number(watchedRoleId))?.label ||
      user?.role?.name ||
      'Técnico',
    [roleOptions, watchedRoleId, user]
  );

  if (!user) return null;

  const onSubmit = async (data: UpdateUserInput) => {
    try {
      const result = await updateUserMutation.mutateAsync({ id: user.id, data });
      if (result.success) {
        showToast.success('Usuario actualizado correctamente');
        if (onSuccess) onSuccess();
        onClose();
      } else {
        showToast.error(result.error?.message ?? 'Error al actualizar usuario');
      }
    } catch {
      showToast.error('Error de conexión al actualizar usuario');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Usuario"
      size="3xl"
      hideHeader={true}
    >
      {/* Cabecera Directa sin Subtítulos (Regla 1.1) */}
      <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/20">
            <UserCheck className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
            Editar Usuario · {user.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Cerrar modal"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-3" noValidate>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* ─── COLUMNA 1: FICHA DE CUENTA ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Ficha de Cuenta
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              <div className="rounded-xl border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                    {watchedName ? watchedName.trim().charAt(0).toUpperCase() : user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        watchedIsActive !== false
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                      }`}
                    >
                      {watchedIsActive !== false ? 'Cuenta Activa' : 'Cuenta Inactiva'}
                    </span>
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug break-words">
                      {watchedName || user.name}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/40 flex flex-col gap-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Rol Asignado
                  </span>
                  <span className="text-[11px] font-bold text-blue-700 dark:text-blue-300 leading-snug break-words">
                    {selectedRoleLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-2.5 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <AtSign className="w-3 h-3" /> Usuario
                  </span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate text-right">
                    {watchedUsername || user.username}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <Mail className="w-3 h-3" /> Correo
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300 truncate text-right">
                    {watchedEmail || user.email}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── COLUMNA 2: IDENTIDAD Y ACCESO ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Identidad y Acceso
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              <Input
                id="edit-name"
                label="Nombre Completo *"
                size="sm"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                id="edit-username"
                label="Nombre de Usuario *"
                size="sm"
                error={errors.username?.message}
                {...register('username')}
              />
              <Input
                id="edit-email"
                label="Correo Electrónico *"
                size="sm"
                type="email"
                error={errors.email?.message}
                {...register('email')}
              />
            </div>
          </div>

          {/* ─── COLUMNA 3: SEGURIDAD Y ROL ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xs overflow-hidden">
            <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Seguridad y Rol
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              <Input
                id="edit-password"
                label="Nueva Contraseña"
                size="sm"
                type="password"
                error={errors.password?.message}
                {...register('password')}
              />

              <Select
                id="edit-role"
                label="Rol del Usuario *"
                size="sm"
                clearable={false}
                error={errors.roleId?.message}
                options={roleOptions}
                value={watchedRoleId ? String(watchedRoleId) : String(user.roleId)}
                onChange={(e) => setValue('roleId', Number(e.target.value), { shouldValidate: true })}
              />

              {/* Selector rápido visual de Rol */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {roleOptions.slice(0, 4).map((role) => {
                  const active = Number(watchedRoleId) === Number(role.value);
                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => setValue('roleId', Number(role.value), { shouldValidate: true })}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer truncate ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-700'
                      }`}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ─── PIE DEL MODAL (Regla 5) ─── */}
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={watchedIsActive !== false}
              onClick={() => setValue('isActive', watchedIsActive === false, { shouldValidate: true })}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                watchedIsActive !== false ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                  watchedIsActive !== false ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Cuenta activa
            </span>
          </label>

          <Button
            id="btn-update-user"
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting || updateUserMutation.isPending}
            leftIcon={<Save className="w-3.5 h-3.5" />}
          >
            Guardar Cambios
          </Button>
        </div>
      </form>
    </Modal>
  );
}
