// src/frontend/components/modules/users/UserCreateModal.tsx
// Modal operativo compacto en 3 columnas con cero scroll para creación de usuario
// Cumple con: compact-operational-modals (Reglas 12 y 13 de AGENTS.md)

'use client';

import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createUserSchema, type CreateUserInput } from '@/backend/validators/user.validator';
import { useCreateUser } from '@/frontend/hooks/useUsers';
import { useRoles } from '@/frontend/hooks/useRoles';
import { Button, Input, Select, Modal, showToast } from '@/frontend/components/ui';
import { UserPlus, User, Shield, Lock, Mail, AtSign, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function UserCreateModal({ isOpen, onClose }: Props) {
  const createUser = useCreateUser();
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
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      roleId: 2,
    },
  });

  const watchedName = watch('name');
  const watchedUsername = watch('username');
  const watchedEmail = watch('email');
  const watchedRoleId = watch('roleId');

  const selectedRoleLabel = useMemo(
    () => roleOptions.find((r) => Number(r.value) === Number(watchedRoleId))?.label || 'Técnico',
    [roleOptions, watchedRoleId]
  );

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data: CreateUserInput) => {
    try {
      const result = await createUser.mutateAsync(data);
      if (result.success) {
        showToast.success('Usuario creado correctamente');
        handleClose();
      } else {
        showToast.error(result.error?.message ?? 'Error al crear el usuario');
      }
    } catch {
      showToast.error('Error al intentar crear el usuario');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Nuevo Usuario"
      size="3xl"
      hideHeader={true}
    >
      {/* Cabecera Directa sin Subtítulos (Regla 1.1) */}
      <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/20">
            <UserPlus className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
            Nuevo Usuario del Sistema
          </h2>
        </div>

        <button
          type="button"
          onClick={handleClose}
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
                    {watchedName ? watchedName.trim().charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
                      Cuenta Activa
                    </span>
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug break-words">
                      {watchedName || 'Sin nombre'}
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
                    {watchedUsername || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                    <Mail className="w-3 h-3" /> Correo
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300 truncate text-right">
                    {watchedEmail || '—'}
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
                id="create-name"
                label="Nombre Completo *"
                size="sm"
                required
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                id="create-username"
                label="Nombre de Usuario *"
                size="sm"
                required
                error={errors.username?.message}
                {...register('username')}
              />

              <Input
                id="create-email"
                label="Correo Electrónico *"
                size="sm"
                type="email"
                required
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
                id="create-password"
                label="Contraseña *"
                size="sm"
                type="password"
                required
                error={errors.password?.message}
                {...register('password')}
              />

              <Select
                id="create-role"
                label="Rol del Usuario *"
                size="sm"
                clearable={false}
                options={roleOptions}
                value={watchedRoleId ? String(watchedRoleId) : '2'}
                onChange={(e) => setValue('roleId', Number(e.target.value), { shouldValidate: true })}
                error={errors.roleId?.message}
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
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2">
          <Button
            id="btn-save-user"
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting || createUser.isPending}
            leftIcon={<UserPlus className="w-3.5 h-3.5" />}
          >
            Crear Usuario
          </Button>
        </div>
      </form>
    </Modal>
  );
}
