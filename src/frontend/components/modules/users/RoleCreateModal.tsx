// src/frontend/components/modules/users/RoleCreateModal.tsx
// Modal compacto de 1 columna sin scroll para crear roles personalizados (RBAC)
// Skill: compact-operational-modals, enterprise-ui-design

'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createRoleSchema, type CreateRoleInput } from '@/backend/validators/role.validator';
import { useCreateRole } from '@/frontend/hooks/usePermissions';
import { Modal, Input, Button, showToast } from '@/frontend/components/ui';
import { ShieldPlus, X, Send } from 'lucide-react';

export interface RoleCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RoleCreateModal({ isOpen, onClose }: RoleCreateModalProps) {
  const createRoleMutation = useCreateRole();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoleInput>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (data: CreateRoleInput) => {
    try {
      await createRoleMutation.mutateAsync({
        name: data.name.trim(),
        description: data.description?.trim() || null,
      });
      showToast.success('Rol creado. Marca en la matriz los módulos permitidos.');
      handleClose();
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al crear el rol');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="flex flex-col text-xs" noValidate>
        <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-[4px] bg-[#f3effa] dark:bg-[#8764b8]/20 border border-[#d8baff] dark:border-[#8764b8]/40 flex items-center justify-center text-[#8764b8]">
              <ShieldPlus className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Nuevo Rol de Sistema
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar modal"
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:text-[#1a1c1c] dark:text-[#a19f9d] dark:hover:text-white hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-[#faf9f8] dark:bg-[#141515]">
          <Input
            id="role-name"
            label="Nombre del Rol *"
            size="sm"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="space-y-1">
            <label
              htmlFor="role-description"
              className="block text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]"
            >
              Descripción
            </label>
            <textarea
              id="role-description"
              rows={2}
              maxLength={255}
              className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#3c4043] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4] resize-none"
              {...register('description')}
            />
            {errors.description?.message && (
              <span className="text-[10px] font-medium text-[#ba1a1a]">
                {errors.description.message}
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] px-4 py-2.5 border-t border-[#edebe9] dark:border-[#2f3130] flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            leftIcon={<Send className="w-3.5 h-3.5" />}
            isLoading={isSubmitting || createRoleMutation.isPending}
          >
            Crear Rol
          </Button>
        </div>
      </form>
    </Modal>
  );
}
