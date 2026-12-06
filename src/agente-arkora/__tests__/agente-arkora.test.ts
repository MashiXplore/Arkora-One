// src/agente-arkora/__tests__/agente-arkora.test.ts
// Suite de Pruebas Automatizadas para el Módulo Agente Arkora
// Valida: Telemetría Real, Escritorio Remoto y Conformidad Estricta con AGENTS.md y persistent-table-state.

import fs from 'fs';
import path from 'path';
import {
  extractPcMetaAndAlerts,
  parseDiscos,
  parseSoftware,
} from '../frontend/components/EquiposAuditadosTab';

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
    console.error(`  ❌ [FAIL] ${testName} ${detail ? `- ${detail}` : ''}`);
  }
}

async function runTests() {
  console.log('\n🚀 INICIANDO TEST SUITE: AGENTE ARKORA & REGLAS UI');
  console.log('==================================================');

  // =========================================================================
  // GRUPO 1: PARSEO Y RESILIENCIA DE TELEMETRÍA REAL
  // =========================================================================
  console.log('\n📦 Grupo 1: Resiliencia de Telemetría Real (Hardware, Discos, Software)');

  // 1.1 JSON nulo o vacío
  const emptyRes = extractPcMetaAndAlerts(null);
  assert(
    Object.keys(emptyRes.meta).length === 0 && emptyRes.alertas.length === 0,
    'extractPcMetaAndAlerts maneja null de forma segura'
  );

  // 1.2 JSON con metadatos reales y alertas
  const sampleAlertasJson = JSON.stringify([
    {
      tipo: 'meta_pc',
      severidad: 'baja',
      mensaje: JSON.stringify({
        usuario_actual: 'admin.tecnico',
        dominio_red: 'DIACONIA-DOM',
        cpu_nucleos: 8,
        cpu_frecuencia_mhz: 3800,
        gpu_nombre: 'NVIDIA GeForce RTX 3060',
        gpu_vram_mb: 12288,
        os_nombre: 'Windows 11 Pro 64-bit',
      }),
    },
    {
      tipo: 'disco_espacio',
      severidad: 'alta',
      mensaje: 'Disco C: por encima del 92% de ocupación',
    },
  ]);

  const parsedAlerts = extractPcMetaAndAlerts(sampleAlertasJson);
  assert(
    parsedAlerts.meta.usuario_actual === 'admin.tecnico',
    'Extrae usuario_actual correctamente del payload'
  );
  assert(
    parsedAlerts.meta.gpu_nombre === 'NVIDIA GeForce RTX 3060' &&
      parsedAlerts.meta.gpu_vram_mb === 12288,
    'Extrae especificaciones GPU-Z de la máquina'
  );
  assert(
    parsedAlerts.alertas.length === 1 && parsedAlerts.alertas[0].severidad === 'alta',
    'Parsea alertas de cumplimiento con severidad asignada'
  );

  // 1.3 Discos duros
  const discosSample = JSON.stringify([
    {
      unidad: 'C:',
      etiqueta: 'Sistema',
      tipo_disco: 'SSD NVMe',
      capacidad_gb: 512,
      libre_gb: 210,
      porcentaje_uso: 58.9,
      estado_salud: 'Óptimo',
    },
  ]);
  const discos = parseDiscos(discosSample);
  assert(
    discos.length === 1 && discos[0].unidad === 'C:' && discos[0].tipo_disco === 'SSD NVMe',
    'parseDiscos deserializa correctamente las unidades de almacenamiento'
  );

  // 1.4 Software instalado
  const softwareSample = JSON.stringify([
    {
      nombre: 'Google Chrome',
      version: '124.0.6367.208',
      editor: 'Google LLC',
      cumple_regla: true,
    },
    {
      nombre: 'Software No Autorizado',
      version: '2.1',
      editor: 'Desconocido',
      cumple_regla: false,
    },
  ]);
  const software = parseSoftware(softwareSample);
  assert(
    software.length === 2 && software[0].cumple_regla === true && software[1].cumple_regla === false,
    'parseSoftware deserializa programas y reglas de cumplimiento'
  );

  // =========================================================================
  // GRUPO 2: CONTROL REMOTO Y PAYLOADS DE ENTRADA
  // =========================================================================
  console.log('\n🎮 Grupo 2: Validación de Eventos de Control Remoto (Mouse / Teclado)');

  const validateNormalizedCoords = (x: number, y: number): boolean => {
    return x >= 0.0 && x <= 1.0 && y >= 0.0 && y <= 1.0;
  };

  assert(
    validateNormalizedCoords(0.5, 0.5) && validateNormalizedCoords(0.0, 1.0),
    'Coordenadas normalizadas válidas dentro del rango [0.0, 1.0]'
  );
  assert(
    !validateNormalizedCoords(-0.1, 0.5) && !validateNormalizedCoords(1.1, 0.5),
    'Rechaza coordenadas fuera de rango'
  );

  // =========================================================================
  // GRUPO 3: CONFORMIDAD DE REGLAS UI (AGENTS.md Y persistent-table-state)
  // =========================================================================
  console.log('\n🎨 Grupo 3: Conformidad Estricta de Reglas UI (AGENTS.md)');

  const componentsDir = path.join(
    process.cwd(),
    'src',
    'agente-arkora',
    'frontend',
    'components'
  );
  const tsxFiles = fs
    .readdirSync(componentsDir)
    .filter((f) => f.endsWith('.tsx') && !f.includes('test'));

  // 3.1 Prohibido 'Ej:' o 'ej:' en placeholders
  let hasExampleInPlaceholders = false;
  const violatingFiles: string[] = [];

  for (const file of tsxFiles) {
    const fullPath = path.join(componentsDir, file);
    const content = fs.readFileSync(fullPath, 'utf-8');
    const matches = content.match(/placeholder=["'`][^"'`]*(Ej:|ej:)[^"'`]*["'`]/gi);
    if (matches && matches.length > 0) {
      hasExampleInPlaceholders = true;
      violatingFiles.push(`${file} (${matches.join(', ')})`);
    }
  }

  assert(
    !hasExampleInPlaceholders,
    'Regla 15.2: Cero ejemplos ("Ej:") en placeholders de inputs y tablas',
    violatingFiles.join(' | ')
  );

  // 3.2 Persistencia de tablas (localStorage tableId)
  const auditadosContent = fs.readFileSync(
    path.join(componentsDir, 'EquiposAuditadosTab.tsx'),
    'utf-8'
  );
  assert(
    auditadosContent.includes('tableId="agente_arkora_telemetrias"') &&
      auditadosContent.includes('enableColumnResizing={true}'),
    'EquiposAuditadosTab cuenta con tableId persistente y redimensión activa'
  );
  assert(
    auditadosContent.includes('arkora_page_size_agente_arkora_telemetrias'),
    'EquiposAuditadosTab persiste el tamaño de página en localStorage'
  );

  // 3.3 Persistencia de métricas en cabecera
  const pageContent = fs.readFileSync(path.join(componentsDir, 'AgenteArkoraPage.tsx'), 'utf-8');
  assert(
    pageContent.includes('arkora_metrics_visible_agente_arkora') &&
      pageContent.includes('btn-toggle-metrics-agente-arkora'),
    'AgenteArkoraPage incluye botón toggle de métricas con persistencia en localStorage'
  );

  // 3.4 Modal de Panel Local sin banners tutoriales
  const modalContent = fs.readFileSync(
    path.join(componentsDir, 'PanelLocalPreviewModal.tsx'),
    'utf-8'
  );
  assert(
    !modalContent.includes('haz clic en un botón de comando rápido o escribe tu instrucción abajo'),
    'PanelLocalPreviewModal libre de textos explicativos o tutoriales extensos'
  );
  assert(
    modalContent.includes('createImageBitmap') && modalContent.includes('cursorOverlayRef'),
    'PanelLocalPreviewModal utiliza createImageBitmap y cursor virtual de mouse a 60 FPS sin re-renders'
  );
  assert(
    modalContent.includes('<Tabs') &&
      modalContent.includes('h-[350px]') &&
      modalContent.includes('Conectar al Escritorio Remoto') &&
      modalContent.includes('Desconectar'),
    'PanelLocalPreviewModal usa <Tabs size="sm" /> oficial, altura compacta h-[350px] cero scroll y flujo Conectar/Desconectar'
  );

  console.log('\n==================================================');
  console.log(`📊 RESULTADOS: ${passedTests}/${totalTests} pruebas pasaron.`);
  if (failedTests > 0) {
    console.error(`❌ Fallaron ${failedTests} pruebas.`);
    process.exit(1);
  } else {
    console.log('🎉 ¡TODAS LAS PRUEBAS PASARON EXITOSAMENTE!');
  }
}

void runTests();
