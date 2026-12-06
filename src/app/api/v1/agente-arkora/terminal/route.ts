// src/app/api/v1/agente-arkora/terminal/route.ts
// Proxy de ejecución de terminal remota (PowerShell & CMD) protegido por PIN técnico

import { NextRequest, NextResponse } from 'next/server';
import { terminalExecSchema } from '@/agente-arkora/validators/agente-arkora.validator';
import type { TerminalExecResult } from '@/agente-arkora/types/agente-arkora.types';

export async function POST(request: NextRequest) {
  try {
    const rawBody = (await request.json()) as unknown;
    const parsed = terminalExecSchema.safeParse(rawBody);

    if (!parsed.success) {
      const err = parsed.error.issues[0]?.message || 'Datos de terminal inválidos';
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: err } },
        { status: 400 }
      );
    }

    const { ip, port, shell, command, pin, timeout_sec } = parsed.data;

    // Conectar con el agente local o remoto en el puerto asignado (por defecto 17481)
    const targetUrl = `http://${ip}:${port}/api/terminal/exec`;
    const controller = new AbortController();
    const timeoutMs = (timeout_sec + 5) * 1000;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    let agentRes: Response;
    try {
      agentRes = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Arkora-Pin': pin,
        },
        body: JSON.stringify({
          shell,
          command,
          pin,
          timeout_sec,
        }),
        signal: controller.signal,
      });
    } catch (primaryErr: unknown) {
      // Fallback a 127.0.0.1 si la IP LAN falló en este mismo servidor
      if (ip !== '127.0.0.1' && ip !== 'localhost') {
        try {
          agentRes = await fetch(`http://127.0.0.1:${port}/api/terminal/exec`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Arkora-Pin': pin,
            },
            body: JSON.stringify({
              shell,
              command,
              pin,
              timeout_sec,
            }),
            signal: controller.signal,
          });
        } catch {
          clearTimeout(timeoutId);
          const isAbort = (primaryErr as Error)?.name === 'AbortError';
          const msg = isAbort
            ? `Tiempo de espera agotado (${timeout_sec}s) al ejecutar el comando en ${ip}:${port}`
            : `No se pudo conectar con el agente en ${ip}:${port}. Verifica que el equipo esté encendido y accesible en la red.`;

          return NextResponse.json(
            {
              success: false,
              error: {
                code: isAbort ? 'TIMEOUT' : 'AGENT_UNREACHABLE',
                message: msg,
              },
            },
            { status: 504 }
          );
        }
      } else {
        clearTimeout(timeoutId);
        const isAbort = (primaryErr as Error)?.name === 'AbortError';
        const msg = isAbort
          ? `Tiempo de espera agotado (${timeout_sec}s) al ejecutar el comando en ${ip}:${port}`
          : `No se pudo conectar con el agente en ${ip}:${port}. Verifica que el equipo esté encendido y accesible en la red.`;

        return NextResponse.json(
          {
            success: false,
            error: {
              code: isAbort ? 'TIMEOUT' : 'AGENT_UNREACHABLE',
              message: msg,
            },
          },
          { status: 504 }
        );
      }
    }

    clearTimeout(timeoutId);

    const data = (await agentRes.json()) as TerminalExecResult;

    if (!agentRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: agentRes.status === 401 ? 'INVALID_PIN' : 'EXEC_ERROR',
            message: data.error || 'Error al ejecutar comando en el equipo remoto',
          },
        },
        { status: agentRes.status }
      );
    }

    return NextResponse.json({
      success: true,
      data,
      message: 'Comando ejecutado exitosamente',
    });
  } catch (error: unknown) {
    console.error('[Terminal Proxy Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: (error as Error)?.message || 'Error interno del servidor',
        },
      },
      { status: 500 }
    );
  }
}
