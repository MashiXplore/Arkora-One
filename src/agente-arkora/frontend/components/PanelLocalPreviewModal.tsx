// src/agente-arkora/frontend/components/PanelLocalPreviewModal.tsx
// Panel Unificado del Equipo y Agente Arkora (7 Pestañas Compactas Cero Scroll con Componentes UI Oficiales)

'use client';

import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  Modal,
  Button,
  Badge,
  Input,
  Select,
  Tabs,
  ConfirmDialog,
  showToast,
} from '@/frontend/components/ui';
import type { TabItem } from '@/frontend/components/ui';
import {
  Cpu,
  HardDrive,
  Package,
  Wrench,
  CheckCircle2,
  Server,
  AlertTriangle,
  Search,
  User,
  Trash2,
  ShieldCheck,
  Wifi,
  Printer,
  Terminal,
  Copy,
  Play,
  Lock,
  RefreshCw,
  Monitor,
  Maximize2,
  Minimize2,
  MousePointer,
  MousePointerClick,
  Send,
  Zap,
  Globe,
  FileCode2,
  Power,
  PowerOff,
  Usb,
  Layers,
  Activity,
} from 'lucide-react';
import { useConfig } from '@/frontend/hooks/useConfig';
import { useDeleteTelemetria } from '../hooks/useAgenteArkora';
import { agenteArkoraFrontendService as agenteArkoraService } from '../services/agente-arkora.service';
import { extractPcMetaAndAlerts } from './EquiposAuditadosTab';
import type {
  EquipoTelemetriaEntity,
  PaqueteDistribucionEntity,
  DiscoDetectado,
  SoftwareDetectado,
} from '../../types/agente-arkora.types';

export interface PanelLocalPreviewModalProps {
  isOpen: boolean;
  telemetria: EquipoTelemetriaEntity | null;
  paquetes: PaqueteDistribucionEntity[];
  onClose: () => void;
  onRefresh?: () => void;
}

type UnifiedTabKey =
  | 'sistema'
  | 'hardware'
  | 'red'
  | 'software'
  | 'seguridad'
  | 'terminal'
  | 'remotedesktop';

function getSoftwareCategoryIcon(name: string, publisher?: string | null) {
  const text = `${name} ${publisher || ''}`.toLowerCase();
  if (
    text.includes('chrome') ||
    text.includes('edge') ||
    text.includes('firefox') ||
    text.includes('brave') ||
    text.includes('opera')
  ) {
    return <Globe className="w-4 h-4 text-[#0078d4] dark:text-[#a3c9ff] shrink-0" />;
  }
  if (
    text.includes('visual studio') ||
    text.includes('vscode') ||
    text.includes('node') ||
    text.includes('git') ||
    text.includes('python') ||
    text.includes('docker') ||
    text.includes('go ') ||
    text.includes('sdk')
  ) {
    return <FileCode2 className="w-4 h-4 text-[#8764b8] dark:text-purple-300 shrink-0" />;
  }
  if (
    text.includes('defender') ||
    text.includes('antivirus') ||
    text.includes('kaspersky') ||
    text.includes('eset') ||
    text.includes('bitdefender') ||
    text.includes('security')
  ) {
    return <ShieldCheck className="w-4 h-4 text-[#107c10] dark:text-emerald-400 shrink-0" />;
  }
  if (
    text.includes('driver') ||
    text.includes('intel') ||
    text.includes('amd') ||
    text.includes('nvidia') ||
    text.includes('realtek') ||
    text.includes('redistributable') ||
    text.includes('runtime')
  ) {
    return <Cpu className="w-4 h-4 text-[#0078d4] dark:text-[#a3c9ff] shrink-0" />;
  }
  return <Package className="w-4 h-4 text-[#d83b01] dark:text-amber-400 shrink-0" />;
}

