// src/backend/repositories/role.repository.ts
// Acceso a datos de Roles, Catálogo Canónico de Módulos y Permisos RBAC con Prisma
// Skill: typescript-pro, security-auditor

import { prisma } from '@/backend/db/prisma';
import type {
  CreateRoleInput,
  UpdatePermissionInput,
  UpdateRoleInput,
} from '@/backend/validators/role.validator';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export interface CanonicalModuleDef {
  slug: string;
  name: string;
  description: string;
}

/** Catálogo oficial de los 12 módulos del sistema en orden del menú lateral */
export const CANONICAL_MODULES: CanonicalModuleDef[] = [
  { slug: 'dashboard', name: 'Dashboard', description: 'Panel principal de métricas ejecutivas y actividad TI' },
  { slug: 'users', name: 'Usuarios y Roles', description: 'Gestión de usuarios, roles y matriz de permisos RBAC' },
  { slug: 'funcionarios', name: 'Funcionarios', description: 'Directorio institucional de funcionarios, agencias y cargos' },
  { slug: 'inventory', name: 'Equipo', description: 'Inventario de parque informático, marcas, tipos y modelos' },
  { slug: 'agente-arkora', name: 'Agente Arkora', description: 'Telemetría en tiempo real, nodos y control remoto de equipos' },
  { slug: 'work-orders', name: 'Órdenes de Servicio', description: 'Órdenes técnicas, asignaciones de custodia y bitácora interna' },
  { slug: 'informes', name: 'Informes Técnicos', description: 'Emisión e impresión de informes técnicos oficiales' },
  { slug: 'incidents', name: 'Incidencias', description: 'Reporte de fallas e histórico integral 360° de equipos' },
  { slug: 'visitas', name: 'Visitas a Agencias', description: 'Registro de visitas técnicas a agencias e informes PDF' },
  { slug: 'app-movil', name: 'App Móvil', description: 'Administración de versiones APK, descargas QR y dispositivos Android' },
  { slug: 'reports', name: 'Reportes', description: 'Generación y exportación de reportes consolidados' },
  { slug: 'settings', name: 'Configuración', description: 'Parámetros institucionales, logos y firmas corporativas' },
];

export const LEGACY_MERGED_SLUGS = new Set(['assignments', 'bitacora']);

const BASE_ROLE_KEYS = new Set(['ADMINISTRADOR', 'TECNICO', 'SUPERVISOR', 'SOLICITANTE']);

