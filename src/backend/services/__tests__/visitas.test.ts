// src/backend/services/__tests__/visitas.test.ts
// Suite de Pruebas Unitarias y Conformidad de Skills para el Módulo «Visitas a Agencias»

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAntecedentesSugeridos,
  buildReferenciaSugerida,
  classifyEquipoCategoria,
  reconciliarEquiposConInventario,
  type InventarioFuncionarioLite,
} from '../visita-precarga.helper';
import { createVisitaSchema } from '../../validators/visita.validator';
import { validarEquiposSinDuplicados } from '../visita.service';
import {
  detectImageTypeFromBuffer,
  isPdfBuffer,
  visitaStorageService,
} from '../visita-storage.service';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  ❌ [FAIL] ${testName}${detail ? ` — ${detail}` : ''}`);
  }
}

async function runTests() {
  console.log('\n🧪 INICIANDO TEST SUITE: MÓDULO VISITAS A AGENCIAS');
  console.log('====================================================');

  // ───────────────────────────────────────────────────────────────────────────
  // GRUPO 1: CLASIFICACIÓN Y PRECARGA AUTOMÁTICA
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n📦 Grupo 1: Precarga Automática y Reconciliación de Inventario');

  assert(classifyEquipoCategoria('CPU Desktop') === 'cpu', 'Clasifica CPU Desktop como cpu');
  assert(classifyEquipoCategoria('Laptop / Portátil') === 'cpu', 'Clasifica Laptop como cpu (D7)');
  assert(classifyEquipoCategoria('Monitor LED 24"') === 'pantalla', 'Clasifica Monitor LED como pantalla');
  assert(classifyEquipoCategoria('Impresora Multifunción') === 'otro', 'Clasifica Impresora como otro');

  const inventarioActual: InventarioFuncionarioLite[] = [
    {
      id: 1,
      nombre: 'Ana Pérez',
      cargo_nombre: 'Cajera',
      equipos: [
        { id: 101, numero_etiqueta: '05-0100', tipo_nombre: 'CPU' },
        { id: 102, numero_etiqueta: '05-0101', tipo_nombre: 'Monitor LED' },
      ],
    },
    {
      id: 2,
      nombre: 'Carlos Rojas',
      cargo_nombre: 'Oficial de Crédito',
      equipos: [{ id: 103, numero_etiqueta: '05-0200', tipo_nombre: 'Laptop' }],
    },
  ];

  // Primer informe
  const primer = reconciliarEquiposConInventario(null, inventarioActual, {
    incluye_mant_hardware: true,
    incluye_act_software: false,
    incluye_revision: false,
    incluye_incidencia: false,
  });

  assert(primer.equipos.length === 2, 'Primer informe precarga 2 estaciones desde inventario');
  assert(primer.equipos[0].cpu_codigo === '05-0100', 'Primer informe asigna CPU 05-0100 a Ana Pérez');
  assert(primer.equipos[0].pantalla_codigo === '05-0101', 'Primer informe asigna Pantalla 05-0101');
  assert(
    primer.equipos[1].cpu_codigo === '05-0200' && primer.equipos[1].pantalla_codigo === null,
    'Primer informe coloca Laptop como CPU sin pantalla'
  );
  assert(primer.resumenCambios.cambiosDetectados === 0, 'Primer informe reporta 0 cambios');

  // Segundo informe con cambios: Carlos cambió laptop a 05-0999 y entró Lucía nueva
  const inventarioSiguiente: InventarioFuncionarioLite[] = [
    inventarioActual[0],
    {
      id: 2,
      nombre: 'Carlos Rojas',
      cargo_nombre: 'Oficial de Crédito',
      equipos: [{ id: 109, numero_etiqueta: '05-0999', tipo_nombre: 'Laptop' }],
    },
    {
      id: 3,
      nombre: 'Lucía Gómez',
      cargo_nombre: 'Jefa de Agencia',
      equipos: [{ id: 110, numero_etiqueta: '05-0300', tipo_nombre: 'CPU' }],
    },
  ];

  const segundo = reconciliarEquiposConInventario(primer.equipos, inventarioSiguiente, {
    incluye_mant_hardware: true,
    incluye_act_software: true,
    incluye_revision: false,
    incluye_incidencia: false,
  });

  assert(
    segundo.equipos.length === 3,
    'Segundo informe hereda las 2 filas anteriores y añade el funcionario nuevo (3 total)'
  );
  assert(
    Boolean(segundo.equipos[1].cambio_detectado?.includes('05-0200') && segundo.equipos[1].cambio_detectado?.includes('05-0999')),
    'Detecta cambio de CPU en inventario para Carlos Rojas'
  );
  assert(
    segundo.equipos[2].origen === 'inventario_nuevo' && segundo.resumenCambios.nuevosFuncionarios === 1,
    'Detecta nuevo funcionario en agencia con equipo asignado'
  );
  assert(
    segundo.equipos.every((e) => e.mant_hardware && e.act_software),
    'Aplica flags de Mant HW y Act SW combinados en la nueva visita'
  );

  const antec = buildAntecedentesSugeridos(
    {
      codigo: 'INF-DTI-001/2026',
      fecha_visita: '2026-08-15',
      incluye_mant_hardware: true,
      incluye_act_software: false,
      incluye_revision: false,
      incluye_incidencia: false,
    },
    'Agencia Viacha'
  );
  assert(
    antec.includes('INF-DTI-001/2026') && antec.includes('Agencia Viacha'),
    'Genera texto de antecedentes con código anterior y agencia'
  );

  const ref = buildReferenciaSugerida('Agencia El Alto', {
    incluye_mant_hardware: true,
    incluye_act_software: true,
    incluye_revision: false,
    incluye_incidencia: false,
  });
  assert(
    ref.includes('Mantenimiento Preventivo de Hardware') && ref.includes('Actualización de Software'),
    'Construye referencia combinada HW + SW'
  );

  // ───────────────────────────────────────────────────────────────────────────
  // GRUPO 2: VALIDACIONES DE NEGOCIO Y SEGURIDAD DE ARCHIVOS
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n🔒 Grupo 2: Validaciones Zod (V1, V6) y Seguridad de Archivos');

  const invalidSinTipos = createVisitaSchema.safeParse({
    agencia_id: 1,
    fecha_visita: '2026-11-18',
    incluye_mant_hardware: false,
    incluye_act_software: false,
    incluye_revision: false,
    incluye_incidencia: false,
  });
  assert(!invalidSinTipos.success, 'V1: Rechaza visita sin ningún tipo de trabajo marcado');

  const dupError = validarEquiposSinDuplicados([
    { funcionario_nombre: 'Ana', cpu_codigo: '05-0100', pantalla_codigo: null },
    { funcionario_nombre: 'Luis', cpu_codigo: '05-0100', pantalla_codigo: null },
  ]);
  assert(dupError !== null, 'V6: Rechaza códigos de CPU duplicados en el mismo informe');

  const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0, 0, 0, 0, 0, 0]);
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const pdfBuf = Buffer.from('%PDF-1.7\n...');
  const fakeBuf = Buffer.from('NOT_A_PDF_FILE');

  assert(detectImageTypeFromBuffer(jpgBuf) === 'jpg', 'Detecta magic bytes JPEG válidos');
  assert(detectImageTypeFromBuffer(pngBuf) === 'png', 'Detecta magic bytes PNG válidos');
  assert(isPdfBuffer(pdfBuf), 'Acepta buffer con firma %PDF- válida');
  assert(!isPdfBuffer(fakeBuf), 'Rechaza archivo falso sin cabecera %PDF-');

  let pathTraversalBlocked = false;
  try {
    visitaStorageService.resolveSafeFilePath(['..', '..', '.env']);
  } catch {
    pathTraversalBlocked = true;
  }
  assert(pathTraversalBlocked, 'Bloquea intento de Path Traversal fuera de storage/visitas');

  // ───────────────────────────────────────────────────────────────────────────
  // GRUPO 3: CONFORMIDAD ESTRICTA CON SKILLS Y REGLAS UI (AGENTS.md)
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n🎨 Grupo 3: Conformidad UI (compact-operational-modals, persistent-table-state, Regla 5)');

  const visitasDir = path.resolve(process.cwd(), 'src/frontend/components/modules/visitas');
  const visitasFiles = fs.readdirSync(visitasDir).filter((f) => f.endsWith('.tsx'));

  let hasEjPlaceholder = false;
  let hasAnyType = false;

  for (const file of visitasFiles) {
    const content = fs.readFileSync(path.join(visitasDir, file), 'utf-8');
    if (/placeholder=["'][^"']*Ej:/i.test(content)) {
      hasEjPlaceholder = true;
    }
    if (/:\s*any\b|\bas any\b/.test(content)) {
      hasAnyType = true;
    }
  }

  assert(!hasEjPlaceholder, 'Regla 13.3 / 15.2: Cero placeholders con "Ej:" en componentes del módulo');
  assert(!hasAnyType, 'Regla 5: Cero usos de "any" en componentes de visitas');

  const createModalSrc = fs.readFileSync(path.join(visitasDir, 'VisitaCreateModal.tsx'), 'utf-8');
  const editModalSrc = fs.readFileSync(path.join(visitasDir, 'VisitaEditModal.tsx'), 'utf-8');
  const cierreModalSrc = fs.readFileSync(path.join(visitasDir, 'VisitaCierreModal.tsx'), 'utf-8');

  assert(
    createModalSrc.includes('hideHeader={true}') &&
      editModalSrc.includes('hideHeader={true}') &&
      cierreModalSrc.includes('hideHeader={true}'),
    'Modales usan hideHeader={true} con cabecera directa sin subtítulos'
  );
  assert(
    !createModalSrc.includes('>Cancelar<') &&
      !editModalSrc.includes('>Cancelar<') &&
      !cierreModalSrc.includes('>Cancelar<'),
    'Modales omiten botón redundante Cancelar en pie'
  );

  const printModalSrc = fs.readFileSync(path.join(visitasDir, 'VisitaPrintModal.tsx'), 'utf-8');
  const hookIdx = printModalSrc.indexOf('useEffect(');
  const earlyReturnIdx = printModalSrc.indexOf('if (!isOpen || !visita) return null;');
  assert(
    hookIdx > -1 && earlyReturnIdx > -1 && hookIdx < earlyReturnIdx,
    'Regla 12.2: Hooks en VisitaPrintModal declarados antes del retorno temprano'
  );

  const tableSrc = fs.readFileSync(path.join(visitasDir, 'VisitasTable.tsx'), 'utf-8');
  assert(
    tableSrc.includes('tableId="visitas"') &&
      tableSrc.includes('enableColumnResizing={true}') &&
      tableSrc.includes('arkora_page_size_visitas'),
    'Skill persistent-table-state: tableId, redimensión y tamaño de página persistente en localStorage'
  );

  const pageSrc = fs.readFileSync(path.join(visitasDir, 'VisitasPage.tsx'), 'utf-8');
  assert(
    pageSrc.includes('return false;') && pageSrc.includes('arkora_metrics_visible_visitas'),
    'Regla 11.3: Métricas inician ocultas por defecto y persisten en localStorage'
  );

  console.log('\n====================================================');
  console.log(`📊 RESULTADOS: ${passedTests}/${totalTests} pruebas pasaron.`);
  if (failedTests > 0) {
    console.error(`❌ ${failedTests} pruebas fallaron.`);
    process.exit(1);
  }
  console.log('🎉 ¡TODAS LAS PRUEBAS DEL MÓDULO VISITAS PASARON!');
}

runTests().catch((err) => {
  console.error('❌ Error fatal en test suite:', err);
  process.exit(1);
});