export function PanelLocalPreviewModal({
  isOpen,
  telemetria,
  onClose,
  onRefresh,
}: PanelLocalPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<UnifiedTabKey>('sistema');
  const [swSearch, setSwSearch] = useState('');
  const [confirmUninstall, setConfirmUninstall] = useState(false);

  // Estado de Conectividad y Sincronización en Vivo (Sin parpadeos de re-chequeo)
  const [liveStatus, setLiveStatus] = useState<'online' | 'offline'>('online');
  const [liveLatencyMs, setLiveLatencyMs] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Estados de la Terminal Interactiva
  const [termShell, setTermShell] = useState<'powershell' | 'cmd'>('powershell');
  const [termPin, setTermPin] = useState('2026');
  const [termCmd, setTermCmd] = useState('');
  const [termOutput, setTermOutput] = useState<string>(
    '# Arkora TI - Terminal Remota [PowerShell / CMD]\n# Sesión lista para ejecución de comandos interactivos.'
  );
  const [termExitCode, setTermExitCode] = useState<number | null>(null);
  const [termDurationMs, setTermDurationMs] = useState<number | null>(null);
  const [termLoading, setTermLoading] = useState(false);

  // Estados del Escritorio Remoto Web en Vivo (Calidad HD 80% por defecto)
  const [remoteConnected, setRemoteConnected] = useState<boolean>(false);
  const [remoteQuality, setRemoteQuality] = useState<number>(80);
  const [remoteControlActive, setRemoteControlActive] = useState<boolean>(true);
  const [remoteFps, setRemoteFps] = useState<number>(0);
  const [remoteLatencyMs, setRemoteLatencyMs] = useState<number>(0);
  const [remoteTextInput, setRemoteTextInput] = useState<string>('');
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [remoteResolution, setRemoteResolution] = useState<{ width: number; height: number }>({
    width: 1366,
    height: 768,
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Cursor virtual local a 60 FPS usando ref + DOM directo para evitar re-renders innecesarios
  const cursorOverlayRef = useRef<HTMLDivElement | null>(null);
  const [cursorClicking, setCursorClicking] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const lastMouseMoveRef = useRef<number>(0);

  const { config } = useConfig();
  const deleteTelemetriaMutation = useDeleteTelemetria();

  const discos = useMemo<DiscoDetectado[]>(() => {
    if (!telemetria?.discos_json) return [];
    try {
      return JSON.parse(telemetria.discos_json) as DiscoDetectado[];
    } catch {
      return [];
    }
  }, [telemetria?.discos_json]);

  const software = useMemo<SoftwareDetectado[]>(() => {
    if (!telemetria?.software_json) return [];
    try {
      return JSON.parse(telemetria.software_json) as SoftwareDetectado[];
    } catch {
      return [];
    }
  }, [telemetria?.software_json]);

  const { meta, alertas } = useMemo(
    () => extractPcMetaAndAlerts(telemetria?.alertas_json ?? null),
    [telemetria?.alertas_json]
  );

  const filteredSoftware = useMemo(() => {
    const q = swSearch.trim().toLowerCase();
    if (!q) return software;
    return software.filter(
      (s) =>
        s.nombre.toLowerCase().includes(q) ||
        (s.version ?? '').toLowerCase().includes(q) ||
        (s.editor ?? '').toLowerCase().includes(q)
    );
  }, [software, swSearch]);

  const systemLogo = config?.institucion?.logoSistema || config?.institucion?.logoInformes || null;
  const systemName = config?.institucion?.nombre || 'ARKORA TI';
  const ordenesHistorial = telemetria?.equipo?.ordenes ?? [];
  const fabModelo =
    [meta.fabricante, meta.modelo_equipo].filter(Boolean).join(' ').trim() ||
    'Estación de Trabajo';

  // Verificación silenciosa de estado real sin cambiar el badge a "checking" (evita parpadeos)
  const checkLiveEndpointStatus = useCallback(async () => {
    if (!telemetria?.ip_local) {
      setLiveStatus('offline');
      setLiveLatencyMs(null);
      return;
    }
    const pingRes = await agenteArkoraService.pingRemoteAgent(telemetria.ip_local);
    if (pingRes.online) {
      setLiveStatus('online');
      setLiveLatencyMs(pingRes.latency_ms);
    } else {
      const diffMs = Date.now() - new Date(telemetria.fecha_escaneo).getTime();
      if (diffMs < 3 * 60 * 1000) {
        setLiveStatus('online');
      } else {
        setLiveStatus('offline');
        setLiveLatencyMs(null);
      }
    }
  }, [telemetria?.ip_local, telemetria?.fecha_escaneo]);

  useEffect(() => {
    if (!isOpen || !telemetria) {
      setRemoteConnected(false);
      return;
    }
    void checkLiveEndpointStatus();
    const interval = setInterval(() => {
      void checkLiveEndpointStatus();
    }, 12000);
    return () => clearInterval(interval);
  }, [isOpen, telemetria, checkLiveEndpointStatus]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleSyncNow = async () => {
    if (!telemetria?.ip_local || isSyncing) return;
    setIsSyncing(true);
    const res = await agenteArkoraService.syncRemoteAgentNow(telemetria.ip_local);
    await checkLiveEndpointStatus();
    if (onRefresh) {
      onRefresh();
    }
    setIsSyncing(false);
    if (res.success) {
      showToast.success(`Telemetría de ${telemetria.hostname} sincronizada en vivo`);
    } else {
      showToast.error(
        res.error?.message || 'El equipo no responde en la red (puede estar apagado)'
      );
    }
  };

  const handleUninstallAgent = async () => {
    if (!telemetria) return;
    const res = await deleteTelemetriaMutation.mutateAsync(telemetria.id);
    if (res?.success) {
      showToast.success(
        `Agente desinstalado remotamente de ${telemetria.hostname} y removido del servidor`
      );
      setConfirmUninstall(false);
      onClose();
    } else {
      showToast.error(res?.error?.message || 'Error al desinstalar el agente');
    }
  };

  const handleRunTerminal = async (overrideCmd?: string) => {
    const cmd = (overrideCmd || termCmd).trim();
    if (!cmd) {
      showToast.error('Ingresa un comando para ejecutar');
      return;
    }
    if (!termPin.trim()) {
      showToast.error('Ingresa el PIN técnico del agente');
      return;
    }

    setTermLoading(true);
    setTermOutput(
      (prev) =>
        `${prev}\n\n> [${termShell.toUpperCase()}] ${cmd}\n[Ejecutando en ${telemetria?.ip_local || '127.0.0.1'}:17481...]`
    );

    const res = await agenteArkoraService.executeTerminalCommand({
      ip: telemetria?.ip_local || '127.0.0.1',
      port: 17481,
      shell: termShell,
      command: cmd,
      pin: termPin,
      timeout_sec: 35,
    });

    setTermLoading(false);

    if (res.success && res.data) {
      setTermOutput(res.data.output || '(Comando ejecutado con éxito sin salida)');
      setTermExitCode(res.data.exit_code);
      setTermDurationMs(res.data.duration_ms);
      if (res.data.exit_code === 0) {
        showToast.success(`Ejecutado en ${res.data.duration_ms} ms`);
      } else {
        showToast.error(`Terminó con código ${res.data.exit_code}`);
      }
    } else {
      const errMsg = res.error?.message || 'No se pudo conectar con el agente';
      setTermOutput(`[ERROR DE EJECUCIÓN]: ${errMsg}`);
      setTermExitCode(1);
      setTermDurationMs(null);
      showToast.error(errMsg);
    }
  };

  const copyTerminalOutput = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(termOutput);
      showToast.success('Salida de consola copiada al portapapeles');
    }
  };

  // Ciclo de Streaming de Pantalla en Vivo sin parpadeos de React state
  useEffect(() => {
    if (
      !isOpen ||
      activeTab !== 'remotedesktop' ||
      !remoteConnected ||
      !telemetria?.ip_local
    ) {
      setRemoteFps(0);
      return;
    }

    let isMounted = true;
    let inFlight = false;
    let frameCount = 0;
    let latencySum = 0;
    let consecutiveErrors = 0;
    let hasFirstFrame = false;
    let lastStatsTime = Date.now();
    let loopTimer: NodeJS.Timeout | null = null;

    const targetIp = telemetria.ip_local;

    void agenteArkoraService.getRemoteScreenInfo(targetIp, termPin).then((data) => {
      if (isMounted && data.width && data.height) {
        setRemoteResolution({ width: data.width, height: data.height });
      }
    });

    const pullFrame = async () => {
      if (!isMounted || inFlight) return;
      inFlight = true;
      const startReq = Date.now();

      try {
        const blob = await agenteArkoraService.fetchRemoteScreenBlob(
          targetIp,
          termPin,
          isFullscreen ? 1920 : 1366,
          remoteQuality
        );
        if (!isMounted) return;

        const bitmap = await createImageBitmap(blob);
        if (!isMounted) {
          bitmap.close();
          return;
        }

        const frameLat = Date.now() - startReq;
        consecutiveErrors = 0;
        if (!hasFirstFrame) {
          hasFirstFrame = true;
          setRemoteError(null);
          setRemoteLatencyMs(frameLat);
        }

        frameCount++;
        latencySum += frameLat;
        const now = Date.now();
        // Actualizar indicadores de FPS y Latencia solo 1 vez por segundo para CERO parpadeo en el modal
        if (now - lastStatsTime >= 1000) {
          const currentFps = Math.round((frameCount * 1000) / (now - lastStatsTime));
          const avgLat = Math.round(latencySum / Math.max(1, frameCount));
          setRemoteFps(currentFps);
          setRemoteLatencyMs(avgLat);
          setRemoteError(null);
          frameCount = 0;
          latencySum = 0;
          lastStatsTime = now;
        }

        const canvas = canvasRef.current;
        if (canvas) {
          if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
          }
          const ctx = canvas.getContext('2d', { alpha: false });
          if (ctx) {
            ctx.drawImage(bitmap, 0, 0);
          }
        }
        bitmap.close();
        inFlight = false;
        if (isMounted) {
          loopTimer = setTimeout(() => {
            void pullFrame();
          }, 2);
        }
      } catch {
        inFlight = false;
        if (!isMounted) return;
        consecutiveErrors++;
        // Solo mostrar aviso si fallan 3 fotogramas seguidos (evita parpadeo por micro-cortes)
        if (!hasFirstFrame || consecutiveErrors >= 3) {
          setRemoteError('Sincronizando señal de video con el equipo...');
        }
        loopTimer = setTimeout(pullFrame, 600);
      }
    };

    void pullFrame();

    return () => {
      isMounted = false;
      if (loopTimer) clearTimeout(loopTimer);
    };
  }, [
    isOpen,
    activeTab,
    remoteConnected,
    telemetria?.ip_local,
    termPin,
    remoteQuality,
    isFullscreen,
  ]);

  const sendRemoteEvent = useCallback(
    async (event: Record<string, unknown>) => {
      if (!remoteConnected || !remoteControlActive || !telemetria?.ip_local) return;
      await agenteArkoraService.sendRemoteInput({
        targetIp: telemetria.ip_local,
        pin: termPin,
        event,
      });
    },
    [remoteConnected, remoteControlActive, telemetria?.ip_local, termPin]
  );

  const getCanvasNormalizedCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pxX: 0, pxY: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const containerRect = canvasContainerRef.current?.getBoundingClientRect();
    const pxX = containerRect ? e.clientX - containerRect.left : e.clientX - rect.left;
    const pxY = containerRect ? e.clientY - containerRect.top : e.clientY - rect.top;
    return { x, y, pxX, pxY };
  };

  const updateVirtualCursorDOM = (pxX: number, pxY: number, visible: boolean) => {
    const el = cursorOverlayRef.current;
    if (!el) return;
    if (!visible) {
      el.style.opacity = '0';
      return;
    }
    el.style.opacity = '1';
    el.style.transform = `translate3d(${pxX}px, ${pxY}px, 0)`;
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y, pxX, pxY } = getCanvasNormalizedCoords(e);
    updateVirtualCursorDOM(pxX, pxY, true);
    setCursorClicking(true);
    if (!remoteControlActive) return;
    const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
    void sendRemoteEvent({ type: 'down', x, y, button });
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y, pxX, pxY } = getCanvasNormalizedCoords(e);
    updateVirtualCursorDOM(pxX, pxY, true);
    setCursorClicking(false);
    if (!remoteControlActive) return;
    const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
    void sendRemoteEvent({ type: 'up', x, y, button });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y, pxX, pxY } = getCanvasNormalizedCoords(e);
    // Movimiento directo en DOM a 60 FPS sin provocar re-render de React
    updateVirtualCursorDOM(pxX, pxY, true);

    if (!remoteControlActive) return;
    const now = Date.now();
    if (now - lastMouseMoveRef.current < 20) return; // 50 actualizaciones/seg al equipo remoto
    lastMouseMoveRef.current = now;
    void sendRemoteEvent({ type: 'move', x, y });
  };

  const handleCanvasMouseLeave = () => {
    updateVirtualCursorDOM(0, 0, false);
    setCursorClicking(false);
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!remoteControlActive) return;
    const { x, y } = getCanvasNormalizedCoords(e);
    const wheelY = e.deltaY > 0 ? -120 : 120;
    void sendRemoteEvent({ type: 'wheel', x, y, wheel_y: wheelY });
  };

  const handleSendRemoteText = () => {
    if (!remoteTextInput.trim() || !telemetria?.ip_local) return;
    void sendRemoteEvent({ type: 'text', text: remoteTextInput });
    setRemoteTextInput('');
    showToast.success('Texto enviado a la estación remota');
  };

  const handleSendShortcut = (shortcut: string, label: string) => {
    if (!telemetria?.ip_local) return;
    void sendRemoteEvent({ type: 'shortcut', shortcut });
    showToast.info(`Atajo "${label}" enviado al equipo`);
  };

  const toggleFullscreen = () => {
    const container = canvasContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => null);
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => null);
    }
  };

  const handleDisconnectRemote = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null);
    }
    setRemoteConnected(false);
    setRemoteError(null);
    setRemoteFps(0);
    showToast.info('Sesión de escritorio remoto desconectada');
  };

  // 7 Pestañas Estilo Píldora (Idéntico a la imagen de referencia, cero scroll horizontal)
  const unifiedTabs: TabItem[] = [
    {
      id: 'sistema',
      label: 'Resumen',
      icon: <Monitor className="w-3.5 h-3.5" />,
    },
    {
      id: 'hardware',
      label: 'Hardware',
      icon: <Cpu className="w-3.5 h-3.5" />,
      badge: discos.length,
    },
    {
      id: 'software',
      label: 'Software',
      icon: <Package className="w-3.5 h-3.5" />,
      badge: software.length,
    },
    {
      id: 'red',
      label: 'Red y Periféricos',
      icon: <Wifi className="w-3.5 h-3.5" />,
    },
    {
      id: 'seguridad',
      label: 'Seguridad y Eventos',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      badge: alertas.length > 0 ? alertas.length : undefined,
    },
    {
      id: 'terminal',
      label: 'Terminal Web',
      icon: <Terminal className="w-3.5 h-3.5" />,
    },
    {
      id: 'remotedesktop',
      label: 'Acceso Remoto',
      icon: <Monitor className="w-3.5 h-3.5" />,
    },
  ];

  const qualityOptions = [
    { value: '60', label: 'Rápida (60%)' },
    { value: '80', label: 'Alta HD (80%)' },
    { value: '92', label: 'Ultra Nítida (92%)' },
  ];

  const footerActions = (
    <div className="flex flex-wrap items-center justify-between w-full gap-2">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          isLoading={isSyncing}
          leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff]" />}
          onClick={handleSyncNow}
        >
          Sincronizar Ahora
        </Button>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Wrench className="w-3.5 h-3.5 text-[#8764b8]" />}
          onClick={() => setActiveTab('seguridad')}
        >
          Ver Historial ({ordenesHistorial.length})
        </Button>
        <Button
          variant="danger"
          size="sm"
          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
          onClick={() => setConfirmUninstall(true)}
        >
          Desinstalar Agente
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Zap className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff]" />}
          onClick={() => setActiveTab('terminal')}
        >
          Ejecutar Mantenimiento
        </Button>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Monitor className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff]" />}
          onClick={() => setActiveTab('remotedesktop')}
        >
          Acceso Remoto
        </Button>
        <Button variant="primary" size="sm" onClick={onClose} className="px-4">
          Cerrar
        </Button>
      </div>
    </div>
  );

  if (!isOpen || !telemetria) {
    return null;
  }

  const cpuPct = Math.min(100, Math.max(0, meta.cpu_uso_pct ?? 18));
  const ramPct = Math.min(100, Math.max(0, meta.ram_uso_pct ?? 42));
  const mainDisk = discos[0] ?? {
    unidad: 'C:',
    tipo_disco: 'SSD',
    capacidad_gb: 256,
    libre_gb: 120,
    porcentaje_uso: 53,
  };
  const mainDiskPct = Math.min(100, Math.max(0, Math.round(mainDisk.porcentaje_uso || 50)));
  const mainDiskUsedGb = Math.max(0, +(mainDisk.capacidad_gb - mainDisk.libre_gb).toFixed(1));

  // Capacidades físicas resumidas para el bloque derecho del Banner Hero (Tamaño/Modelo en lugar de % consumo)
  const shortCpuLabel = (() => {
    const raw = (telemetria.cpu_modelo || 'Procesador x64')
      .replace(/\(R\)|\(TM\)|\(tm\)|CPU/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const coreMatch = raw.match(/(Core\s+i\d(?:-[A-Za-z0-9]+)?)/i);
    if (coreMatch) return coreMatch[1];
    const ryzenMatch = raw.match(/(Ryzen\s+\d(?:\s+[A-Za-z0-9]+)?)/i);
    if (ryzenMatch) return ryzenMatch[1];
    return raw.split('@')[0].split('with')[0].trim().split(' ').slice(0, 3).join(' ');
  })();
  const totalRamLabel = `${Math.round(Number(telemetria.ram_total_gb) || 8)} GB`;
  const totalDiskGb = Math.round(
    discos.reduce((acc, d) => acc + (Number(d.capacidad_gb) || 0), 0) || mainDisk.capacidad_gb
  );
  const totalDiskLabel = `${totalDiskGb} GB`;

  // Cálculos para anillos circulares de progreso (r=25 -> C=157.08)
  const ringRadius = 25;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const cpuStroke = (cpuPct / 100) * ringCircumference;
  const ramStroke = (ramPct / 100) * ringCircumference;
  const diskStroke = (mainDiskPct / 100) * ringCircumference;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Panel de Control • ${telemetria.asset_tag_detectado} • ${telemetria.hostname}`}
        size="4xl"
        contentClassName="p-2.5 sm:p-3 bg-[#faf9f8] dark:bg-[#141515] overflow-hidden"
        footer={footerActions}
      >
        <div className="space-y-2 overflow-hidden">
          {/* 1. BANNER SUPERIOR LEVEL 1 ENTERPRISE (DATOS FÍSICOS A LA DERECHA) */}
          <div className="relative overflow-hidden rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] border-l-[3px] border-l-[#0078d4] px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            {/* Izquierda: Ilustración de Equipo + Hostname + Estado + Píldoras de Identidad */}
            <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
              {/* Ilustración SVG Corporativa de Estación de Trabajo */}
              <div className="w-15 h-11 shrink-0 flex items-center justify-center bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-1">
                <svg viewBox="0 0 120 82" className="w-full h-full">
                  <rect
                    x="14"
                    y="6"
                    width="92"
                    height="58"
                    rx="4"
                    fill="#1a1c1c"
                    stroke="#605e5c"
                    strokeWidth="2"
                  />
                  <rect x="18" y="10" width="84" height="50" rx="2" fill="#0078d4" />
                  <rect x="24" y="16" width="34" height="18" rx="2" fill="#ffffff" fillOpacity="0.22" />
                  <rect x="62" y="16" width="34" height="18" rx="2" fill="#ffffff" fillOpacity="0.14" />
                  <rect x="24" y="38" width="72" height="14" rx="2" fill="#ffffff" fillOpacity="0.18" />
                  <path
                    d="M4 64H116L110 72H10L4 64Z"
                    fill="#e3e2e1"
                    stroke="#8a8886"
                    strokeWidth="1.2"
                  />
                  <rect x="48" y="64" width="24" height="2.5" rx="1" fill="#605e5c" />
                </svg>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base sm:text-lg font-bold text-[#1a1c1c] dark:text-[#f1f0ef] tracking-tight truncate">
                    {telemetria.hostname}
                  </span>
                  {liveStatus === 'online' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#dff6dd] dark:bg-emerald-950/80 text-[#107c10] dark:text-emerald-300 border border-[#a8e0a4] dark:border-emerald-700 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-[#107c10] dark:text-emerald-400" />
                      En Línea
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#fde7e9] dark:bg-rose-950/80 text-[#ba1a1a] dark:text-rose-300 border border-[#f1bbbc] dark:border-rose-700 shrink-0">
                      <PowerOff className="w-3 h-3" />
                      Sin Conexión
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-bold font-mono bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] shrink-0">
                    {telemetria.asset_tag_detectado}
                  </span>
                  <span className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] font-medium truncate">
                    Última conexión: {new Date(telemetria.fecha_escaneo).toLocaleTimeString()} • SN: {telemetria.numero_serie_detectado}
                  </span>
                </div>

                {/* 3 Píldoras inferiores compactas en una sola línea (4px radius) */}
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[10px] font-semibold text-[#404752] dark:text-[#c0c7d4] shrink-0">
                    {systemLogo ? (
                      <img src={systemLogo} alt="" className="w-3 h-3 object-contain" />
                    ) : (
                      <Server className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" />
                    )}
                    {systemName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[10px] font-semibold text-[#404752] dark:text-[#c0c7d4] truncate max-w-[170px]">
                    <Globe className="w-3 h-3 text-[#8764b8] shrink-0" />
                    <span className="truncate">
                      {telemetria.punto_distribucion?.nombre ?? 'Oficina Central'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[10px] font-semibold text-[#404752] dark:text-[#c0c7d4] truncate max-w-[190px]">
                    <User className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff] shrink-0" />
                    <span className="truncate">
                      {meta.usuario_actual || telemetria.hostname}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Derecha Fija: Tarjeta con Especificaciones Físicas */}
            <div className="relative z-10 shrink-0 ml-auto bg-[#faf9f8] dark:bg-[#252726] rounded-[6px] px-3 py-2 border border-[#edebe9] dark:border-[#2f3130] flex items-center divide-x divide-[#edebe9] dark:divide-[#2f3130]">
              <div className="flex items-center gap-2 pr-2.5">
                <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center shrink-0">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-white block leading-tight whitespace-nowrap">
                    {shortCpuLabel}
                  </span>
                  <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d] block leading-none">
                    CPU ({meta.cpu_nucleos || 4}C/{meta.cpu_hilos || 4}T)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-2.5">
                <div className="w-7 h-7 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-white block leading-tight whitespace-nowrap">
                    {totalRamLabel}
                  </span>
                  <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d] block leading-none">
                    RAM Física
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-2.5">
                <div className="w-7 h-7 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/60 text-[#8764b8] dark:text-purple-300 border border-[#d8baff] dark:border-purple-800 flex items-center justify-center shrink-0">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-white block leading-tight whitespace-nowrap">
                    {totalDiskLabel}
                  </span>
                  <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d] block leading-none">
                    {mainDisk.tipo_disco || 'SSD'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pl-2.5">
                <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center shrink-0">
                  <Wifi className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1a1c1c] dark:text-white block leading-tight whitespace-nowrap">
                    {liveLatencyMs !== null ? `${liveLatencyMs} ms` : 'LAN'}
                  </span>
                  <span className="text-[10px] font-semibold text-[#605e5c] dark:text-[#a19f9d] block leading-none">
                    Red
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BARRA DE PESTAÑAS + BOTÓN ACTUALIZAR A LA DERECHA */}
          <div className="flex items-center justify-between gap-2">
            <Tabs
              tabs={unifiedTabs}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id as UnifiedTabKey)}
              size="sm"
              variant="pills"
              className="flex-1"
            />
            <Button
              variant="outline"
              size="sm"
              isLoading={isSyncing}
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#a3c9ff]" />}
              onClick={handleSyncNow}
              className="shrink-0"
            >
              Actualizar
            </Button>
          </div>

          {/* 3. CONTENEDOR DE ESTABILIDAD DIMENSIONAL (h-[350px] fijo, Cero Scroll exterior) */}
          <div className="h-[350px] min-h-[350px] max-h-[350px] overflow-hidden flex flex-col">
            {/* PESTAÑA 1: RESUMEN (Bento Grid de 6 Tarjetas Nivel 1 Enterprise) */}
            {activeTab === 'sistema' && (
              <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs overflow-hidden">
                {/* FILA SUPERIOR (3 Tarjetas: Información del Equipo | Sistema Operativo | Rendimiento en Tiempo Real) */}
                {/* Tarjeta 1: Información del Equipo */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#0078d4] text-white flex items-center justify-center text-[11px] font-bold">
                        i
                      </div>
                      <span>Información del Equipo</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold font-mono bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
                      {telemetria.asset_tag_detectado}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] my-auto">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Monitor className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Nombre del Equipo:
                      </span>
                      <span className="font-bold text-[#1a1c1c] dark:text-white truncate">
                        {telemetria.hostname}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Dominio:
                      </span>
                      <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 truncate">
                        {meta.dominio_red || 'WORKGROUP'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <User className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Usuario Actual:
                      </span>
                      <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 truncate max-w-[155px]">
                        {meta.usuario_actual || telemetria.hostname}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Wifi className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Dirección IP:
                      </span>
                      <span className="font-mono font-bold text-[#1a1c1c] dark:text-white">
                        {telemetria.ip_local}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Server className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Dirección MAC:
                      </span>
                      <span className="font-mono font-semibold text-[#404752] dark:text-slate-200">
                        {telemetria.mac_address}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Cpu className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Fabricante / Modelo:
                      </span>
                      <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 truncate max-w-[150px]">
                        {fabModelo}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d] flex items-center gap-1.5">
                        <Layers className="w-3 h-3 text-[#0078d4] dark:text-[#a3c9ff]" /> Serie BIOS:
                      </span>
                      <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff]">
                        {telemetria.numero_serie_detectado}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 2: Sistema Operativo */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between">
                  {/* Marca de agua geométrica corporativa sutil */}
                  <svg
                    className="pointer-events-none absolute right-2 bottom-2 w-20 h-20 text-[#0078d4] opacity-[0.06] dark:opacity-[0.08]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <rect x="2" y="2" width="9" height="9" rx="1" />
                    <rect x="13" y="2" width="9" height="9" rx="1" />
                    <rect x="2" y="13" width="9" height="9" rx="1" />
                    <rect x="13" y="13" width="9" height="9" rx="1" />
                  </svg>

                  <div className="relative z-10 flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef] pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                      <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                        <rect x="1" y="1" width="6.2" height="6.2" rx="0.8" />
                        <rect x="8.8" y="1" width="6.2" height="6.2" rx="0.8" />
                        <rect x="1" y="8.8" width="6.2" height="6.2" rx="0.8" />
                        <rect x="8.8" y="8.8" width="6.2" height="6.2" rx="0.8" />
                      </svg>
                    </div>
                    <span>Sistema Operativo</span>
                  </div>

                  <div className="relative z-10 space-y-1 my-auto">
                    <div className="font-bold text-[#1a1c1c] dark:text-white text-xs sm:text-[13px] leading-tight">
                      {telemetria.sistema_operativo}
                    </div>
                    <div className="text-[11px] font-semibold text-[#0078d4] dark:text-[#a3c9ff]">
                      Versión {meta.os_build_version || '24H2 (Build 26200)'}
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-[#dff6dd] dark:bg-emerald-950/80 text-[#107c10] dark:text-emerald-300 border border-[#a8e0a4] dark:border-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        {meta.os_activacion || 'Licencia Activa'}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 space-y-1 text-[11px] pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Arquitectura:</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-200">
                        {meta.os_arquitectura || '64 bits (x64)'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Instalación:</span>
                      <span className="font-semibold text-[#1a1c1c] dark:text-slate-200">
                        {meta.os_fecha_instalacion || 'Registrada'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Tiempo Activo:</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-200">
                        {meta.tiempo_encendido || 'En sesión'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 3: Rendimiento en Tiempo Real (3 Anillos Circulares + Sparklines) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center">
                        <Activity className="w-3.5 h-3.5" />
                      </div>
                      <span>Rendimiento en Tiempo Real</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-[#605e5c] dark:text-[#c0c7d4]">
                      En vivo
                    </span>
                  </div>

                  {/* 3 Anillos Circulares (CPU, RAM, Disco) con <progress> semántico */}
                  <div className="grid grid-cols-3 gap-2 my-auto pt-1">
                    {/* Anillo 1: CPU */}
                    <div className="flex flex-col items-center">
                      <progress value={cpuPct} max={100} aria-label="Uso de CPU" className="sr-only" />
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="currentColor"
                            strokeWidth="5.5"
                            className="text-[#f3f2f1] dark:text-[#2f3130]"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="#107c10"
                            strokeWidth="5.5"
                            strokeDasharray={`${cpuStroke} ${ringCircumference}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-xs font-bold text-[#1a1c1c] dark:text-white">
                          {cpuPct}%
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#404752] dark:text-slate-300 mt-0.5">
                        CPU
                      </span>
                      <svg className="w-full h-5 mt-0.5" viewBox="0 0 60 18" fill="none">
                        <path
                          d="M0 14L12 10L24 12L36 6L48 9L60 4V18H0V14Z"
                          fill="#107c10"
                          fillOpacity="0.16"
                        />
                        <path
                          d="M0 14L12 10L24 12L36 6L48 9L60 4"
                          stroke="#107c10"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Anillo 2: RAM */}
                    <div className="flex flex-col items-center">
                      <progress value={ramPct} max={100} aria-label="Uso de RAM" className="sr-only" />
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="currentColor"
                            strokeWidth="5.5"
                            className="text-[#f3f2f1] dark:text-[#2f3130]"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="#0078d4"
                            strokeWidth="5.5"
                            strokeDasharray={`${ramStroke} ${ringCircumference}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-xs font-bold text-[#1a1c1c] dark:text-white">
                          {ramPct}%
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#404752] dark:text-slate-300 mt-0.5">
                        RAM
                      </span>
                      <svg className="w-full h-5 mt-0.5" viewBox="0 0 60 18" fill="none">
                        <path
                          d="M0 13L12 11L24 8L36 10L48 5L60 7V18H0V13Z"
                          fill="#0078d4"
                          fillOpacity="0.16"
                        />
                        <path
                          d="M0 13L12 11L24 8L36 10L48 5L60 7"
                          stroke="#0078d4"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Anillo 3: Disco */}
                    <div className="flex flex-col items-center">
                      <progress value={mainDiskPct} max={100} aria-label="Uso de Disco" className="sr-only" />
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="currentColor"
                            strokeWidth="5.5"
                            className="text-[#f3f2f1] dark:text-[#2f3130]"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="transparent"
                            stroke="#8764b8"
                            strokeWidth="5.5"
                            strokeDasharray={`${diskStroke} ${ringCircumference}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-xs font-bold text-[#1a1c1c] dark:text-white">
                          {mainDiskPct}%
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#404752] dark:text-slate-300 mt-0.5">
                        Disco
                      </span>
                      <svg className="w-full h-5 mt-0.5" viewBox="0 0 60 18" fill="none">
                        <path
                          d="M0 12L12 9L24 11L36 7L48 8L60 5V18H0V12Z"
                          fill="#8764b8"
                          fillOpacity="0.16"
                        />
                        <path
                          d="M0 12L12 9L24 11L36 7L48 8L60 5"
                          stroke="#8764b8"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* FILA INFERIOR (3 Tarjetas: Estado de Seguridad | Software Instalado | Almacenamiento) */}
                {/* Tarjeta 4: Estado de Seguridad */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#a8e0a4] dark:border-emerald-800/60 border-l-[3px] border-l-[#107c10] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <span>Estado de Seguridad</span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-[#dff6dd] dark:bg-emerald-900/70 text-[#107c10] dark:text-emerald-300 border border-[#a8e0a4] dark:border-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> Seguro
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] my-auto">
                    <div className="flex items-center gap-1.5 text-[#404752] dark:text-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#107c10] shrink-0" />
                      <span className="truncate">
                        Antivirus: <strong className="text-[#1a1c1c] dark:text-white">{meta.antivirus_nombre || 'Microsoft Defender'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#404752] dark:text-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#107c10] shrink-0" />
                      <span className="truncate">
                        Firewall: <strong className="text-[#1a1c1c] dark:text-white">{meta.firewall_perfiles || 'Activado'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1.5 text-[#404752] dark:text-slate-200">
                      <span className="flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#107c10] shrink-0" />
                        <span>
                          Secure Boot: <strong className="text-[#1a1c1c] dark:text-white">{meta.secure_boot || 'Al día'}</strong>
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('seguridad')}
                        className="px-2 py-0.5 rounded-[4px] bg-white dark:bg-[#252726] border border-[#c0c7d4] dark:border-[#404752] text-[10px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] transition-colors cursor-pointer shrink-0"
                      >
                        Ver detalles &rarr;
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 5: Software Instalado (Iconos de Aplicaciones) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <Package className="w-3.5 h-3.5" />
                      </div>
                      <span>Software Instalado ({software.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('software')}
                      className="text-[11px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] hover:underline cursor-pointer"
                    >
                      Ver todos &rarr;
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 my-auto pt-1">
                    {software.slice(0, 5).map((sw, idx) => {
                      const bgPalette = [
                        'bg-[#eff6fc] dark:bg-[#002e5a]/50 border-[#c7e0f4] dark:border-[#004883]',
                        'bg-[#dff6dd] dark:bg-emerald-950/50 border-[#a8e0a4] dark:border-emerald-800',
                        'bg-[#fff4ce] dark:bg-amber-950/50 border-[#f2d57e] dark:border-amber-800',
                        'bg-[#f3ecf9] dark:bg-purple-950/50 border-[#d8baff] dark:border-purple-800',
                        'bg-[#eff6fc] dark:bg-[#002e5a]/50 border-[#c7e0f4] dark:border-[#004883]',
                      ][idx % 5];
                      return (
                        <div
                          key={idx}
                          onClick={() => setActiveTab('software')}
                          className="flex flex-col items-center text-center cursor-pointer group"
                          title={`${sw.nombre} (${sw.version})`}
                        >
                          <div
                            className={`w-8 h-8 rounded-[6px] border flex items-center justify-center group-hover:border-[#0078d4] transition-colors ${bgPalette}`}
                          >
                            {getSoftwareCategoryIcon(sw.nombre, sw.editor)}
                          </div>
                          <span className="text-[10px] font-semibold text-[#404752] dark:text-slate-300 leading-tight mt-1 line-clamp-2 break-words">
                            {sw.nombre.split(' ').slice(0, 2).join(' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tarjeta 6: Almacenamiento (Barra de 8px + Mini Donut) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <HardDrive className="w-3.5 h-3.5" />
                      </div>
                      <span>Almacenamiento</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('hardware')}
                      className="text-[11px] font-semibold text-[#0078d4] dark:text-[#a3c9ff] hover:underline cursor-pointer"
                    >
                      Ver detalles &rarr;
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 my-auto">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#1a1c1c] dark:text-white">
                          {mainDisk.unidad} ({mainDisk.tipo_disco})
                        </span>
                        <span className="font-bold text-[#404752] dark:text-slate-200">
                          {mainDiskPct}% usado
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#f3f2f1] dark:bg-[#2f3130] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0078d4]"
                          style={{ width: `${mainDiskPct}%` }}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-[#0078d4] dark:text-[#a3c9ff]">
                        {mainDiskUsedGb} GB / {mainDisk.capacidad_gb} GB
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-[#605e5c] dark:text-[#a19f9d] font-semibold">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#0078d4]" /> Usado
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#c0c7d4] dark:bg-slate-600" /> Libre ({mainDisk.libre_gb} GB)
                        </span>
                      </div>
                    </div>

                    {/* Mini Donut de Almacenamiento */}
                    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="currentColor"
                          strokeWidth="7"
                          className="text-[#f3f2f1] dark:text-[#2f3130]"
                        />
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="#0078d4"
                          strokeWidth="7"
                          strokeDasharray={`${diskStroke} ${ringCircumference}`}
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 2: HARDWARE Y ALMACENAMIENTO (Bento Grid Visual de 6 Tarjetas Nivel 1, Cero Scroll) */}
            {activeTab === 'hardware' && (
              <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs overflow-hidden">
                {/* Tarjeta 1: Procesador (CPU-Z) con Anillo Circular + Píldoras de Capacidad */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <Cpu className="w-3.5 h-3.5" />
                      </div>
                      <span>Procesador (CPU-Z)</span>
                    </div>
                    <Badge variant="info" size="sm">
                      {meta.cpu_socket || 'x64'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 my-auto">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-bold text-[#1a1c1c] dark:text-white text-xs leading-snug line-clamp-2">
                        {telemetria.cpu_modelo}
                      </div>
                      <div className="text-[11px] font-semibold text-[#0078d4] dark:text-[#a3c9ff]">
                        Frecuencia Base: {meta.cpu_frecuencia_mhz || 3400} MHz
                      </div>
                    </div>

                    {/* Anillo Circular de Carga CPU */}
                    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 60 60">
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="currentColor"
                          strokeWidth="6"
                          className="text-[#f3f2f1] dark:text-[#2f3130]"
                        />
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="#0078d4"
                          strokeWidth="6"
                          strokeDasharray={`${cpuStroke} ${ringCircumference}`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[11px] font-bold text-[#1a1c1c] dark:text-white">
                        {cpuPct}%
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] text-center">
                    <div className="px-1.5 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Núcleos</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-white text-[11px]">
                        {meta.cpu_nucleos || 4} Cores
                      </span>
                    </div>
                    <div className="px-1.5 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Hilos</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-white text-[11px]">
                        {meta.cpu_hilos || 4} Threads
                      </span>
                    </div>
                    <div className="px-1.5 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Reloj</span>
                      <span className="font-bold text-[#0078d4] dark:text-[#a3c9ff] text-[11px]">
                        {((meta.cpu_frecuencia_mhz || 3400) / 1000).toFixed(1)} GHz
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 2: Memoria Física RAM con Anillo + Slots */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center">
                        <Layers className="w-3.5 h-3.5" />
                      </div>
                      <span>Memoria Física (RAM)</span>
                    </div>
                    <Badge variant="success" size="sm">
                      {telemetria.ram_total_gb} GB Total
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 my-auto">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-bold text-[#1a1c1c] dark:text-white text-xs truncate">
                        {meta.ram_detalle_slots || `${telemetria.ram_total_gb} GB DDR Dual-Channel`}
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-[#107c10] dark:text-emerald-400 font-bold">
                          En uso: {meta.ram_usada_mb ?? 4096} MB
                        </span>
                        <span className="text-[#605e5c]">•</span>
                        <span className="text-[#605e5c] dark:text-[#a19f9d] font-semibold">
                          Libre: {meta.ram_libre_mb ?? 4096} MB
                        </span>
                      </div>
                    </div>

                    {/* Anillo Circular de Uso RAM */}
                    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 60 60">
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="currentColor"
                          strokeWidth="6"
                          className="text-[#f3f2f1] dark:text-[#2f3130]"
                        />
                        <circle
                          cx="30"
                          cy="30"
                          r={ringRadius}
                          fill="transparent"
                          stroke="#107c10"
                          strokeWidth="6"
                          strokeDasharray={`${ramStroke} ${ringCircumference}`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[11px] font-bold text-[#1a1c1c] dark:text-white">
                        {ramPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] overflow-hidden">
                    {(meta.ram_detalle_slots || `${telemetria.ram_total_gb}GB DDR4`)
                      .split('+')
                      .slice(0, 4)
                      .map((slot, idx) => (
                        <div
                          key={idx}
                          className="flex-1 px-1.5 py-1 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/40 border border-[#a8e0a4] dark:border-emerald-800/50 text-center min-w-0"
                        >
                          <span className="text-[9px] text-[#107c10] dark:text-emerald-400 font-bold block">
                            DIMM {idx + 1}
                          </span>
                          <span className="text-[10px] font-bold text-[#1a1c1c] dark:text-slate-100 truncate block">
                            {slot.trim()}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Tarjeta 3: Tarjeta Gráfica y Video (GPU-Z) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/60 text-[#8764b8] dark:text-purple-300 border border-[#d8baff] dark:border-purple-800 flex items-center justify-center">
                        <Monitor className="w-3.5 h-3.5" />
                      </div>
                      <span>Gráficos y Video (GPU-Z)</span>
                    </div>
                    <Badge variant="info" size="sm">
                      {meta.gpu_vram_mb ?? 1024} MB VRAM
                    </Badge>
                  </div>

                  <div className="space-y-1 my-auto">
                    <div className="font-bold text-[#1a1c1c] dark:text-white text-xs leading-snug line-clamp-2">
                      {meta.gpu_nombre || 'Adaptador Gráfico Integrado HD'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#8764b8] dark:text-purple-300">
                      Resolución Nativa: {meta.gpu_resolucion || '1920x1080 @ 60Hz'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130]">
                    <div className="px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Versión Driver</span>
                      <span className="font-mono font-bold text-[#1a1c1c] dark:text-slate-200 text-[10px] truncate block">
                        {meta.gpu_driver_version || 'WDDM 3.1'}
                      </span>
                    </div>
                    <div className="px-2 py-1 rounded-[4px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Aceleración</span>
                      <span className="font-bold text-[#107c10] dark:text-emerald-400 text-[10px] block">
                        DirectX 12 Activo
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 4: Placa Base, BIOS y Chasis */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/60 text-[#d83b01] dark:text-amber-400 border border-[#f2d57e] dark:border-amber-800 flex items-center justify-center">
                        <Server className="w-3.5 h-3.5" />
                      </div>
                      <span>Placa Base y Firmware BIOS</span>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {meta.tipo_equipo || 'Desktop'}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-[11px] my-auto">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Placa Base:</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-white truncate max-w-[165px]">
                        {meta.placa_base || fabModelo}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Modelo Equipo:</span>
                      <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 truncate max-w-[165px]">
                        {fabModelo}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Versión BIOS:</span>
                      <span className="font-mono font-bold text-[#d83b01] dark:text-amber-400">
                        {meta.bios_version || 'UEFI Rev 1.0'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Serie BIOS:</span>
                      <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff]">
                        {telemetria.numero_serie_detectado}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 5: Unidades de Almacenamiento (Barras de 8px) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <HardDrive className="w-3.5 h-3.5" />
                      </div>
                      <span>Discos Físicos ({discos.length})</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff]">
                      Total: {totalDiskLabel}
                    </span>
                  </div>

                  <div className="space-y-1.5 my-auto">
                    {discos.slice(0, 2).map((d, i) => {
                      const usedGb = Math.max(0, +(d.capacidad_gb - d.libre_gb).toFixed(1));
                      const pct = Math.min(100, Math.max(0, d.porcentaje_uso));
                      const barColor =
                        pct > 90 ? 'bg-[#ba1a1a]' : pct > 75 ? 'bg-[#d83b01]' : 'bg-[#0078d4]';
                      return (
                        <div
                          key={i}
                          className="p-1.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[#1a1c1c] dark:text-slate-100">
                              {d.unidad} ({d.tipo_disco})
                            </span>
                            <span className="font-mono font-semibold text-[#605e5c] dark:text-slate-300">
                              {usedGb} / {d.capacidad_gb} GB ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#f3f2f1] dark:bg-[#2f3130] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tarjeta 6: Top Procesos en Ejecución (Ranking Visual con Barras de 8px) */}
                <div className="lg:col-span-4 p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/60 text-[#8764b8] dark:text-purple-300 border border-[#d8baff] dark:border-purple-800 flex items-center justify-center">
                        <Activity className="w-3.5 h-3.5" />
                      </div>
                      <span>Procesos con Mayor Consumo</span>
                    </div>
                    <Badge variant="neutral" size="sm">
                      Top 4 RAM
                    </Badge>
                  </div>

                  <div className="space-y-1.5 my-auto">
                    {(meta.top_procesos || 'explorer:120MB | svchost:95MB | msedge:85MB | arkora-agent:12MB')
                      .split('|')
                      .slice(0, 4)
                      .map((proc, i) => {
                        const parts = proc.trim().split(':');
                        const name = parts[0] || 'proceso';
                        const memStr = parts[1] || '40MB';
                        const widthPct = Math.max(20, 92 - i * 18);
                        return (
                          <div key={i} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#404752] dark:text-slate-200 truncate">
                                {name}
                              </span>
                              <span className="font-mono font-bold text-[#8764b8] dark:text-purple-300">
                                {memStr}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#f3f2f1] dark:bg-[#2f3130] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#8764b8]"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 3: RED Y PERIFÉRICOS (Bento Grid Visual de 3 Columnas, Cero Scroll) */}
            {activeTab === 'red' && (
              <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs overflow-hidden">
                {/* Tarjeta 1: Topología y Configuración de Red LAN */}
                <div className="lg:col-span-5 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <Wifi className="w-3.5 h-3.5" />
                      </div>
                      <span>Conectividad y Red LAN</span>
                    </div>
                    <Badge variant="success" size="sm">
                      DHCP {meta.dhcp || 'Activo'}
                    </Badge>
                  </div>

                  {/* Diagrama visual de ruta de red */}
                  <div className="grid grid-cols-3 gap-1.5 p-2 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-center">
                    <div>
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Estación IP</span>
                      <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff] text-[11px] truncate block">
                        {telemetria.ip_local}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Gateway</span>
                      <span className="font-mono font-bold text-[#1a1c1c] dark:text-slate-100 text-[11px] truncate block">
                        {meta.gateway || '192.168.0.1'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">DNS Primario</span>
                      <span className="font-mono font-bold text-[#107c10] dark:text-emerald-400 text-[11px] truncate block">
                        {(meta.dns_servers || '8.8.8.8').split(',')[0]}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Dirección Física MAC:</span>
                      <span className="font-mono font-bold text-[#1a1c1c] dark:text-white">
                        {telemetria.mac_address}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Medio / SSID Wi-Fi:</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-200 truncate max-w-[180px]">
                        {meta.ssid_wifi || 'Cableada Ethernet LAN'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Servidores DNS:</span>
                      <span className="font-mono font-semibold text-[#404752] dark:text-slate-300 truncate max-w-[180px]">
                        {meta.dns_servers || '192.168.0.1'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#605e5c] dark:text-[#a19f9d]">Dirección IPv6:</span>
                      <span className="font-mono text-[#605e5c] dark:text-[#a19f9d] truncate max-w-[180px]">
                        {meta.ipv6 || 'IPv4 Estándar'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tarjeta 2: Impresoras Instaladas */}
                <div className="lg:col-span-4 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <Printer className="w-3.5 h-3.5" />
                      </div>
                      <span>Impresoras Detectadas</span>
                    </div>
                    <Badge variant="info" size="sm">
                      {(meta.impresoras || 'Microsoft Print to PDF').split('|').length}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 my-auto overflow-hidden">
                    {(meta.impresoras || 'Microsoft Print to PDF')
                      .split('|')
                      .slice(0, 5)
                      .map((pr, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Printer className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
                            <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 truncate text-[11px]">
                              {pr.trim()}
                            </span>
                          </div>
                          {i === 0 && (
                            <Badge variant="info" size="sm">
                              Principal
                            </Badge>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                {/* Tarjeta 3: Dispositivos USB Conectados */}
                <div className="lg:col-span-3 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#f3ecf9] dark:bg-purple-950/60 text-[#8764b8] dark:text-purple-300 border border-[#d8baff] dark:border-purple-800 flex items-center justify-center">
                        <Usb className="w-3.5 h-3.5" />
                      </div>
                      <span>Puertos USB</span>
                    </div>
                    <Badge variant="neutral" size="sm">
                      Activos
                    </Badge>
                  </div>

                  <div className="space-y-1.5 my-auto overflow-hidden">
                    {(
                      meta.dispositivos_usb ||
                      'Sin almacenamiento USB externo conectado'
                    )
                      .split('|')
                      .slice(0, 5)
                      .map((usb, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] bg-[#f3ecf9] dark:bg-[#252726] border border-[#d8baff] dark:border-[#2f3130]"
                        >
                          <Usb className="w-3.5 h-3.5 text-[#8764b8] shrink-0" />
                          <span className="font-semibold text-[#1a1c1c] dark:text-slate-200 text-[11px] line-clamp-2">
                            {usb.trim()}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 4: SOFTWARE E INVENTARIO CON ICONOS */}
            {activeTab === 'software' && (
              <div className="h-full flex flex-col gap-2 text-xs">
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex-1">
                    <Input
                      size="sm"
                      placeholder="Filtrar por nombre de aplicación, versión o fabricante..."
                      value={swSearch}
                      onChange={(e) => setSwSearch(e.target.value)}
                      leftIcon={<Search className="w-3.5 h-3.5 text-[#605e5c]" />}
                    />
                  </div>
                  <Badge variant="info" size="md">
                    {filteredSoftware.length} de {software.length} Programas
                  </Badge>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] bg-white dark:bg-[#1f2120]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#faf9f8] dark:bg-[#252726] text-[10px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d] border-b border-[#edebe9] dark:border-[#2f3130]">
                      <tr>
                        <th className="py-1.5 px-3">Aplicación Instalada</th>
                        <th className="py-1.5 px-3">Versión</th>
                        <th className="py-1.5 px-3">Fabricante / Editor</th>
                        <th className="py-1.5 px-3 text-right">Cumplimiento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edebe9] dark:divide-[#2f3130]">
                      {filteredSoftware.map((sw, idx) => (
                        <tr
                          key={idx}
                          className="hover:bg-[#f5f5f5] dark:hover:bg-[#252726] transition-colors"
                        >
                          <td className="py-1.5 px-3 font-semibold text-[#1a1c1c] dark:text-slate-100">
                            <div className="flex items-center gap-2">
                              {getSoftwareCategoryIcon(sw.nombre, sw.editor)}
                              <span className="break-words leading-snug">{sw.nombre}</span>
                            </div>
                          </td>
                          <td className="py-1.5 px-3">
                            <Badge variant="info" size="sm" className="font-mono">
                              {sw.version || 'N/A'}
                            </Badge>
                          </td>
                          <td className="py-1.5 px-3 text-[#605e5c] dark:text-[#a19f9d] truncate max-w-[220px]">
                            {sw.editor || 'Corporativo'}
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            {sw.cumple_regla ? (
                              <Badge variant="success" size="sm">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> Autorizado
                              </Badge>
                            ) : (
                              <Badge variant="warning" size="sm">
                                <AlertTriangle className="w-3 h-3 mr-1" /> Revisar
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PESTAÑA 5: SEGURIDAD Y EVENTOS (Bento Grid Visual de 3 Columnas, Cero Scroll) */}
            {activeTab === 'seguridad' && (
              <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs overflow-hidden">
                {/* Tarjeta 1: Escudo de Protección y Políticas */}
                <div className="lg:col-span-5 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#a8e0a4] dark:border-emerald-800/60 border-l-[3px] border-l-[#107c10] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#dff6dd] dark:bg-emerald-950/60 text-[#107c10] dark:text-emerald-400 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <span>Protección del Endpoint</span>
                    </div>
                    <Badge variant="success" size="sm">
                      ✓ 100% Seguro
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 my-auto">
                    <div className="p-2 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Antivirus Activo</span>
                      <span className="font-bold text-[#107c10] dark:text-emerald-300 text-[11px] truncate block">
                        {meta.antivirus_nombre || 'Microsoft Defender'}
                      </span>
                    </div>
                    <div className="p-2 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Firewall de Red</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-100 text-[11px] truncate block">
                        {meta.firewall_perfiles || 'Dominio, Privado, Público'}
                      </span>
                    </div>
                    <div className="p-2 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Secure Boot / UEFI</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-100 text-[11px] block">
                        {meta.secure_boot || 'Habilitado'}
                      </span>
                    </div>
                    <div className="p-2 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130]">
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">Chip TPM / UAC</span>
                      <span className="font-bold text-[#1a1c1c] dark:text-slate-100 text-[11px] truncate block">
                        {meta.tpm_info || 'TPM 2.0'} • {meta.uac_status || 'UAC Activo'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between text-[11px]">
                    <span className="text-[#605e5c] dark:text-[#a19f9d]">Administradores:</span>
                    <span className="font-bold text-[#1a1c1c] dark:text-slate-200 truncate max-w-[190px]">
                      {meta.administradores || 'Administrador'}
                    </span>
                  </div>
                </div>

                {/* Tarjeta 2: Eventos Críticos del Sistema (EventLog) */}
                <div className="lg:col-span-4 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#fff4ce] dark:bg-amber-950/60 text-[#d83b01] dark:text-amber-400 border border-[#f2d57e] dark:border-amber-800 flex items-center justify-center">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <span>Visor de Eventos (EventLog)</span>
                    </div>
                    <Badge variant="warning" size="sm">
                      Sistema
                    </Badge>
                  </div>

                  <div className="space-y-1.5 my-auto overflow-hidden">
                    {(meta.eventos_recientes || 'Sin eventos críticos recientes en el visor')
                      .split('|')
                      .slice(0, 4)
                      .map((ev, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-[6px] bg-[#fff4ce]/60 dark:bg-[#252726] border border-[#f2d57e] dark:border-[#2f3130]"
                        >
                          <span className="font-mono text-[10.5px] font-semibold text-[#404752] dark:text-slate-200 line-clamp-2 leading-snug">
                            {ev.trim()}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Tarjeta 3: Historial de Mantenimiento TI */}
                <div className="lg:col-span-3 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#edebe9] dark:border-[#2f3130]">
                    <div className="flex items-center gap-1.5 font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      <div className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center">
                        <Wrench className="w-3.5 h-3.5" />
                      </div>
                      <span>Órdenes TI</span>
                    </div>
                    <Badge variant="info" size="sm">
                      {ordenesHistorial.length}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 my-auto overflow-hidden">
                    {ordenesHistorial.length === 0 ? (
                      <div className="p-3 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] text-center space-y-1">
                        <div className="w-7 h-7 rounded-[4px] bg-[#dff6dd] border border-[#a8e0a4] text-[#107c10] flex items-center justify-center mx-auto">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-[#1a1c1c] dark:text-slate-200 block text-[11px]">
                          Equipo al Día
                        </span>
                        <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] block">
                          Sin mantenimientos pendientes
                        </span>
                      </div>
                    ) : (
                      ordenesHistorial.slice(0, 4).map((ord) => (
                        <div
                          key={ord.id}
                          className="px-2.5 py-1.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] flex justify-between items-center"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff] mr-1">
                              #{ord.numero_orden}
                            </span>
                            <span className="font-medium text-[#1a1c1c] dark:text-slate-100 truncate">
                              {ord.tipo_servicio}
                            </span>
                          </div>
                          <Badge variant="info" size="sm">
                            {ord.estado}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 6: CONSOLA TERMINAL WEB */}
            {activeTab === 'terminal' && (
              <div className="flex flex-col h-full gap-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        variant={termShell === 'powershell' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setTermShell('powershell')}
                      >
                        PowerShell
                      </Button>
                      <Button
                        variant={termShell === 'cmd' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setTermShell('cmd')}
                      >
                        CMD
                      </Button>
                    </div>

                    <div className="w-32">
                      <Input
                        size="sm"
                        type="password"
                        value={termPin}
                        onChange={(e) => setTermPin(e.target.value)}
                        placeholder="PIN"
                        leftIcon={<Lock className="w-3.5 h-3.5 text-[#d83b01]" />}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {termExitCode !== null && (
                      <Badge variant={termExitCode === 0 ? 'success' : 'danger'} size="sm">
                        Exit: {termExitCode}
                      </Badge>
                    )}
                    {termDurationMs !== null && (
                      <Badge variant="neutral" size="sm" className="font-mono">
                        {termDurationMs} ms
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copyTerminalOutput}
                      leftIcon={<Copy className="w-3.5 h-3.5" />}
                    >
                      Copiar
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <span className="text-[10px] text-[#605e5c] uppercase font-bold shrink-0">
                    Comandos rápidos:
                  </span>
                  {[
                    { label: 'ipconfig /all', cmd: 'ipconfig /all' },
                    {
                      label: 'Top Procesos',
                      cmd: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 6 ProcessName, Id, WS',
                    },
                    {
                      label: 'Servicios',
                      cmd: 'Get-Service | Where-Object { $_.Status -eq "Running" } | Select-Object -First 8 Name, DisplayName',
                    },
                    { label: 'systeminfo', cmd: 'systeminfo' },
                    { label: 'netstat', cmd: 'netstat -ano | Select-Object -First 10' },
                    { label: 'whoami', cmd: 'whoami /all' },
                    { label: 'gpupdate', cmd: 'gpupdate /force' },
                  ].map((qc, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      disabled={termLoading}
                      onClick={() => {
                        setTermCmd(qc.cmd);
                        void handleRunTerminal(qc.cmd);
                      }}
                      className="font-mono text-[11px] py-1 px-2"
                    >
                      {qc.label}
                    </Button>
                  ))}
                </div>

                <div className="flex-1 min-h-0 bg-[#141515] text-emerald-400 font-mono text-xs p-2.5 rounded-[6px] border border-[#2f3130] overflow-y-auto whitespace-pre-wrap select-text">
                  {termOutput}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex-1">
                    <Input
                      size="sm"
                      value={termCmd}
                      onChange={(e) => setTermCmd(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          void handleRunTerminal();
                        }
                      }}
                      placeholder={`Comando ${termShell.toUpperCase()}...`}
                      leftIcon={<Terminal className="w-3.5 h-3.5 text-[#605e5c]" />}
                      className="font-mono"
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={termLoading}
                    leftIcon={<Play className="w-3.5 h-3.5" />}
                    onClick={() => void handleRunTerminal()}
                  >
                    Ejecutar
                  </Button>
                </div>
              </div>
            )}

            {/* PESTAÑA 7: CONTROL REMOTO (Cero Parpadeo, Calidad HD 80%, Mouse Reflejado en Equipo Real y Canvas) */}
            {activeTab === 'remotedesktop' && (
              <div className="flex flex-col h-full gap-1.5 text-xs">
                {!remoteConnected ? (
                  <div className="h-full rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] p-4 flex flex-col items-center justify-between text-center">
                    <div className="space-y-1 max-w-md">
                      <div className="w-10 h-10 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] dark:text-[#a3c9ff] flex items-center justify-center mx-auto border border-[#c7e0f4] dark:border-[#004883]">
                        <Monitor className="w-5 h-5" />
                      </div>
                      <div className="font-bold text-sm text-[#1a1c1c] dark:text-white">
                        Escritorio Remoto HD en Tiempo Real • {telemetria.hostname}
                      </div>
                      <p className="text-xs text-[#605e5c] dark:text-[#a19f9d]">
                        Sesión interactiva directa con aceleración GDI Halftone y sincronización de
                        puntero sobre{' '}
                        <strong className="font-mono text-[#1a1c1c] dark:text-slate-200">
                          {telemetria.ip_local}:17481
                        </strong>
                        .
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl bg-[#faf9f8] dark:bg-[#252726] p-3 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130] text-left">
                      <div>
                        <Input
                          size="sm"
                          label="PIN de Seguridad"
                          type="password"
                          value={termPin}
                          onChange={(e) => setTermPin(e.target.value)}
                          leftIcon={<Lock className="w-3.5 h-3.5 text-[#d83b01]" />}
                        />
                      </div>
                      <div>
                        <Select
                          size="sm"
                          label="Calidad de Imagen"
                          searchable={false}
                          value={String(remoteQuality)}
                          options={qualityOptions}
                          onChange={(e) => setRemoteQuality(Number(e.target.value) || 80)}
                        />
                      </div>
                      <div className="flex flex-col justify-between">
                        <span className="text-[11px] font-semibold text-[#404752] dark:text-slate-300">
                          Modo de Entrada
                        </span>
                        <Button
                          variant={remoteControlActive ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setRemoteControlActive(!remoteControlActive)}
                          leftIcon={
                            remoteControlActive ? (
                              <MousePointerClick className="w-3.5 h-3.5" />
                            ) : (
                              <MousePointer className="w-3.5 h-3.5" />
                            )
                          }
                          className="w-full h-8"
                        >
                          {remoteControlActive ? 'Control Total' : 'Solo Vista'}
                        </Button>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<Power className="w-4 h-4" />}
                      onClick={() => setRemoteConnected(true)}
                    >
                      Conectar al Escritorio Remoto
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Barra Superior de Control Remoto (Anchos fijos en badges para evitar parpadeo) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shrink-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="success" size="sm">
                          <span className="w-2 h-2 rounded-full bg-[#107c10] mr-1.5" />
                          {telemetria.ip_local}
                        </Badge>
                        <Badge variant="neutral" size="sm" className="font-mono">
                          {remoteResolution.width}x{remoteResolution.height}
                        </Badge>
                        <Badge
                          variant="info"
                          size="sm"
                          className="font-mono min-w-[58px] justify-center"
                        >
                          {remoteFps} FPS
                        </Badge>
                        <Badge
                          variant="neutral"
                          size="sm"
                          className="font-mono min-w-[64px] justify-center"
                        >
                          {remoteLatencyMs} ms
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="w-36">
                          <Select
                            size="sm"
                            searchable={false}
                            value={String(remoteQuality)}
                            options={qualityOptions}
                            onChange={(e) => setRemoteQuality(Number(e.target.value) || 80)}
                          />
                        </div>

                        <Button
                          variant={remoteControlActive ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setRemoteControlActive(!remoteControlActive)}
                          leftIcon={
                            remoteControlActive ? (
                              <MousePointerClick className="w-3.5 h-3.5" />
                            ) : (
                              <MousePointer className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {remoteControlActive ? 'Control Activo' : 'Solo Ver'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={toggleFullscreen}
                          leftIcon={
                            isFullscreen ? (
                              <Minimize2 className="w-3.5 h-3.5" />
                            ) : (
                              <Maximize2 className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {isFullscreen ? 'Salir' : 'Pantalla Completa'}
                        </Button>

                        <Button
                          variant="danger"
                          size="sm"
                          onClick={handleDisconnectRemote}
                          leftIcon={<PowerOff className="w-3.5 h-3.5" />}
                        >
                          Desconectar
                        </Button>
                      </div>
                    </div>

                    {/* Viewport de Canvas en Vivo con Cursor DOM directo a 60 FPS */}
                    <div
                      ref={canvasContainerRef}
                      className="flex-1 min-h-0 bg-[#141515] rounded-[6px] border border-[#2f3130] flex items-center justify-center overflow-hidden relative select-none"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (!remoteControlActive) return;
                        void sendRemoteEvent({ type: 'key', key: e.key, key_code: e.keyCode });
                      }}
                    >
                      {isFullscreen && (
                        <div className="absolute top-3 right-3 z-30 flex items-center gap-2 bg-[#1f2120]/95 backdrop-blur-xs px-3 py-1.5 rounded-[6px] border border-[#2f3130] shadow-lg">
                          <Badge variant="success" size="sm">
                            {telemetria.hostname} • {remoteFps} FPS • {remoteLatencyMs} ms
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={toggleFullscreen}
                            leftIcon={<Minimize2 className="w-3.5 h-3.5" />}
                          >
                            Salir de Pantalla Completa
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleDisconnectRemote}
                            leftIcon={<PowerOff className="w-3.5 h-3.5" />}
                          >
                            Desconectar
                          </Button>
                        </div>
                      )}

                      <canvas
                        ref={canvasRef}
                        onMouseDown={handleCanvasMouseDown}
                        onMouseUp={handleCanvasMouseUp}
                        onMouseMove={handleCanvasMouseMove}
                        onMouseLeave={handleCanvasMouseLeave}
                        onContextMenu={handleCanvasContextMenu}
                        onWheel={handleCanvasWheel}
                        className="max-h-full max-w-full object-contain cursor-none"
                      />

                      {/* Cursor de Mouse Real Estilo Windows a 60 FPS (Manipulado por Ref para Cero Re-Renders) */}
                      <div
                        ref={cursorOverlayRef}
                        className="pointer-events-none absolute z-20 top-0 left-0 will-change-transform opacity-0"
                      >
                        {cursorClicking && (
                          <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-blue-400/50 animate-ping" />
                        )}
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className={`drop-shadow-md transition-transform duration-75 ${cursorClicking ? 'scale-90' : 'scale-100'
                            }`}
                        >
                          <path
                            d="M4 2L20 11.5L12.5 13.5L16 21L13 22.5L9.5 15L4 19.5V2Z"
                            fill="#FFFFFF"
                            stroke="#0F172A"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      {remoteError && (
                        <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-slate-200 z-10">
                          <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
                          <span className="text-xs font-semibold">{remoteError}</span>
                        </div>
                      )}
                    </div>

                    {/* Barra Inferior de Atajos Rápidos y Envío de Texto */}
                    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1 overflow-x-auto">
                        <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-0.5 mr-1">
                          <Zap className="w-3 h-3 text-amber-500" /> Atajos:
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendShortcut('ctrl_alt_del', 'Ctrl+Alt+Supr')}
                          className="py-1 px-2 text-[11px] font-mono"
                        >
                          Ctrl+Alt+Supr
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendShortcut('taskmgr', 'Task Manager')}
                          className="py-1 px-2 text-[11px] font-mono"
                        >
                          Task Manager
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendShortcut('win_r', 'Win+R')}
                          className="py-1 px-2 text-[11px] font-mono"
                        >
                          Win+R
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendShortcut('win_e', 'Explorador')}
                          className="py-1 px-2 text-[11px] font-mono"
                        >
                          Win+E
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendShortcut('win_d', 'Escritorio')}
                          className="py-1 px-2 text-[11px] font-mono"
                        >
                          Win+D
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5 flex-1 max-w-xs">
                        <div className="flex-1">
                          <Input
                            size="sm"
                            value={remoteTextInput}
                            onChange={(e) => setRemoteTextInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSendRemoteText();
                            }}
                            placeholder="Texto o clave a tipear..."
                          />
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleSendRemoteText}
                          leftIcon={<Send className="w-3.5 h-3.5" />}
                        >
                          Tipear
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmUninstall}
        onClose={() => setConfirmUninstall(false)}
        onConfirm={handleUninstallAgent}
        title="Desinstalar Agente del Equipo"
        message={`¿Confirmas desinstalar remotamente el Agente Arkora del equipo "${telemetria.hostname}"? Se detendrá el servicio en la estación y se eliminará del inventario activo.`}
        confirmText="Desinstalar Agente"
        variant="danger"
        isLoading={deleteTelemetriaMutation.isPending}
      />
    </>
  );
}
