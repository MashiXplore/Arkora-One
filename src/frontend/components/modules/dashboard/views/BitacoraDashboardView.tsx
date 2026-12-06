// src/frontend/components/modules/dashboard/views/BitacoraDashboardView.tsx
// Vista Especializada de Métricas de Bitácora Operativa, Laboratorio y Préstamos TI
// Skill: react-modernization, enterprise-ui-design

'use client';

import React from 'react';
import {
  BookOpen,
  FlaskConical,
  ArrowLeftRight,
  Clock,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/dashboard.types';

interface BitacoraDashboardViewProps {
  metrics: DashboardMetrics;
  isLoading?: boolean;
}

export function BitacoraDashboardView({ metrics }: BitacoraDashboardViewProps) {
  const bit = metrics.moduloBitacora;
  const maxTipo = Math.max(1, ...bit.porTipoEvento.map((t) => t.cantidad));
  const totalEstados = Math.max(1, bit.porEstado.reduce((acc, e) => acc + e.cantidad, 0));

  return (
    <div className="space-y-3">
      {/* KPI SCORECARDS ESPECIALIZADOS DE BITÁCORA */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Total Eventos</span>
            <BookOpen className="w-4 h-4 text-[#0078d4]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#1a1c1c] dark:text-[#f1f0ef]">
            {bit.totalEventos}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Movimientos registrados</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">En Laboratorio</span>
            <FlaskConical className="w-4 h-4 text-[#d83b01]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#d83b01] dark:text-amber-400">
            {bit.enLaboratorio}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Diagnóstico interno</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Préstamos Activos</span>
            <ArrowLeftRight className="w-4 h-4 text-[#8764b8]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#8764b8] dark:text-purple-400">
            {bit.prestamosActivos}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Equipos en préstamo</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Préstamos Vencidos</span>
            <Clock className="w-4 h-4 text-[#ba1a1a]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#ba1a1a] dark:text-rose-400">
            {bit.prestamosVencidos}
          </div>
          <div className="text-[10px] text-[#ba1a1a]/80 font-medium mt-1">Retorno fuera de plazo</div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Piezas / Repuestos</span>
            <Cpu className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {bit.trasvasesPieza + bit.cambiosRepuesto}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">
            {bit.trasvasesPieza} trasvases · {bit.cambiosRepuesto} cambios
          </div>
        </div>

        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d]">Cerrados</span>
            <CheckCircle2 className="w-4 h-4 text-[#107c10]" />
          </div>
          <div className="mt-1 text-2xl font-black text-[#107c10] dark:text-emerald-400">
            {bit.devueltosFinalizados}
          </div>
          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] mt-1">Devueltos / finalizados</div>
        </div>
      </div>

      {/* FILA 1: EVENTOS POR TIPO + COMPOSICIÓN POR ESTADO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Barras Horizontales por Tipo de Evento */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              <Layers className="w-4 h-4 text-[#0078d4]" />
              <span>Distribución por Tipo de Evento</span>
            </div>
            <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Trazabilidad técnica</span>
          </div>

          <div className="space-y-2.5">
            {bit.porTipoEvento.map((ev) => {
              const pct = ev.cantidad > 0 ? Math.max(6, Math.round((ev.cantidad / maxTipo) * 100)) : 0;
              return (
                <div key={ev.tipo} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{ev.tipo}</span>
                    <span className="font-mono font-bold text-[11px] text-[#605e5c] dark:text-[#a19f9d]">
                      {ev.cantidad}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#f3f2f1] dark:bg-[#292827] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pct}%`, backgroundColor: ev.color }}
                      className="h-full rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Estado Actual de Bitácora + Barra Proporcional */}
        <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                <FlaskConical className="w-4 h-4 text-[#d83b01]" />
                <span>Estado de Seguimiento</span>
              </div>
              <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Proporción global</span>
            </div>

            <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#f3f2f1] dark:bg-[#292827] mb-3">
              {bit.porEstado
                .filter((e) => e.cantidad > 0)
                .map((st) => (
                  <div
                    key={st.estado}
                    style={{
                      width: `${Math.max(4, Math.round((st.cantidad / totalEstados) * 100))}%`,
                      backgroundColor: st.color,
                    }}
                    className="h-full"
                    title={`${st.estado}: ${st.cantidad}`}
                  />
                ))}
            </div>

            <div className="space-y-2">
              {bit.porEstado.map((st) => {
                const pct = Math.round((st.cantidad / totalEstados) * 100);
                return (
                  <div
                    key={st.estado}
                    className="flex items-center justify-between text-xs border-b border-[#edebe9] dark:border-[#2f3130] pb-1.5 last:border-b-0"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                      <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">{st.estado}</span>
                    </span>
                    <span className="font-mono font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                      {st.cantidad}{' '}
                      <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* FILA 2: SEGUIMIENTO ACTIVO DE PRÉSTAMOS Y LABORATORIO */}
      <div className="bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            <AlertTriangle className="w-4 h-4 text-[#8764b8]" />
            <span>Movimientos Activos en Laboratorio y Préstamo</span>
          </div>
          <span className="text-[10px] text-[#605e5c] dark:text-[#a19f9d]">Últimos 6 registros abiertos</span>
        </div>

        {bit.eventosActivosRecientes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {bit.eventosActivosRecientes.map((ev) => (
              <div
                key={ev.codigo}
                className={`p-2.5 rounded-[4px] border text-xs flex flex-col justify-between gap-1.5 ${
                  ev.vencido
                    ? 'bg-[#fde7e9]/60 dark:bg-rose-950/30 border-[#f1bbbc] dark:border-rose-900'
                    : 'bg-[#faf9f8] dark:bg-[#252726] border-[#edebe9] dark:border-[#2f3130]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#0078d4] dark:text-[#a3c9ff]">{ev.codigo}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold uppercase ${
                      ev.vencido
                        ? 'bg-[#ba1a1a] text-white'
                        : ev.estado === 'prestado'
                          ? 'bg-[#8764b8]/15 text-[#8764b8]'
                          : 'bg-[#d83b01]/15 text-[#d83b01]'
                    }`}
                  >
                    {ev.vencido ? 'Vencido' : ev.estado.replace('_', ' ')}
                  </span>
                </div>
                <div className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] truncate">{ev.titulo}</div>
                <div className="flex items-center justify-between text-[10px] text-[#605e5c] dark:text-[#a19f9d]">
                  <span className="font-mono">Activo: {ev.equipo}</span>
                  {ev.fechaRetornoEstimada && <span>Retorno: {ev.fechaRetornoEstimada}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-[#605e5c] dark:text-[#a19f9d]">
            Sin eventos activos en laboratorio o préstamo
          </div>
        )}
      </div>
    </div>
  );
}
