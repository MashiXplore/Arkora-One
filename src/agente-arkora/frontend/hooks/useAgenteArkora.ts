// src/agente-arkora/frontend/hooks/useAgenteArkora.ts
// Hooks de TanStack Query para el módulo Agente Arkora

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { agenteArkoraFrontendService } from '../services/agente-arkora.service';
import type {
  CreateAgentePerfilInput,
  UpdateAgentePerfilInput,
  CreatePuntoDistribucionInput,
  UpdatePuntoDistribucionInput,
  CreatePaqueteDistribucionInput,
} from '../../validators/agente-arkora.validator';

export const AGENTE_ARKORA_QUERY_KEY = 'agente-arkora';

export function useAgenteArkoraState(search?: string) {
  return useQuery({
    queryKey: [AGENTE_ARKORA_QUERY_KEY, search ?? ''],
    queryFn: () => agenteArkoraFrontendService.getAllState(search),
    staleTime: 4_000,
    refetchInterval: 5_000,
  });
}

export function useCreateAgentePerfil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAgentePerfilInput) =>
      agenteArkoraFrontendService.createPerfil(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useUpdateAgentePerfil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAgentePerfilInput }) =>
      agenteArkoraFrontendService.updatePerfil(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useDeleteAgentePerfil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => agenteArkoraFrontendService.deletePerfil(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useCreatePuntoDistribucion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePuntoDistribucionInput) =>
      agenteArkoraFrontendService.createNodo(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useUpdatePuntoDistribucion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePuntoDistribucionInput }) =>
      agenteArkoraFrontendService.updateNodo(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useDeletePuntoDistribucion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => agenteArkoraFrontendService.deleteNodo(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useCreatePaqueteDistribucion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePaqueteDistribucionInput) =>
      agenteArkoraFrontendService.createPaquete(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useDeletePaqueteDistribucion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => agenteArkoraFrontendService.deletePaquete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useInstallPaqueteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (paqueteId: number) =>
      agenteArkoraFrontendService.triggerInstallPackage(paqueteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

export function useDeleteTelemetria() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      agenteArkoraFrontendService.deleteAndUninstallTelemetria(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [AGENTE_ARKORA_QUERY_KEY] });
    },
  });
}

