// mobile/src/services/arkoraApi.ts
// Capa unificada de servicios HTTP para todos los módulos de Arkora Móvil (Separación de Capas Regla 1)

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../config/server';
import { apiRequest, getStoredRefreshToken } from './apiClient';
import type {
  AgenciaItem,
  AgenteTelemetriaMobileItem,
  ApiListResponse,
  ApiResponse,
  BitacoraEntity,
  CargoItem,
  CategoriaIncidencia,
  DispositivoMovilItem,
  EquipoEntity,
  EstadoIncidencia,
  EstadoOperativoType,
  EstadoOrden,
  FuncionarioEntity,
  IncidenciaEntity,
  InformeEntity,
  MarcaItem,
  MobileAppAdminConfig,
  MobileUser,
  ModeloItem,
  OrdenEntity,
  PermisoModuloItem,
  Prioridad,
  ReportMetricsData,
  RoleItem,
  SeveridadIncidencia,
  SucursalItem,
  SystemConfig,
  TipoEquipoItem,
  TipoServicio,
  UserAdminItem,
  VisitaResumenEntity,
} from '../types/mobile.types';

const DEVICE_UID_STORAGE_KEY = 'arkora_mobile_device_uid';

async function getOrCreateDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(DEVICE_UID_STORAGE_KEY);
  if (existing) return existing;

  const generated = `and-${Platform.OS}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  await AsyncStorage.setItem(DEVICE_UID_STORAGE_KEY, generated);
  return generated;
}

export const arkoraApi = {
  /* ==================== AUTH & CONFIG ==================== */
  async login(email: string, password: string) {
    const deviceId = await getOrCreateDeviceId();
    const marcaModelo = [Device.brand, Device.modelName].filter(Boolean).join(' ') || 'Android';
    const androidVersion = Device.osVersion ?? String(Platform.Version);

    return apiRequest<
      ApiResponse<{
        accessToken: string;
        refreshToken: string;
        expiresInSeconds: number;
        dispositivoId: number;
        user: MobileUser;
        permisos: PermisoModuloItem[];
      }>
    >('/api/v1/auth/mobile/login', {
      method: 'POST',
      skipAuth: true,
      body: {
        email,
        password,
        dispositivo: {
          device_id: deviceId,
          nombre_equipo: Device.deviceName ?? marcaModelo,
          marca_modelo: marcaModelo,
          android_version: androidVersion,
          app_version: APP_VERSION_NAME,
        },
      },
    });
  },

  async logout(revocarTodos = false) {
    return apiRequest<ApiResponse<{ loggedOut: boolean }>>('/api/v1/auth/mobile/logout', {
      method: 'POST',
      body: {
        refreshToken: getStoredRefreshToken(),
        revocarTodos,
      },
    });
  },

  async testServerConnection() {
    return apiRequest<
      ApiResponse<{
        hayVersionPublicada: boolean;
        actualizacionDisponible: boolean;
        obligatoria: boolean;
        versionActualServidor: {
          id: number;
          version_nombre: string;
          version_codigo: number;
        } | null;
      }>
    >(`/api/v1/app-movil/version-actual?version_codigo=${APP_VERSION_CODE}`, {
      skipAuth: true,
    });
  },

  async getMePermisos() {
    return apiRequest<ApiResponse<{ user: MobileUser; permisos: PermisoModuloItem[] }>>(
      '/api/v1/auth/me/permisos'
    );
  },

  async getSystemConfig() {
    return apiRequest<ApiResponse<{ config: SystemConfig; hasStoredConfig: boolean }>>(
      '/api/v1/config'
    );
  },

  async getPublicBranding() {
    return apiRequest<ApiResponse<SystemConfig['institucion']>>('/api/v1/config/branding', {
      skipAuth: true,
    });
  },

  async getMobileAppConfig() {
    return apiRequest<ApiResponse<MobileAppAdminConfig>>('/api/v1/app-movil/config');
  },

  async saveMobileAppConfig(payload: MobileAppAdminConfig) {
    return apiRequest<ApiResponse<MobileAppAdminConfig>>('/api/v1/app-movil/config', {
      method: 'PUT',
      body: payload,
    });
  },

  /* ==================== EQUIPOS & CATÁLOGOS ==================== */
  async getEquipos(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    estadoOperativo?: EstadoOperativoType | '';
    tipoEquipoId?: number;
    marcaId?: number;
    funcionarioId?: number;
  }) {
    const q = new URLSearchParams();
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 25));
    if (params.search) q.set('search', params.search);
    if (params.estadoOperativo) q.set('estadoOperativo', params.estadoOperativo);
    if (params.tipoEquipoId) q.set('tipoEquipoId', String(params.tipoEquipoId));
    if (params.marcaId) q.set('marcaId', String(params.marcaId));
    if (params.funcionarioId) q.set('funcionarioId', String(params.funcionarioId));

    return apiRequest<ApiListResponse<EquipoEntity>>(`/api/v1/equipos?${q.toString()}`);
  },

  async getEquiposMetrics() {
    return apiRequest<
      ApiResponse<{
        total: number;
        operativos: number;
        enMantenimiento: number;
        deBaja: number;
        enDesuso: number;
        asignados: number;
        sinAsignar: number;
      }>
    >('/api/v1/equipos/metrics');
  },

  async createEquipo(payload: {
    numero_etiqueta: string;
    numero_serie?: string | null;
    estado_operativo: EstadoOperativoType;
    tipo_equipo_id: number;
    marca_id: number;
    modelo_id: number;
    funcionario_id?: number | null;
    observaciones?: string | null;
    imagen?: string | null;
  }) {
    return apiRequest<ApiResponse<EquipoEntity>>('/api/v1/equipos', {
      method: 'POST',
      body: payload,
    });
  },

  async updateEquipo(
    id: number,
    payload: Partial<{
      numero_etiqueta: string;
      numero_serie: string | null;
      estado_operativo: EstadoOperativoType;
      tipo_equipo_id: number;
      marca_id: number;
      modelo_id: number;
      funcionario_id: number | null;
      observaciones: string | null;
      imagen: string | null;
    }>
  ) {
    return apiRequest<ApiResponse<EquipoEntity>>(`/api/v1/equipos/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteEquipo(id: number) {
    return apiRequest<ApiResponse<null>>(`/api/v1/equipos/${id}`, {
      method: 'DELETE',
    });
  },

  async getTiposEquipo() {
    return apiRequest<ApiResponse<TipoEquipoItem[]>>('/api/v1/equipos/tipos?pageSize=100');
  },

  async createTipoEquipo(nombre: string) {
    return apiRequest<ApiResponse<TipoEquipoItem>>('/api/v1/equipos/tipos', {
      method: 'POST',
      body: { nombre, estado: true },
    });
  },

  async getMarcas() {
    return apiRequest<ApiResponse<MarcaItem[]>>('/api/v1/equipos/marcas?pageSize=100');
  },

  async createMarca(nombre: string) {
    return apiRequest<ApiResponse<MarcaItem>>('/api/v1/equipos/marcas', {
      method: 'POST',
      body: { nombre, estado: true },
    });
  },

  async getModelos() {
    return apiRequest<ApiResponse<ModeloItem[]>>('/api/v1/equipos/modelos?pageSize=200');
  },

  async createModelo(params: { nombre: string; marcaId: number; tipo_equipo_id?: number | null }) {
    return apiRequest<ApiResponse<ModeloItem>>('/api/v1/equipos/modelos', {
      method: 'POST',
      body: { ...params, estado: true },
    });
  },

  /* ==================== FUNCIONARIOS & ESTRUCTURA ==================== */
  async getFuncionarios(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    agenciaId?: number;
    cargoId?: number;
  }) {
    const q = new URLSearchParams();
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 30));
    if (params.search) q.set('search', params.search);
    if (params.agenciaId) q.set('agenciaId', String(params.agenciaId));
    if (params.cargoId) q.set('cargoId', String(params.cargoId));

    return apiRequest<ApiListResponse<FuncionarioEntity>>(
      `/api/v1/funcionarios?${q.toString()}`
    );
  },

  async getFuncionariosMetrics() {
    return apiRequest<
      ApiResponse<{
        total: number;
        active: number;
        inactive: number;
        totalSucursales: number;
        totalAgencias: number;
        totalCargos: number;
      }>
    >('/api/v1/funcionarios/metrics');
  },

  async createFuncionario(payload: {
    nombre: string;
    correo?: string | null;
    telefono?: string | null;
    departamento_area?: string | null;
    cargoId: number;
    agenciaId: number;
    estado?: boolean;
  }) {
    return apiRequest<ApiResponse<FuncionarioEntity>>('/api/v1/funcionarios', {
      method: 'POST',
      body: payload,
    });
  },

  async updateFuncionario(
    id: number,
    payload: Partial<{
      nombre: string;
      correo: string | null;
      telefono: string | null;
      departamento_area: string | null;
      cargoId: number;
      agenciaId: number;
      estado: boolean;
    }>
  ) {
    return apiRequest<ApiResponse<FuncionarioEntity>>(`/api/v1/funcionarios/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteFuncionario(id: number) {
    return apiRequest<ApiResponse<null>>(`/api/v1/funcionarios/${id}`, {
      method: 'DELETE',
    });
  },

  async getAgencias() {
    return apiRequest<ApiResponse<AgenciaItem[]>>('/api/v1/funcionarios/agencias?pageSize=100');
  },

  async createAgencia(nombre: string, sucursalId?: number | null) {
    return apiRequest<ApiResponse<AgenciaItem>>('/api/v1/funcionarios/agencias', {
      method: 'POST',
      body: { nombre, sucursalId: sucursalId ?? null, estado: true },
    });
  },

  async getCargos() {
    return apiRequest<ApiResponse<CargoItem[]>>('/api/v1/funcionarios/cargos?pageSize=100');
  },

  async createCargo(nombre: string) {
    return apiRequest<ApiResponse<CargoItem>>('/api/v1/funcionarios/cargos', {
      method: 'POST',
      body: { nombre, estado: true },
    });
  },

  async getSucursales() {
    return apiRequest<ApiResponse<SucursalItem[]>>(
      '/api/v1/funcionarios/sucursales?pageSize=100'
    );
  },

  /* ==================== ÓRDENES DE SERVICIO ==================== */
  async getOrdenes(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    estado?: EstadoOrden | '';
    id_tecnico?: number;
    id_equipo?: number;
  }) {
    const q = new URLSearchParams();
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 25));
    if (params.search) q.set('search', params.search);
    if (params.estado) q.set('estado', params.estado);
    if (params.id_tecnico) q.set('id_tecnico', String(params.id_tecnico));
    if (params.id_equipo) q.set('id_equipo', String(params.id_equipo));

    return apiRequest<ApiListResponse<OrdenEntity>>(`/api/v1/ordenes?${q.toString()}`);
  },

  async getOrdenesMetrics() {
    return apiRequest<
      ApiResponse<{
        total: number;
        creados: number;
        enProceso: number;
        finalizados: number;
        entregados: number;
        cancelados: number;
      }>
    >('/api/v1/ordenes/metrics');
  },

  async createOrden(payload: {
    id_funcionario: number;
    id_equipo: number;
    id_recepcion: number;
    id_tecnico?: number | null;
    tipo_servicio: TipoServicio;
    prioridad: Prioridad;
    estado?: EstadoOrden;
    diagnostico_inicial?: string | null;
    especificaciones?: Record<string, unknown> | null;
  }) {
    return apiRequest<ApiResponse<OrdenEntity>>('/api/v1/ordenes', {
      method: 'POST',
      body: payload,
    });
  },

  async updateOrden(
    id: number,
    payload: Partial<{
      estado: EstadoOrden;
      prioridad: Prioridad;
      tipo_servicio: TipoServicio;
      id_tecnico: number | null;
      diagnostico_inicial: string | null;
      especificaciones: Record<string, unknown> | null;
    }>
  ) {
    return apiRequest<ApiResponse<OrdenEntity>>(`/api/v1/ordenes/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteOrden(id: number) {
    return apiRequest<ApiResponse<null>>(`/api/v1/ordenes/${id}`, {
      method: 'DELETE',
    });
  },

  /* ==================== INFORMES TÉCNICOS ==================== */
  async getInformes(params: { page?: number; pageSize?: number; search?: string }) {
    const q = new URLSearchParams();
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 25));
    if (params.search) q.set('search', params.search);

    return apiRequest<ApiListResponse<InformeEntity>>(`/api/v1/informes?${q.toString()}`);
  },

  async getInformesMetrics() {
    return apiRequest<
      ApiResponse<{
        total: number;
      }>
    >('/api/v1/informes/metrics');
  },

  async createInforme(payload: {
    orden_id: number;
    user_id: number;
    agencia_id?: number | null;
    tipo_informe: string;
    titulo: string;
    descripcion?: string | null;
    diagnostico_final?: string | null;
    solucion_aplicada?: string | null;
  }) {
    return apiRequest<ApiResponse<InformeEntity>>('/api/v1/informes', {
      method: 'POST',
      body: payload,
    });
  },

  async updateInforme(
    id: number,
    payload: Partial<{
      tipo_informe: string;
      titulo: string;
      descripcion: string | null;
      diagnostico_final: string | null;
      solucion_aplicada: string | null;
    }>
  ) {
    return apiRequest<ApiResponse<InformeEntity>>(`/api/v1/informes/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteInforme(id: number) {
    return apiRequest<ApiResponse<null>>(`/api/v1/informes/${id}`, {
      method: 'DELETE',
    });
  },

  /* ==================== ADMINISTRACIÓN ==================== */
  async getUsers(search?: string) {
    const q = new URLSearchParams({ page: '1', pageSize: '50' });
    if (search) q.set('search', search);
    return apiRequest<ApiListResponse<UserAdminItem>>(`/api/v1/users?${q.toString()}`);
  },

  async createUser(payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    roleId: number;
  }) {
    return apiRequest<ApiResponse<UserAdminItem>>('/api/v1/users', {
      method: 'POST',
      body: payload,
    });
  },

  async updateUser(
    id: number,
    payload: Partial<{ isActive: boolean; roleId: number; name: string }>
  ) {
    return apiRequest<ApiResponse<UserAdminItem>>(`/api/v1/users/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async getRoles() {
    return apiRequest<ApiResponse<RoleItem[]>>('/api/v1/roles');
  },

  async getDispositivosMoviles() {
    return apiRequest<ApiListResponse<DispositivoMovilItem>>(
      '/api/v1/app-movil/dispositivos?page=1&pageSize=50'
    );
  },

  async revocarDispositivo(id: number, revocado: boolean) {
    return apiRequest<ApiResponse<DispositivoMovilItem>>(
      `/api/v1/app-movil/dispositivos/${id}/revocar`,
      {
        method: 'POST',
        body: { revocado },
      }
    );
  },

  /* ==================== INCIDENCIAS, VISITAS, AGENTE, BITÁCORA & REPORTES ==================== */
  async getIncidencias(search?: string, estado?: EstadoIncidencia | '') {
    const q = new URLSearchParams({ page: '1', pageSize: '50' });
    if (search) q.set('search', search);
    if (estado) q.set('estado', estado);
    return apiRequest<ApiListResponse<IncidenciaEntity>>(`/api/v1/incidencias?${q.toString()}`);
  },

  async createIncidencia(payload: {
    titulo: string;
    descripcion?: string | null;
    categoria: CategoriaIncidencia;
    severidad: SeveridadIncidencia;
    equipo_id?: number | null;
    funcionario_id?: number | null;
  }) {
    return apiRequest<ApiResponse<IncidenciaEntity>>('/api/v1/incidencias', {
      method: 'POST',
      body: payload,
    });
  },

  async updateIncidencia(
    id: number,
    payload: Partial<{ estado: EstadoIncidencia; solucion: string | null }>
  ) {
    return apiRequest<ApiResponse<IncidenciaEntity>>(`/api/v1/incidencias/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async getVisitas(search?: string) {
    const q = new URLSearchParams({ page: '1', pageSize: '40' });
    if (search) q.set('search', search);
    return apiRequest<ApiListResponse<VisitaResumenEntity>>(`/api/v1/visitas?${q.toString()}`);
  },

  async getAgenteArkora(search?: string) {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest<
      ApiResponse<{
        telemetrias: AgenteTelemetriaMobileItem[];
        metrics: {
          totalEquiposAuditados: number;
          cumplimientoOptimo: number;
          conAlertas: number;
          nodosOnline: number;
          totalNodos: number;
        };
      }>
    >(`/api/v1/agente-arkora${q}`);
  },

  async getBitacora(search?: string) {
    const q = new URLSearchParams({ page: '1', pageSize: '50' });
    if (search) q.set('search', search);
    return apiRequest<ApiListResponse<BitacoraEntity>>(`/api/v1/bitacora?${q.toString()}`);
  },

  async createBitacora(payload: {
    tipo_evento: string;
    titulo: string;
    descripcion?: string | null;
    observaciones?: string | null;
    equipo_origen_id?: number | null;
    funcionario_id?: number | null;
  }) {
    return apiRequest<ApiResponse<BitacoraEntity>>('/api/v1/bitacora', {
      method: 'POST',
      body: payload,
    });
  },

  async getReportsMetrics() {
    return apiRequest<ApiResponse<ReportMetricsData>>('/api/v1/reports/metrics');
  },
};
