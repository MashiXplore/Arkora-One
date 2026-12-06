// src/backend/services/__tests__/app-movil.test.ts
// Suite de pruebas automatizadas: Auth Móvil, Permisos RBAC, Seguridad APK y Conformidad UI

import fs from 'fs';
import path from 'path';
import { prisma } from '@/backend/db/prisma';
import {
  signApkDownloadToken,
  signMobileAccessToken,
  verifyApkDownloadToken,
  verifyRawSessionToken,
} from '@/backend/middleware/auth.middleware';
import {
  hasModulePermission,
  isAdminRole,
  normalizeRoleKey,
} from '@/backend/middleware/permission.middleware';
import {
  ApkValidationError,
  resolveSafeApkPath,
  validateApkBuffer,
} from '@/backend/services/app-movil-storage.service';
import { hashRefreshToken } from '@/backend/services/auth-movil.service';
import {
  createAppMovilVersionMetaSchema,
  mobileLoginSchema,
} from '@/backend/validators/app-movil.validator';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ❌ [FAIL] ${name}:`, err instanceof Error ? err.message : err);
  }
}

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

async function run() {
  console.log('\n📱 INICIANDO TEST SUITE: AUTH MÓVIL, RBAC & MÓDULO APP MÓVIL');
  console.log('============================================================\n');

  console.log('🔐 Grupo 1: Tokens Móviles, Refresh Hash y Permisos RBAC');

  await test('hashRefreshToken genera digest SHA-256 determinístico de 64 caracteres', () => {
    const h1 = hashRefreshToken('token-secreto-prueba-1234567890');
    const h2 = hashRefreshToken('token-secreto-prueba-1234567890');
    assert(h1 === h2 && h1.length === 64, 'Hash SHA-256 inválido');
  });

  await test('signMobileAccessToken firma JWT verificable por verifyRawSessionToken', async () => {
    const token = await signMobileAccessToken(
      {
        userId: 1,
        name: 'Administrador Diaconía',
        email: 'admin@diaconia.org.bo',
        role: 'ADMINISTRADOR',
        isActive: true,
      },
      999999 // dispositivo inexistente -> debe rechazarse por revocación/inexistencia
    );
    const verifiedMissingDevice = await verifyRawSessionToken(token);
    assert(
      verifiedMissingDevice === null,
      'Un token móvil cuyo dispositivo no existe o fue revocado debe ser rechazado'
    );
  });

  await test('Token QR de descarga (apk_download) valida para su versión y se rechaza como sesión', async () => {
    const { token } = await signApkDownloadToken(42);
    const okRight = await verifyApkDownloadToken(token, 42);
    const okWrong = await verifyApkDownloadToken(token, 99);
    const asSession = await verifyRawSessionToken(token);

    assert(okRight === true, 'Debe aceptar versionId coincidente');
    assert(okWrong === false, 'Debe rechazar versionId distinto');
    assert(asSession === null, 'Nunca debe aceptarse un token de descarga como sesión API');
  });

  await test('Normalización de roles soporta mayúsculas y tildes (Administrador / Técnico)', () => {
    assert(isAdminRole('Administrador') === true, 'Debe detectar Administrador');
    assert(isAdminRole('ADMINISTRADOR') === true, 'Debe detectar ADMINISTRADOR');
    assert(normalizeRoleKey('Técnico') === 'TECNICO', 'Debe normalizar Técnico -> TECNICO');
  });

  await test('RBAC en MySQL: Administrador tiene create/delete en app-movil y Solicitante no', async () => {
    const adminCanCreate = await hasModulePermission('Administrador', 'app-movil', 'create');
    const solCanDelete = await hasModulePermission('Solicitante', 'app-movil', 'delete');
    const techCanCreateOrder = await hasModulePermission('Técnico', 'work-orders', 'create');

    assert(adminCanCreate === true, 'Administrador debe poder publicar APK');
    assert(solCanDelete === false, 'Solicitante no debe poder eliminar APK');
    assert(techCanCreateOrder === true, 'Técnico debe poder crear órdenes de servicio');
  });

  console.log('\n📦 Grupo 2: Validación Binaria de Paquetes APK y Path Traversal');

  await test('Acepta buffer con firma PK\\x03\\x04 y entrada AndroidManifest.xml', () => {
    const header = Buffer.from([0x50, 0x4b, 0x03, 0x04, ...new Array(60).fill(0)]);
    const manifestEntry = Buffer.from('META-INF/MANIFEST.MF AndroidManifest.xml classes.dex', 'utf8');
    const validApkBuf = Buffer.concat([header, manifestEntry]);

    const res = validateApkBuffer(validApkBuf);
    assert(res.sha256.length === 64 && res.tamanoBytes === validApkBuf.length, 'Resultado inválido');
  });

  await test('Rechaza archivo falso sin firma binaria PK ZIP', () => {
    const fake = Buffer.alloc(128, 0x41);
    let threw = false;
    try {
      validateApkBuffer(fake);
    } catch (e) {
      threw = e instanceof ApkValidationError;
    }
    assert(threw, 'Debe rechazar buffer que no inicia con PK\\x03\\x04');
  });

  await test('Rechaza archivo ZIP ordinario que carece de AndroidManifest.xml', () => {
    const zipOnly = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.alloc(100, 0x20),
      Buffer.from('documento.txt', 'utf8'),
    ]);
    let threw = false;
    try {
      validateApkBuffer(zipOnly);
    } catch (e) {
      threw = e instanceof ApkValidationError;
    }
    assert(threw, 'Debe rechazar ZIP sin AndroidManifest.xml');
  });

  await test('Bloquea intento de Path Traversal fuera de storage/app-movil', () => {
    let threw = false;
    try {
      resolveSafeApkPath('../../.env');
    } catch (e) {
      threw = e instanceof ApkValidationError;
    }
    assert(threw, 'Debe bloquear rutas ../');
  });

  await test('Zod valida esquemas de login móvil y metadatos SemVer de APK', () => {
    const okLogin = mobileLoginSchema.safeParse({
      email: 'admin',
      password: 'Admin123!',
      dispositivo: { device_id: 'android-test-001', marca_modelo: 'Samsung A54' },
    });
    const badSemver = createAppMovilVersionMetaSchema.safeParse({
      version_nombre: 'version_invalida',
      version_codigo: 1,
    });
    assert(okLogin.success === true, 'Login móvil válido debe pasar');
    assert(badSemver.success === false, 'Formato no SemVer debe fallar');
  });

  console.log('\n🎨 Grupo 3: Conformidad UI del Módulo Web App Móvil (AGENTS.md & Skills)');

  const uiDir = path.resolve(process.cwd(), 'src/frontend/components/modules/app-movil');
  const uiFiles = fs
    .readdirSync(uiDir)
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => ({ name: f, content: fs.readFileSync(path.join(uiDir, f), 'utf8') }));

  await test('Cero placeholders con "Ej:" en componentes del módulo App Móvil', () => {
    for (const file of uiFiles) {
      assert(!/Ej:/i.test(file.content), `Se encontró "Ej:" en ${file.name}`);
    }
  });

  await test('Cero usos de tipo explícito "any" en componentes de App Móvil', () => {
    for (const file of uiFiles) {
      assert(!/:\s*any\b|<any>|as\s+any\b/.test(file.content), `Se encontró "any" en ${file.name}`);
    }
  });

  await test('Modales usan hideHeader={true} y omiten botón redundante Cancelar', () => {
    const modals = uiFiles.filter((f) => f.name.endsWith('Modal.tsx'));
    assert(modals.length === 2, 'Deben existir 2 modales en App Móvil (Configuración y QR)');
    for (const m of modals) {
      assert(m.content.includes('hideHeader={true}'), `${m.name} debe usar hideHeader={true}`);
      assert(!/>\s*Cancelar\s*</.test(m.content), `${m.name} no debe incluir botón Cancelar`);
    }
  });

  await test('AppMovilPage ofrece descarga directa e instalación QR sin pedir subir APK', () => {
    const pageContent = uiFiles.find((f) => f.name === 'AppMovilPage.tsx')?.content ?? '';
    const mainTable = uiFiles.find((f) => f.name === 'AppMovilTable.tsx')?.content ?? '';

    assert(
      pageContent.includes('Descargar APK') && pageContent.includes('Instalar por QR'),
      'AppMovilPage debe exponer Descargar APK e Instalar por QR'
    );
    assert(
      !pageContent.includes('Publicar Versión') && !pageContent.includes('Subir APK'),
      'AppMovilPage no debe pedir al usuario subir un APK manualmente'
    );
    assert(
      pageContent.includes('arkora_metrics_visible_app-movil') &&
        pageContent.includes('return false;'),
      'Métricas deben iniciar ocultas por defecto'
    );
    assert(
      mainTable.includes('tableId="app_movil_dispositivos"') &&
        mainTable.includes('arkora_page_size_app_movil_dispositivos'),
      'AppMovilTable debe persistir tableId y tamaño de página'
    );
  });

  console.log('\n============================================================');
  console.log(`📊 RESULTADOS: ${passed}/${passed + failed} pruebas pasaron.`);
  if (failed > 0) {
    process.exitCode = 1;
  } else {
    console.log('🎉 ¡TODAS LAS PRUEBAS DE AUTH MÓVIL Y APP MÓVIL PASARON!\n');
  }
}

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