interface PermFlags {
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

const NONE: PermFlags = { canRead: false, canCreate: false, canUpdate: false, canDelete: false };
const READ_ONLY: PermFlags = { canRead: true, canCreate: false, canUpdate: false, canDelete: false };
const READ_CREATE: PermFlags = { canRead: true, canCreate: true, canUpdate: false, canDelete: false };
const READ_UPDATE: PermFlags = { canRead: true, canCreate: false, canUpdate: true, canDelete: false };
const READ_CREATE_UPDATE: PermFlags = { canRead: true, canCreate: true, canUpdate: true, canDelete: false };
const FULL: PermFlags = { canRead: true, canCreate: true, canUpdate: true, canDelete: true };

/** Permisos iniciales predeterminados por rol base (los roles nuevos inician restringidos) */
const DEFAULT_ROLE_MATRIX: Record<string, Record<string, PermFlags>> = {
  TECNICO: {
    dashboard: READ_ONLY,
    users: NONE,
    funcionarios: READ_ONLY,
    inventory: READ_CREATE_UPDATE,
    'agente-arkora': READ_UPDATE,
    'work-orders': READ_CREATE_UPDATE,
    informes: READ_CREATE_UPDATE,
    incidents: READ_CREATE_UPDATE,
    visitas: READ_CREATE_UPDATE,
    'app-movil': NONE,
    reports: READ_ONLY,
    settings: NONE,
  },
  SUPERVISOR: {
    dashboard: READ_ONLY,
    users: NONE,
    funcionarios: READ_ONLY,
    inventory: READ_ONLY,
    'agente-arkora': READ_ONLY,
    'work-orders': READ_CREATE_UPDATE,
    informes: READ_ONLY,
    incidents: READ_CREATE_UPDATE,
    visitas: READ_ONLY,
    'app-movil': NONE,
    reports: READ_ONLY,
    settings: NONE,
  },
  SOLICITANTE: {
    dashboard: READ_ONLY,
    users: NONE,
    funcionarios: NONE,
    inventory: READ_ONLY,
    'agente-arkora': NONE,
    'work-orders': READ_CREATE,
    informes: NONE,
    incidents: READ_CREATE,
    visitas: NONE,
    'app-movil': NONE,
    reports: NONE,
    settings: NONE,
  },
};

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function getDefaultPermissionForRole(roleName: string, moduleSlug: string): PermFlags {
  const key = normalizeKey(roleName);
  if (key === 'ADMINISTRADOR') return FULL;
  return DEFAULT_ROLE_MATRIX[key]?.[moduleSlug] ?? NONE;
}

export const roleRepository = {
  /** Sincroniza de forma incremental los 12 módulos oficiales en MySQL */
  async ensureCanonicalModules() {
    const synced = [];
    for (const mod of CANONICAL_MODULES) {
      const record = await prisma.module.upsert({
        where: { slug: mod.slug },
        update: {
          name: mod.name,
          description: mod.description,
        },
        create: mod,
      });
      synced.push(record);
    }
    return synced;
  },

  /** Obtiene la lista de roles con conteo de usuarios */
  async findAll() {
    return prisma.role.findMany({
      include: {
        _count: {
          select: { users: true },
        },
      },
      orderBy: { id: 'asc' },
    });
  },

  /** Obtiene todos los roles junto con la matriz de permisos ordenada por módulo oficial */
  async findAllWithPermissions() {
    const canonicalModules = await this.ensureCanonicalModules();
    const canonicalOrder = new Map<string, number>(
      CANONICAL_MODULES.map((m, idx) => [m.slug, idx])
    );

    const roles = await prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { module: true },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    // Asegurar que cada rol tenga entradas para los 12 módulos oficiales
    for (const role of roles) {
      const isAdmin = normalizeKey(role.name) === 'ADMINISTRADOR';
      for (const mod of canonicalModules) {
        const existing = role.rolePermissions.find((rp) => rp.moduleId === mod.id);
        if (!existing) {
          const defaults = getDefaultPermissionForRole(role.name, mod.slug);
          await prisma.rolePermission.create({
            data: {
              roleId: role.id,
              moduleId: mod.id,
              ...defaults,
            },
          });
        } else if (
          isAdmin &&
          (!existing.canCreate || !existing.canRead || !existing.canUpdate || !existing.canDelete)
        ) {
          await prisma.rolePermission.update({
            where: { id: existing.id },
            data: FULL,
          });
        }
      }
    }

    const updatedRoles = await prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { module: true },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    // Ocultar slugs heredados fusionados y ordenar según el menú oficial
    return updatedRoles.map((role) => ({
      ...role,
      rolePermissions: role.rolePermissions
        .filter((rp) => !LEGACY_MERGED_SLUGS.has(rp.module.slug))
        .sort(
          (a, b) =>
            (canonicalOrder.get(a.module.slug) ?? 999) -
            (canonicalOrder.get(b.module.slug) ?? 999)
        ),
    }));
  },

  /** Crea un nuevo rol personalizado con permisos inicialmente restringidos (todo en false) */
  async createRole(data: CreateRoleInput) {
    const normalizedTarget = normalizeKey(data.name);
    const existingRoles = await prisma.role.findMany({ select: { id: true, name: true } });
    if (existingRoles.some((r) => normalizeKey(r.name) === normalizedTarget)) {
      throw new Error('DUPLICATE_ROLE:Ya existe un rol con ese nombre');
    }

    const canonicalModules = await this.ensureCanonicalModules();

    const created = await prisma.role.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        rolePermissions: {
          create: canonicalModules.map((mod) => ({
            moduleId: mod.id,
            canRead: false,
            canCreate: false,
            canUpdate: false,
            canDelete: false,
          })),
        },
      },
      include: {
        rolePermissions: {
          include: { module: true },
        },
        _count: {
          select: { users: true },
        },
      },
    });

    return created;
  },

  /** Actualiza nombre o descripción de un rol personalizado */
  async updateRole(id: number, data: UpdateRoleInput) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) {
      throw new Error('NOT_FOUND:Rol no encontrado');
    }

    if (normalizeKey(role.name) === 'ADMINISTRADOR' && data.name) {
      throw new Error('FORBIDDEN:No se puede renombrar el rol Administrador');
    }

    if (data.name) {
      const targetKey = normalizeKey(data.name);
      const others = await prisma.role.findMany({
        where: { id: { not: id } },
        select: { name: true },
      });
      if (others.some((r) => normalizeKey(r.name) === targetKey)) {
        throw new Error('DUPLICATE_ROLE:Ya existe otro rol con ese nombre');
      }
    }

    return prisma.role.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.description !== undefined && { description: data.description?.trim() || null }),
      },
      include: {
        _count: { select: { users: true } },
      },
    });
  },

  /** Elimina un rol personalizado si no es un rol base ni tiene usuarios asignados */
  async deleteRole(id: number) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });

    if (!role) {
      throw new Error('NOT_FOUND:Rol no encontrado');
    }
    if (BASE_ROLE_KEYS.has(normalizeKey(role.name))) {
      throw new Error('FORBIDDEN:No se pueden eliminar los roles base del sistema');
    }
    if (role._count.users > 0) {
      throw new Error(
        `CONFLICT:El rol "${role.name}" tiene ${role._count.users} usuario(s) asignado(s). Reasígnalos antes de eliminarlo.`
      );
    }

    return prisma.role.delete({ where: { id } });
  },

  /** Actualiza permisos de un rol para un módulo específico con coherencia automática */
  async updatePermission(data: UpdatePermissionInput) {
    const { roleId, moduleId, ...incoming } = data;

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new Error('NOT_FOUND:Rol no encontrado');
    }
    if (normalizeKey(role.name) === 'ADMINISTRADOR') {
      throw new Error('FORBIDDEN:El rol Administrador mantiene acceso total permanente');
    }

    const updateData: Partial<PermFlags> = { ...incoming };

    // Si se desactiva "Ver", desactivar también Crear, Editar y Eliminar
    if (incoming.canRead === false) {
      updateData.canCreate = false;
      updateData.canUpdate = false;
      updateData.canDelete = false;
    }

    // Si se activa Crear, Editar o Eliminar, garantizar que "Ver" quede activo
    if (incoming.canCreate === true || incoming.canUpdate === true || incoming.canDelete === true) {
      updateData.canRead = true;
    }

    return prisma.rolePermission.upsert({
      where: {
        roleId_moduleId: {
          roleId,
          moduleId,
        },
      },
      update: updateData,
      create: {
        roleId,
        moduleId,
        canRead: updateData.canRead ?? false,
        canCreate: updateData.canCreate ?? false,
        canUpdate: updateData.canUpdate ?? false,
        canDelete: updateData.canDelete ?? false,
      },
      include: {
        module: true,
        role: true,
      },
    });
  },

  /** Semilla/Creación inicial de usuarios para los roles base */
  async seedDemoUsers() {
    const roles = await prisma.role.findMany();
    const defaultPassword = await bcrypt.hash('Password123!', SALT_ROUNDS);

    const initialUsers = [
      {
        name: 'Carlos Técnico TI',
        username: 'tecnico.carlos',
        email: 'tecnico@diaconia.org.bo',
        roleName: 'Técnico',
      },
      {
        name: 'María Supervisora',
        username: 'supervisor.maria',
        email: 'supervisor@diaconia.org.bo',
        roleName: 'Supervisor',
      },
      {
        name: 'Juan Solicitante',
        username: 'solicitante.juan',
        email: 'solicitante@diaconia.org.bo',
        roleName: 'Solicitante',
      },
    ];

    const createdUsers = [];

    for (const item of initialUsers) {
      const role = roles.find((r) => normalizeKey(r.name) === normalizeKey(item.roleName));
      if (role) {
        const user = await prisma.user.upsert({
          where: { username: item.username },
          update: {},
          create: {
            name: item.name,
            username: item.username,
            email: item.email,
            passwordHash: defaultPassword,
            roleId: role.id,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: { select: { id: true, name: true } },
          },
        });
        createdUsers.push(user);
      }
    }

    return createdUsers;
  },
};
