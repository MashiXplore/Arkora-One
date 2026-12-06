// src/frontend/components/modules/visitas/VisitaEquiposTab.tsx
// Pestaña de listado editable de equipos (Funcionario, CPU, Pantalla, Mant HW, Act SW, Detalle)
// Selectores minimalistas con dato único (numero_etiqueta / nombre) y sincronización opcional a inventario (D2)

'use client';

import { useState, useMemo } from 'react';
import { Button, Input, Select, Badge, showToast } from '@/frontend/components/ui';
import { useFuncionarios } from '@/frontend/hooks/useFuncionarios';
import { useEquipos } from '@/frontend/hooks/useEquipos';
import { useSincronizarEquipoVisita } from '@/frontend/hooks/useVisitas';
import { classifyEquipoCategoria } from '@/backend/services/visita-precarga.helper';
import { Plus, Trash2, RefreshCw, AlertCircle, Monitor, Cpu } from 'lucide-react';
import type { FuncionarioWithRelations } from '@/types/funcionario.types';
import type { EquipoWithRelations } from '@/types/equipo.types';
import type { VisitaEquipoItem } from '@/types/visita.types';

export interface VisitaEquiposTabProps {
  visitaId: number;
  agenciaId: number;
  equipos: VisitaEquipoItem[];
  onChange: (next: VisitaEquipoItem[]) => void;
  incluyeMantHardware: boolean;
  incluyeActSoftware: boolean;
  incluyeRevision: boolean;
  isReadOnly: boolean;
}

