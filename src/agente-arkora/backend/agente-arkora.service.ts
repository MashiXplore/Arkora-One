// src/agente-arkora/backend/agente-arkora.service.ts
// Servicio de lógica de negocio para el ecosistema Agente Arkora.
// Todas las métricas se calculan a partir de datos reales de la base de datos y del escaneo real del agente en Go.

import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { agenteArkoraRepository } from './agente-arkora.repository';
import { buildAgentConfigJson, getCompiledGoBinaryPath } from './installer-builder';
import type {
  AgenteArkoraMetricsData,
  AgentePerfilEntity,
  DiscoDetectado,
} from '../types/agente-arkora.types';
import type {
  CreateAgentePerfilInput,
  UpdateAgentePerfilInput,
  CreatePuntoDistribucionInput,
  UpdatePuntoDistribucionInput,
  CreatePaqueteDistribucionInput,
  TelemetriaSyncInput,
} from '../validators/agente-arkora.validator';

const execFileAsync = promisify(execFile);

type PerfilesList = Awaited<ReturnType<typeof agenteArkoraRepository.findAllPerfiles>>;
type NodosList = Awaited<ReturnType<typeof agenteArkoraRepository.findAllNodos>>;
type PaquetesList = Awaited<ReturnType<typeof agenteArkoraRepository.findAllPaquetes>>;
type TelemetriasList = Awaited<ReturnType<typeof agenteArkoraRepository.findAllTelemetria>>;

/** Reporte JSON que emite `arkora-agent.exe -dry -json` (escaneo real del equipo). */
interface GoAgentReport {
  numero_serie_detectado: string;
  asset_tag_detectado: string;
  hostname: string;
  usuario_actual?: string;
  fabricante?: string;
  modelo_equipo?: string;
  sistema_operativo: string;
  ip_local: string;
  mac_address: string;
  cpu_modelo: string;
  ram_total_gb: number;
  ram_agente_mb: number;
  discos: Array<Record<string, unknown>>;
  software: Array<Record<string, unknown>>;
  cumplimiento_ok: boolean;
  alertas: Array<Record<string, unknown>>;
}

export class AgenteArkoraService {
  async getAllState(search?: string) {
    // Los 4 listados se piden una sola vez; las métricas se derivan de esos mismos datos
    const [perfiles, nodos, paquetes, telemetrias] = await Promise.all([
      agenteArkoraRepository.findAllPerfiles(search),
      agenteArkoraRepository.findAllNodos(),
      agenteArkoraRepository.findAllPaquetes(),
      agenteArkoraRepository.findAllTelemetria(),
    ]);

    return {
      perfiles,
      nodos,
      paquetes,
      telemetrias,
      metrics: this.computeMetrics(perfiles, nodos, paquetes, telemetrias),
    };
  }

  async getMetrics(): Promise<AgenteArkoraMetricsData> {
    const [perfiles, nodos, paquetes, telemetrias] = await Promise.all([
      agenteArkoraRepository.findAllPerfiles(),
      agenteArkoraRepository.findAllNodos(),
      agenteArkoraRepository.findAllPaquetes(),
      agenteArkoraRepository.findAllTelemetria(),
    ]);
    return this.computeMetrics(perfiles, nodos, paquetes, telemetrias);
  }

