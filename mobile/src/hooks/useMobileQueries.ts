// mobile/src/hooks/useMobileQueries.ts
// Hooks TanStack Query para Equipos, Funcionarios, Órdenes, Informes y Administración en Arkora Móvil

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { arkoraApi } from '../services/arkoraApi';
import type { EstadoOperativoType, EstadoOrden } from '../types/mobile.types';

export function useMobileDashboardSummary() {
  return useQuery({
    queryKey: ['mobile-dashboard'],
    queryFn: async () => {
      const [eq, fn, ord, inf, upd] = await Promise.all([
        arkoraApi.getEquiposMetrics(),
        arkoraApi.getFuncionariosMetrics(),
        arkoraApi.getOrdenesMetrics(),
        arkoraApi.getInformesMetrics(),
        arkoraApi.testServerConnection(),
      ]);
      return {
        equipos: eq.success ? eq.data : null,
        funcionarios: fn.success ? fn.data : null,
        ordenes: ord.success ? ord.data : null,
        informes: inf.success ? inf.data : null,
        updateInfo: upd.success ? upd.data : null,
      };
    },
  });
}

/* ==================== EQUIPOS ==================== */
export function useMobileEquipos(filters: {
  search: string;
  estadoOperativo: EstadoOperativoType | '';
  funcionarioId?: number;
}) {
  return useQuery({
    queryKey: ['mobile-equipos', filters],
    queryFn: () =>
      arkoraApi.getEquipos({
        page: 1,
        pageSize: 60,
        search: filters.search || undefined,
        estadoOperativo: filters.estadoOperativo || undefined,
        funcionarioId: filters.funcionarioId,
      }),
  });
}

export function useMobileEquiposCatalogs() {
  return useQuery({
    queryKey: ['mobile-equipos-catalogs'],
    queryFn: async () => {
      const [tipos, marcas, modelos] = await Promise.all([
        arkoraApi.getTiposEquipo(),
        arkoraApi.getMarcas(),
        arkoraApi.getModelos(),
      ]);
      return {
        tipos: tipos.success ? tipos.data : [],
        marcas: marcas.success ? marcas.data : [],
        modelos: modelos.success ? modelos.data : [],
      };
    },
  });
}

export function useSaveEquipoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id?: number;
      payload: {
        numero_etiqueta: string;
        numero_serie?: string | null;
        estado_operativo: EstadoOperativoType;
        tipo_equipo_id: number;
        marca_id: number;
        modelo_id: number;
        funcionario_id?: number | null;
        observaciones?: string | null;
        imagen?: string | null;
      };
    }) => {
      if (params.id) {
        return arkoraApi.updateEquipo(params.id, params.payload);
      }
      return arkoraApi.createEquipo(params.payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mobile-equipos'] });
      void qc.invalidateQueries({ queryKey: ['mobile-dashboard'] });
    },
  });
}

/* ==================== FUNCIONARIOS ==================== */
export function useMobileFuncionarios(filters: { search: string; agenciaId?: number }) {
  return useQuery({
    queryKey: ['mobile-funcionarios', filters],
    queryFn: () =>
      arkoraApi.getFuncionarios({
        page: 1,
        pageSize: 80,
        search: filters.search || undefined,
        agenciaId: filters.agenciaId,
      }),
  });
}

export function useMobileFuncionariosCatalogs() {
  return useQuery({
    queryKey: ['mobile-funcionarios-catalogs'],
    queryFn: async () => {
      const [agencias, cargos, sucursales] = await Promise.all([
        arkoraApi.getAgencias(),
        arkoraApi.getCargos(),
        arkoraApi.getSucursales(),
      ]);
      return {
        agencias: agencias.success ? agencias.data : [],
        cargos: cargos.success ? cargos.data : [],
        sucursales: sucursales.success ? sucursales.data : [],
      };
    },
  });
}

export function useSaveFuncionarioMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id?: number;
      payload: {
        nombre: string;
        correo?: string | null;
        telefono?: string | null;
        departamento_area?: string | null;
        cargoId: number;
        agenciaId: number;
        estado?: boolean;
      };
    }) => {
      if (params.id) {
        return arkoraApi.updateFuncionario(params.id, params.payload);
      }
      return arkoraApi.createFuncionario(params.payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mobile-funcionarios'] });
      void qc.invalidateQueries({ queryKey: ['mobile-dashboard'] });
    },
  });
}

/* ==================== ÓRDENES & INFORMES ==================== */
export function useMobileOrdenes(filters: {
  search: string;
  estado: EstadoOrden | '';
  id_tecnico?: number;
  id_equipo?: number;
}) {
  return useQuery({
    queryKey: ['mobile-ordenes', filters],
    queryFn: () =>
      arkoraApi.getOrdenes({
        page: 1,
        pageSize: 60,
        search: filters.search || undefined,
        estado: filters.estado || undefined,
        id_tecnico: filters.id_tecnico,
        id_equipo: filters.id_equipo,
      }),
  });
}

export function useMobileInformes(search: string) {
  return useQuery({
    queryKey: ['mobile-informes', search],
    queryFn: () => arkoraApi.getInformes({ page: 1, pageSize: 60, search: search || undefined }),
  });
}

export function useMobileUsersList(search?: string) {
  return useQuery({
    queryKey: ['mobile-users', search ?? ''],
    queryFn: () => arkoraApi.getUsers(search),
  });
}

export function useMobileRolesList() {
  return useQuery({
    queryKey: ['mobile-roles'],
    queryFn: () => arkoraApi.getRoles(),
  });
}

export function useMobileDispositivosList() {
  return useQuery({
    queryKey: ['mobile-dispositivos'],
    queryFn: () => arkoraApi.getDispositivosMoviles(),
  });
}
