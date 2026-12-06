// src/app/api/v1/agente-arkora/remote/route.ts
// Proxy de Escritorio Remoto y Control de Entrada para Agentes Arkora en LAN.

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const targetIp = (searchParams.get('target_ip') || '').trim();
    const action = searchParams.get('action') || 'screen';
    const pin = searchParams.get('pin') || '2026';
    const port = Number(searchParams.get('port') || '17481');
    const width = searchParams.get('w') || '1280';
    const height = searchParams.get('h') || '720';
    const quality = searchParams.get('q') || '65';

    if (!targetIp) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_IP', message: 'Dirección IP del equipo requerida' } },
        { status: 400 }
      );
    }

    if (action === 'ping') {
      const start = Date.now();
      try {
        const url = `http://${targetIp}:${port}/api/status`;
        const res = await fetch(url, {
          signal: AbortSignal.timeout(1800),
          cache: 'no-store',
        });
        const latencyMs = Date.now() - start;
        if (!res.ok) {
          return NextResponse.json({
            success: true,
            data: { online: false, latency_ms: null, status: 'offline' },
          });
        }
        const statusData = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        return NextResponse.json({
          success: true,
          data: {
            online: true,
            latency_ms: latencyMs,
            status: 'online',
            instalado: statusData.instalado ?? true,
            ultima_sync: statusData.ultima_sync ?? null,
          },
        });
      } catch {
        return NextResponse.json({
          success: true,
          data: { online: false, latency_ms: null, status: 'offline' },
        });
      }
    }

    if (action === 'sync') {
      try {
        const url = `http://${targetIp}:${port}/api/scan-now`;
        const res = await fetch(url, {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({ success: res.ok }));
        return NextResponse.json({
          success: res.ok,
          data,
          message: res.ok ? 'Sincronización remota completada' : 'No se pudo sincronizar con el agente',
        });
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'AGENT_UNREACHABLE',
              message: 'El equipo está apagado o sin conexión de red en este momento',
            },
          },
          { status: 502 }
        );
      }
    }

    if (action === 'info') {
      const url = `http://${targetIp}:${port}/api/remote/info`;
      const res = await fetch(url, { signal: AbortSignal.timeout(2500), cache: 'no-store' });
      const data = await res.json();
      return NextResponse.json(data);
    }

    // Por defecto: captura de pantalla en JPEG optimizada con keep-alive
    const url = `http://${targetIp}:${port}/api/remote/screen?pin=${encodeURIComponent(pin)}&w=${width}&h=${height}&q=${quality}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
      headers: {
        Connection: 'keep-alive',
      },
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Error de captura');
      return NextResponse.json(
        { success: false, error: { code: 'REMOTE_SCREEN_ERROR', message: errorText } },
        { status: res.status }
      );
    }

    const jpegBuffer = await res.arrayBuffer();
    const screenWidth = res.headers.get('x-screen-width') || '1920';
    const screenHeight = res.headers.get('x-screen-height') || '1080';

    return new NextResponse(jpegBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Screen-Width': screenWidth,
        'X-Screen-Height': screenHeight,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'CONNECTION_ERROR',
          message: (error as Error)?.message || 'No se pudo conectar con el escritorio remoto del equipo',
        },
      },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      target_ip?: string;
      port?: number;
      pin?: string;
      event?: Record<string, unknown>;
    };

    const targetIp = (body.target_ip || '').trim();
    const port = body.port || 17481;
    const pin = body.pin || '2026';
    const event = body.event;

    if (!targetIp || !event) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_PAYLOAD', message: 'target_ip y event son obligatorios' } },
        { status: 400 }
      );
    }

    const url = `http://${targetIp}:${port}/api/remote/input`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Connection: 'keep-alive' },
      body: JSON.stringify({ pin, event }),
      signal: AbortSignal.timeout(2000),
    });

    const data = await res.json().catch(() => ({ success: res.ok }));
    return NextResponse.json(data, { status: res.status });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INPUT_ERROR',
          message: (error as Error)?.message || 'Error al enviar evento de entrada al equipo remoto',
        },
      },
      { status: 502 }
    );
  }
}