  private computeMetrics(
    perfiles: PerfilesList,
    nodos: NodosList,
    paquetes: PaquetesList,
    telemetrias: TelemetriasList
  ): AgenteArkoraMetricsData {
    const totalEquiposAuditados = telemetrias.length;
    const cumplimientoOptimo = telemetrias.filter((t) => t.cumplimiento_ok).length;

    const round2 = (v: number) => Math.round(v * 100) / 100;

    // Promedio real de consumo de memoria (heap) reportado por los agentes
    const ramPromedioAgenteMB =
      totalEquiposAuditados > 0
        ? round2(telemetrias.reduce((acc, t) => acc + (t.ram_agente_mb || 0), 0) / totalEquiposAuditados)
        : 0;

    // Promedio real de consumo de memoria reportado por los Puntos de Distribución con latido
    const nodosConRam = nodos.filter(
      (n) => ((n as unknown as { ram_nodo_mb?: number }).ram_nodo_mb ?? 0) > 0
    );
    const ramPromedioNodoMB =
      nodosConRam.length > 0
        ? round2(
            nodosConRam.reduce(
              (acc, n) =>
                acc + ((n as unknown as { ram_nodo_mb?: number }).ram_nodo_mb ?? 0),
              0
            ) / nodosConRam.length
          )
        : 0;

    const estadoDiscos = { optimo: 0, advertencia: 0, critico: 0 };
    for (const tel of telemetrias) {
      if (!tel.discos_json) continue;
      try {
        const discos = JSON.parse(tel.discos_json) as DiscoDetectado[];
        for (const d of discos) {
          if (d.estado_salud === 'Crítico' || d.porcentaje_uso >= 90) estadoDiscos.critico++;
          else if (d.estado_salud === 'Advertencia' || d.porcentaje_uso >= 80) estadoDiscos.advertencia++;
          else estadoDiscos.optimo++;
        }
      } catch {
        // JSON de discos corrupto: se ignora ese registro
      }
    }

    const equiposViaNodos = telemetrias.filter(
      (t) => t.punto_distribucion && t.punto_distribucion.tipo !== 'principal'
    ).length;
    const ahorroCargaServidorPct =
      totalEquiposAuditados > 0
        ? round2((equiposViaNodos / totalEquiposAuditados) * 100)
        : 0;

    return {
      totalPerfiles: perfiles.length,
      perfilesActivos: perfiles.filter((p) => p.estado).length,
      totalNodos: nodos.length,
      nodosOnline: nodos.filter((n) => n.estado_online && n.estado).length,
      totalPaquetes: paquetes.length,
      totalEquiposAuditados,
      cumplimientoOptimo,
      conAlertas: totalEquiposAuditados - cumplimientoOptimo,
      ramPromedioAgenteMB,
      ramPromedioNodoMB,
      ahorroCargaServidorPct,
      porNodo: nodos.map((n) => ({
        id: n.id,
        nombre: n.nombre,
        codigo: n.codigo,
        tipo: n.tipo as 'principal' | 'pruebas' | 'agencia',
        equipos: n._count?.telemetrias ?? 0,
        online: n.estado_online && n.estado,
      })),
      estadoDiscos,
    };
  }

  // Perfiles de Agente
  async createPerfil(input: CreateAgentePerfilInput) {
    return agenteArkoraRepository.createPerfil(input);
  }

  async updatePerfil(id: number, input: UpdateAgentePerfilInput) {
    return agenteArkoraRepository.updatePerfil(id, input);
  }

  async deletePerfil(id: number) {
    return agenteArkoraRepository.deletePerfil(id);
  }

  async findPerfilById(id: number) {
    return agenteArkoraRepository.findPerfilById(id);
  }

  async findPerfilByToken(token: string, fallbackId?: number | null) {
    return agenteArkoraRepository.findPerfilByToken(token, fallbackId);
  }

  async incrementPerfilDownload(id: number) {
    return agenteArkoraRepository.incrementPerfilDownload(id);
  }

  // Puntos de Distribución (Nodos)
  async createNodo(input: CreatePuntoDistribucionInput) {
    return agenteArkoraRepository.createNodo(input);
  }

  async updateNodo(id: number, input: UpdatePuntoDistribucionInput) {
    return agenteArkoraRepository.updateNodo(id, input);
  }

  async deleteNodo(id: number) {
    return agenteArkoraRepository.deleteNodo(id);
  }

  async findNodoById(id: number) {
    return agenteArkoraRepository.findNodoById(id);
  }

  async findNodoByToken(token: string, fallbackCodigo?: string | null) {
    return agenteArkoraRepository.findNodoByToken(token, fallbackCodigo);
  }

  async incrementNodoDownload(id: number) {
    return agenteArkoraRepository.incrementNodoDownload(id);
  }

  async registerNodeHeartbeat(nodoId: number, ramMb?: number | null) {
    return agenteArkoraRepository.registerNodeHeartbeat(nodoId, ramMb);
  }

  // Paquetes e Instaladores
  async createPaquete(input: CreatePaqueteDistribucionInput) {
    return agenteArkoraRepository.createPaquete(input);
  }

  async deletePaquete(id: number) {
    return agenteArkoraRepository.deletePaquete(id);
  }

  async installPaqueteOnEndpoint(paqueteId: number) {
    return agenteArkoraRepository.incrementPaqueteInstall(paqueteId);
  }

