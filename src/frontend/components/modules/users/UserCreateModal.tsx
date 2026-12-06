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
      {/* Cabecera Directa Fluent UI v9 */}
      <div className="-mx-4 -mt-3.5 mb-3 px-4 py-2.5 bg-[#faf9f8] dark:bg-[#1f2120] border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[4px] bg-[#0078d4] text-white flex items-center justify-center shadow-xs">
            <UserPlus className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] tracking-tight">
            Aprovisionar Nuevo Usuario en Directorio
          </h2>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="p-1 rounded-[4px] text-[#605e5c] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-[#edebe9] dark:hover:bg-[#2f3130] transition-colors cursor-pointer"
          aria-label="Cerrar modal"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-3" noValidate>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* ─── COLUMNA 1: FICHA DE CUENTA (Fluent Enterprise Card) ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-3 py-1.5 bg-[#faf9f8] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
                Ficha de Identidad
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
              <div className="rounded-[4px] border border-[#c7e0f4] dark:border-[#004883] bg-[#eff6fc] dark:bg-[#002e5a]/30 p-2.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#0078d4] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    {watchedName ? watchedName.trim().charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold bg-[#dff6dd] text-[#107c10] border border-[#a8e5a7]">
                      Estado: Activo
                    </span>
                    <div className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] leading-snug break-words">
                      {watchedName || 'Sin nombre asignado'}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#c7e0f4]/80 dark:border-[#004883]/60 flex flex-col gap-0.5">
                  <span className="text-[10px] font-medium text-[#605e5c] dark:text-[#a19f9d]">
                    Rol de Seguridad
                  </span>
                  <span className="text-[11px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] leading-snug break-words">
                    {selectedRoleLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#252726] p-2 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1 shrink-0">
                    <AtSign className="w-3 h-3 text-[#0078d4]" /> Usuario
                  </span>
                  <span className="font-mono font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate text-right">
                    {watchedUsername || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1 shrink-0">
                    <Mail className="w-3 h-3 text-[#0078d4]" /> Correo
                  </span>
                  <span className="font-medium text-[#1a1c1c] dark:text-[#f1f0ef] truncate text-right">
                    {watchedEmail || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── COLUMNA 2: IDENTIDAD Y ACCESO ─── */}
          <div className="lg:col-span-4 flex flex-col rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-3 py-1.5 bg-[#faf9f8] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
                Identidad de Usuario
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
          <div className="lg:col-span-4 flex flex-col rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-3 py-1.5 bg-[#faf9f8] dark:bg-[#252726] border-b border-[#edebe9] dark:border-[#2f3130] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605e5c] dark:text-[#a19f9d]">
                Credenciales y Rol RBAC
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

              {/* Selector rápido visual de Rol con estilo Fluent */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {roleOptions.slice(0, 4).map((role) => {
                  const active = Number(watchedRoleId) === Number(role.value);
                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => setValue('roleId', Number(role.value), { shouldValidate: true })}
                      className={`py-1 px-2 rounded-[4px] text-[10px] font-semibold border transition-all cursor-pointer truncate ${
                        active
                          ? 'bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border-[#c7e0f4] dark:border-[#004883]'
                          : 'bg-white dark:bg-[#252726] text-[#605e5c] dark:text-[#a19f9d] border-[#edebe9] dark:border-[#2f3130] hover:bg-[#f4f3f2]'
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

        {/* ─── PIE DEL MODAL (Botón Fluent Primary 32px height, 4px rounded) ─── */}
        <div className="pt-2.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="h-8 px-3 rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] text-xs font-semibold cursor-pointer transition-colors"
          >
            Cancelar
          </button>
          <button
            id="btn-save-user"
            type="submit"
            disabled={isSubmitting || createUser.isPending}
            className="h-8 px-4 rounded-[4px] bg-[#0078d4] hover:bg-[#005faa] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isSubmitting || createUser.isPending ? 'Guardando...' : 'Crear Usuario'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
