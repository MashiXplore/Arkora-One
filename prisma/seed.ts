import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de base de datos...');

  // 1. Roles base del sistema
  const adminRole = await prisma.role.upsert({
    where: { name: 'Administrador' },
    update: {},
    create: {
      name: 'Administrador',
      description: 'Acceso total y gestión completa del sistema',
    },
  });

  await prisma.role.upsert({
    where: { name: 'Técnico' },
    update: {},
    create: {
      name: 'Técnico',
      description: 'Atención de incidencias y mantenimiento de equipos',
    },
  });

  await prisma.role.upsert({
    where: { name: 'Supervisor' },
    update: {},
    create: {
      name: 'Supervisor',
      description: 'Supervisión de asignaciones, órdenes e informes',
    },
  });

  await prisma.role.upsert({
    where: { name: 'Solicitante' },
    update: {},
    create: {
      name: 'Solicitante',
      description: 'Usuario que reporta incidencias y solicita soporte técnico',
    },
  });

  console.log('✅ Roles creados/verificados');

  // 2. Catálogo canónico de los 12 módulos del sistema
  const modules = [
    { name: 'Dashboard', slug: 'dashboard', description: 'Panel principal de métricas ejecutivas y actividad TI' },
    { name: 'Usuarios y Roles', slug: 'users', description: 'Gestión de usuarios, roles y matriz de permisos RBAC' },
    { name: 'Funcionarios', slug: 'funcionarios', description: 'Directorio institucional de funcionarios, agencias y cargos' },
    { name: 'Equipo', slug: 'inventory', description: 'Inventario de parque informático, marcas, tipos y modelos' },
    { name: 'Agente Arkora', slug: 'agente-arkora', description: 'Telemetría en tiempo real, nodos y control remoto de equipos' },
    { name: 'Órdenes de Servicio', slug: 'work-orders', description: 'Órdenes técnicas, asignaciones de custodia y bitácora interna' },
    { name: 'Informes Técnicos', slug: 'informes', description: 'Emisión e impresión de informes técnicos oficiales' },
    { name: 'Incidencias', slug: 'incidents', description: 'Reporte de fallas e histórico integral 360° de equipos' },
    { name: 'Visitas a Agencias', slug: 'visitas', description: 'Registro de visitas técnicas a agencias e informes PDF' },
    { name: 'App Móvil', slug: 'app-movil', description: 'Administración de versiones APK, descargas QR y dispositivos Android' },
    { name: 'Reportes', slug: 'reports', description: 'Generación y exportación de reportes consolidados' },
    { name: 'Configuración', slug: 'settings', description: 'Parámetros institucionales, logos y firmas corporativas' },
  ];

  for (const mod of modules) {
    const createdMod = await prisma.module.upsert({
      where: { slug: mod.slug },
      update: { name: mod.name, description: mod.description },
      create: mod,
    });

    // Permisos completos garantizados para Administrador
    await prisma.rolePermission.upsert({
      where: {
        roleId_moduleId: {
          roleId: adminRole.id,
          moduleId: createdMod.id,
        },
      },
      update: { canCreate: true, canRead: true, canUpdate: true, canDelete: true },
      create: {
        roleId: adminRole.id,
        moduleId: createdMod.id,
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: true,
      },
    });
  }

  console.log('✅ Módulos y Permisos configurados');

  // 3. Usuario Administrador Inicial
  const hashedPassword = await bcrypt.hash('Admin123!', 12);
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      name: 'Administrador Diaconía',
      username: 'admin',
      email: 'admin@diaconia.org.bo',
      passwordHash: hashedPassword,
      roleId: adminRole.id,
      isActive: true,
    },
  });

  console.log(`✅ Usuario Admin creado: admin (${adminUser.email}) / Contraseña: Admin123!`);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