  // Sincronización y Desinstalación Remota de Telemetría
  async syncTelemetria(input: TelemetriaSyncInput) {
    return agenteArkoraRepository.upsertTelemetria(input);
  }

  async deleteAndUninstallTelemetria(id: number) {
    const tel = await agenteArkoraRepository.findTelemetriaById(id);
    if (tel) {
      const targets = new Set<string>();
      if (tel.ip_local && tel.ip_local.trim() !== '') {
        targets.add(`http://${tel.ip_local.trim()}:17481/api/uninstall`);
      }
      if (tel.hostname.toUpperCase() === os.hostname().toUpperCase()) {
        targets.add('http://127.0.0.1:17481/api/uninstall');
      }
      await Promise.allSettled(
        Array.from(targets).map((url) =>
          fetch(url, {
            method: 'POST',
            signal: AbortSignal.timeout(1500),
          })
        )
      );
    }
    return agenteArkoraRepository.deleteTelemetria(id);
  }

  /**
   * Ejecuta el binario real `arkora-agent.exe -dry -json` con la configuración del perfil
   * sobre este servidor, y registra en Arkora el reporte REAL (serial, asset tag, discos, software, RAM).
   * No usa valores simulados: si el binario no existe o falla, devuelve un error descriptivo.
   */
  async runLiveGoAgentTest(perfilId?: number) {
    const binaryPath = getCompiledGoBinaryPath('agent');
    if (!binaryPath) {
      throw new Error(
        'No se encontró arkora-agent.exe. Compílalo en src/agente-arkora/go-engine (go build ./cmd/arkora-agent).'
      );
    }

    const perfiles = await agenteArkoraRepository.findAllPerfiles();
    const targetPerfil = perfilId ? perfiles.find((p) => p.id === perfilId) : perfiles[0];
    if (!targetPerfil) {
      throw new Error('No hay un perfil de agente para ejecutar la prueba.');
    }

    // Configuración temporal del perfil para que el escaneo respete sus reglas de hardware/software
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const tmpConfig = path.join(os.tmpdir(), `arkora-agent-test-${targetPerfil.id}-${Date.now()}.json`);
    fs.writeFileSync(
      tmpConfig,
      buildAgentConfigJson(targetPerfil as unknown as AgentePerfilEntity, baseUrl),
      'utf8'
    );

    let stdout: string;
    try {
      const res = await execFileAsync(binaryPath, ['-dry', '-json', '-config', tmpConfig], {
        timeout: 60000,
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
      });
      stdout = res.stdout;
    } catch (err) {
      throw new Error(
        `El agente Go no pudo completar el escaneo: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      fs.rm(tmpConfig, { force: true }, () => undefined);
    }

    let report: GoAgentReport;
    try {
      report = JSON.parse(stdout.trim()) as GoAgentReport;
    } catch {
      throw new Error('El agente Go devolvió una salida que no es JSON válido.');
    }

    const synced = await agenteArkoraRepository.upsertTelemetria({
      perfil_id: targetPerfil.id,
      punto_distribucion_id: targetPerfil.punto_distribucion_id,
      numero_serie_detectado: report.numero_serie_detectado,
      asset_tag_detectado: report.asset_tag_detectado,
      hostname: report.hostname,
      usuario_actual: report.usuario_actual || null,
      fabricante: report.fabricante || null,
      modelo_equipo: report.modelo_equipo || null,
      sistema_operativo: report.sistema_operativo,
      ip_local: report.ip_local || null,
      mac_address: report.mac_address || null,
      cpu_modelo: report.cpu_modelo,
      ram_total_gb: report.ram_total_gb,
      ram_agente_mb: report.ram_agente_mb,
      discos: report.discos ?? [],
      software: report.software ?? [],
      cumplimiento_ok: report.cumplimiento_ok,
      alertas: report.alertas ?? [],
    });
    await agenteArkoraRepository.registerNodeHeartbeat(targetPerfil.punto_distribucion_id, null);

    return {
      synced,
      ramMB: report.ram_agente_mb,
      detectedSerial: report.numero_serie_detectado,
      detectedTag: report.asset_tag_detectado,
      detectedHost: report.hostname,
      totalSoftware: report.software?.length ?? 0,
      totalDiscos: report.discos?.length ?? 0,
    };
  }
}

export const agenteArkoraService = new AgenteArkoraService();
