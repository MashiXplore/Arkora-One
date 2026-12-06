// src/frontend/hooks/useAuth.ts
// Hook de autenticación y sesión actual
// Skill: react-modernization

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authService } from '@/frontend/services/auth.service';
import type { UpdateMeInput } from '@/backend/validators/user.validator';

export const AUTH_ME_QUERY_KEY = ['auth-me'];

export function useAuth() {
  const { data: session, isLoading, refetch } = useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => authService.getMe(),
    staleTime: 1000 * 60 * 5, // 5 min
  });

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
  });

  return {
    session,
    isLoading,
    refetch,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateMeInput) => authService.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
    },
  });
}