export function VisitaEquiposTab({
  visitaId,
  agenciaId,
  equipos,
  onChange,
  incluyeMantHardware,
  incluyeActSoftware,
  incluyeRevision,
  isReadOnly,
}: VisitaEquiposTabProps) {
  const [selectedFuncId, setSelectedFuncId] = useState<string>('');
  const syncMutation = useSincronizarEquipoVisita();

  const { data: funcData } = useFuncionarios({ agenciaId, pageSize: 200, estado: true });
  const { data: eqData } = useEquipos({ pageSize: 500 });

  const funcionariosAgencia: FuncionarioWithRelations[] = useMemo(
    () =>
      funcData && 'data' in funcData && Array.isArray(funcData.data)
        ? (funcData.data as FuncionarioWithRelations[])
        : [],
    [funcData]
  );

  const allEquipos: EquipoWithRelations[] = useMemo(
    () =>
      eqData && 'data' in eqData && Array.isArray(eqData.data)
        ? (eqData.data as EquipoWithRelations[])
        : [],
    [eqData]
  );

  const cpuOptions = useMemo(() => {
    const cpus = allEquipos.filter(
      (e) =>
        e.estado_operativo !== 'de_baja' &&
        classifyEquipoCategoria(e.tipo_equipo?.nombre || '') === 'cpu'
    );
    return [
      { value: '', label: 'Sin CPU' },
      ...cpus.map((e) => ({ value: String(e.id), label: e.numero_etiqueta })),
    ];
  }, [allEquipos]);

  const pantallaOptions = useMemo(() => {
    const pantallas = allEquipos.filter(
      (e) =>
        e.estado_operativo !== 'de_baja' &&
        classifyEquipoCategoria(e.tipo_equipo?.nombre || '') === 'pantalla'
    );
    return [
      { value: '', label: 'Sin Pantalla' },
      ...pantallas.map((e) => ({ value: String(e.id), label: e.numero_etiqueta })),
    ];
  }, [allEquipos]);

  const funcOptions = useMemo(
    () =>
      funcionariosAgencia.map((f) => ({
        value: String(f.id),
        label: f.nombre,
      })),
    [funcionariosAgencia]
  );

  const equipoByIdMap = useMemo(() => {
    const map = new Map<number, EquipoWithRelations>();
    for (const eq of allEquipos) map.set(eq.id, eq);
    return map;
  }, [allEquipos]);

  const updateRow = (index: number, patch: Partial<VisitaEquipoItem>) => {
    const copy = [...equipos];
    copy[index] = { ...copy[index], ...patch };
    onChange(copy);
  };

  const removeRow = (index: number) => {
    onChange(equipos.filter((_, i) => i !== index).map((item, idx) => ({ ...item, orden: idx })));
  };

  const handleAddRow = () => {
    if (!selectedFuncId) {
      showToast.error('Selecciona un funcionario de la agencia');
      return;
    }
    const func = funcionariosAgencia.find((f) => String(f.id) === selectedFuncId);
    if (!func) return;

    const eqFunc = allEquipos.filter(
      (e) => e.funcionario_id === func.id && e.estado_operativo !== 'de_baja'
    );
    const cpu = eqFunc.find((e) => classifyEquipoCategoria(e.tipo_equipo?.nombre || '') === 'cpu');
    const pant = eqFunc.find(
      (e) => classifyEquipoCategoria(e.tipo_equipo?.nombre || '') === 'pantalla'
    );

    onChange([
      ...equipos,
      {
        funcionario_id: func.id,
        funcionario_nombre: func.nombre,
        funcionario_cargo: func.cargo?.nombre ?? null,
        cpu_equipo_id: cpu?.id ?? null,
        cpu_codigo: cpu?.numero_etiqueta ?? null,
        pantalla_equipo_id: pant?.id ?? null,
        pantalla_codigo: pant?.numero_etiqueta ?? null,
        mant_hardware: incluyeMantHardware,
        act_software: incluyeActSoftware,
        revision: incluyeRevision,
        detalle_software: null,
        observacion: null,
        cambio_detectado: null,
        orden: equipos.length,
      },
    ]);
    setSelectedFuncId('');
  };

  const handleSyncToInventory = async (
    equipoId: number,
    funcionarioId: number | null,
    codigo: string | null
  ) => {
    try {
      const res = await syncMutation.mutateAsync({
        visitaId,
        equipoId,
        funcionarioId,
      });
      if (res.success) {
        showToast.success(`Inventario actualizado para ${codigo ?? 'el equipo'}`);
      } else {
        showToast.error(res.error?.message ?? 'No se pudo sincronizar');
      }
    } catch {
      showToast.error('Error al sincronizar equipo con inventario');
    }
  };

  return (
    <div className="space-y-2.5 text-xs">
      {/* Barra superior compacta para agregar fila */}
      {!isReadOnly && (
        <div className="flex flex-wrap items-end justify-between gap-2 bg-[#faf9f8] dark:bg-[#252726] p-2.5 rounded-[6px] border border-[#edebe9] dark:border-[#2f3130]">
          <div className="flex items-end gap-2 flex-1 min-w-[260px]">
            <div className="flex-1 max-w-xs">
              <Select
                label="Agregar funcionario al listado"
                size="sm"
                searchable
                placeholder="Seleccionar funcionario..."
                options={funcOptions}
                value={selectedFuncId}
                onChange={(e) => setSelectedFuncId(String(e.target.value))}
              />
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleAddRow}
            >
              Agregar Fila
            </Button>
          </div>
          <Badge variant="info">Total listado: {equipos.length} estaciones</Badge>
        </div>
      )}

      {/* Listado con scroll interno contenido para mantener modal cero scroll global */}
      <div className="border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] overflow-hidden bg-white dark:bg-[#1f2120]">
        <div className="max-h-[340px] overflow-y-auto divide-y divide-[#edebe9] dark:divide-[#2f3130]">
          {equipos.length === 0 ? (
            <div className="p-8 text-center text-[#605e5c] dark:text-[#a19f9d]">
              No hay equipos registrados en este listado.
            </div>
          ) : (
            equipos.map((row, idx) => {
              const cpuInInv = row.cpu_equipo_id ? equipoByIdMap.get(row.cpu_equipo_id) : undefined;
              const pantInInv = row.pantalla_equipo_id
                ? equipoByIdMap.get(row.pantalla_equipo_id)
                : undefined;

              const cpuDifiereInventario =
                cpuInInv && row.funcionario_id && cpuInInv.funcionario_id !== row.funcionario_id;
              const pantDifiereInventario =
                pantInInv && row.funcionario_id && pantInInv.funcionario_id !== row.funcionario_id;

              return (
                <div
                  key={`${row.funcionario_nombre}-${idx}`}
                  className="p-2.5 space-y-2 hover:bg-[#faf9f8] dark:hover:bg-[#252726]/60 transition-colors"
                >
                  {/* Fila 1: N°, Funcionario, CPU, Pantalla, Checkboxes y Eliminar */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
                    <div className="lg:col-span-3 flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] font-bold flex items-center justify-center text-[11px] shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] break-words leading-snug">
                          {row.funcionario_nombre}
                        </div>
                        {row.funcionario_cargo && (
                          <div className="text-[10px] text-[#605e5c] dark:text-[#a19f9d] break-words">
                            {row.funcionario_cargo}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* CPU */}
                    <div className="lg:col-span-3">
                      <div className="flex items-center gap-1">
                        <Cpu className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <Select
                            size="sm"
                            searchable
                            clearable={false}
                            disabled={isReadOnly}
                            options={cpuOptions}
                            value={row.cpu_equipo_id ? String(row.cpu_equipo_id) : ''}
                            onChange={(e) => {
                              const val = e.target.value ? Number(e.target.value) : null;
                              const eq = val ? equipoByIdMap.get(val) : undefined;
                              updateRow(idx, {
                                cpu_equipo_id: val,
                                cpu_codigo: eq?.numero_etiqueta ?? null,
                              });
                            }}
                          />
                        </div>
                        {!isReadOnly && cpuDifiereInventario && row.cpu_equipo_id && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-1.5"
                            title="Sincronizar asignación de esta CPU al inventario"
                            isLoading={syncMutation.isPending}
                            onClick={() =>
                              handleSyncToInventory(
                                row.cpu_equipo_id as number,
                                row.funcionario_id,
                                row.cpu_codigo
                              )
                            }
                          >
                            <RefreshCw className="w-3 h-3 text-[#d83b01]" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Pantalla */}
                    <div className="lg:col-span-3">
                      <div className="flex items-center gap-1">
                        <Monitor className="w-3.5 h-3.5 text-[#8764b8] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <Select
                            size="sm"
                            searchable
                            clearable={false}
                            disabled={isReadOnly}
                            options={pantallaOptions}
                            value={row.pantalla_equipo_id ? String(row.pantalla_equipo_id) : ''}
                            onChange={(e) => {
                              const val = e.target.value ? Number(e.target.value) : null;
                              const eq = val ? equipoByIdMap.get(val) : undefined;
                              updateRow(idx, {
                                pantalla_equipo_id: val,
                                pantalla_codigo: eq?.numero_etiqueta ?? null,
                              });
                            }}
                          />
                        </div>
                        {!isReadOnly && pantDifiereInventario && row.pantalla_equipo_id && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-1.5"
                            title="Sincronizar asignación de esta Pantalla al inventario"
                            isLoading={syncMutation.isPending}
                            onClick={() =>
                              handleSyncToInventory(
                                row.pantalla_equipo_id as number,
                                row.funcionario_id,
                                row.pantalla_codigo
                              )
                            }
                          >
                            <RefreshCw className="w-3 h-3 text-[#d83b01]" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Checks de trabajo y eliminar */}
                    <div className="lg:col-span-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <label className="flex items-center gap-1 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={row.mant_hardware}
                            onChange={(e) => updateRow(idx, { mant_hardware: e.target.checked })}
                            className="w-3.5 h-3.5 accent-[#107c10]"
                          />
                          HW
                        </label>
                        <label className="flex items-center gap-1 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={row.act_software}
                            onChange={(e) => updateRow(idx, { act_software: e.target.checked })}
                            className="w-3.5 h-3.5 accent-[#0078d4]"
                          />
                          SW
                        </label>
                        <label className="flex items-center gap-1 text-[11px] font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={row.revision}
                            onChange={(e) => updateRow(idx, { revision: e.target.checked })}
                            className="w-3.5 h-3.5 accent-[#d83b01]"
                          />
                          Rev.
                        </label>
                      </div>

                      {!isReadOnly && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeRow(idx)}
                          className="px-1.5 h-7"
                          title="Quitar fila"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[#ba1a1a]" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Fila 2: Detalle Software / Observación / Cambio detectado */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pl-7">
                    {row.act_software && (
                      <Input
                        size="sm"
                        disabled={isReadOnly}
                        label="Actualizaciones de software aplicadas *"
                        value={row.detalle_software ?? ''}
                        onChange={(e) => updateRow(idx, { detalle_software: e.target.value })}
                      />
                    )}
                    <div className={row.act_software ? '' : 'lg:col-span-2'}>
                      <Input
                        size="sm"
                        disabled={isReadOnly}
                        label="Observación del equipo"
                        value={row.observacion ?? ''}
                        onChange={(e) => updateRow(idx, { observacion: e.target.value })}
                      />
                    </div>
                  </div>

                  {row.cambio_detectado && (
                    <div className="pl-7 flex items-center gap-1.5 text-[11px] font-medium text-[#d83b01]">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{row.cambio_detectado}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
