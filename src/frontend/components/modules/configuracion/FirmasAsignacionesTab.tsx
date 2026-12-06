// src/frontend/components/modules/configuracion/FirmasAsignacionesTab.tsx
// Pestaña para gestionar la lista y cantidad de firmas que aparecen en las Actas de Asignación / Entrega de Equipos TI
// Skill: react-modernization

'use client';

import { useState, useEffect } from 'react';
import { Button, Input, showToast } from '@/frontend/components/ui';
import { Plus, Trash2, FileCheck, ArrowDown, ArrowUp } from 'lucide-react';
import type { FirmaConfig } from '@/types/config.types';

export interface FirmasAsignacionesTabProps {
  initialFirmas?: FirmaConfig[];
  onSave: (firmas: FirmaConfig[]) => void;
}

export function FirmasAsignacionesTab({ initialFirmas = [], onSave }: FirmasAsignacionesTabProps) {
  const [firmas, setFirmas] = useState<FirmaConfig[]>(initialFirmas);

  useEffect(() => {
    if (initialFirmas && initialFirmas.length > 0) {
      setFirmas(initialFirmas);
    }
  }, [initialFirmas]);

  const handleAddFirma = () => {
    if (firmas.length >= 6) {
      showToast.error('Se permite un máximo de 6 firmas por acta.');
      return;
    }

    const nuevaFirma: FirmaConfig = {
      id: `asig-${Date.now()}`,
      cargo: 'Nueva Firma de Conformidad',
      nombre: '',
      aclaracion: 'Firma y Sello',
      dependencia: 'Unidad Responsable',
    };

    const updated = [...firmas, nuevaFirma];
    setFirmas(updated);
    onSave(updated);
    showToast.success('Firma agregada. Configura el cargo y aclaración correspondiente.');
  };

  const handleRemoveFirma = (id: string) => {
    if (firmas.length <= 1) {
      showToast.error('Debe haber al menos 1 firma en el acta oficial.');
      return;
    }
    const updated = firmas.filter((f) => f.id !== id);
    setFirmas(updated);
    onSave(updated);
    showToast.success('Firma eliminada del acta.');
  };

  const handleUpdateField = (id: string, field: keyof FirmaConfig, value: string) => {
    const updated = firmas.map((f) => (f.id === id ? { ...f, [field]: value } : f));
    setFirmas(updated);
    onSave(updated);
  };

  const handleMoveFirma = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= firmas.length) return;

    const updated = [...firmas];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    setFirmas(updated);
    onSave(updated);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-4 text-xs">
      {/* Encabezado descriptivo */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" />
            <span>Firmantes Oficiales en Actas de Asignación y Entrega de Equipos</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Configura cuántas firmas (2, 3 o 4), qué cargos y quiénes deben figurar al pie del Acta de Asignación impresa o descargada en PDF.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={handleAddFirma}
        >
          Agregar Firmante
        </Button>
      </div>

      {/* Lista de firmas interactivas */}
      <div className="space-y-3">
        {firmas.map((firma, idx) => (
          <div
            key={firma.id}
            className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 font-bold flex items-center justify-center text-xs shrink-0">
                {idx + 1}
              </span>
              <div className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 text-xs block">
                  Firma #{idx + 1}
                </span>
                <span className="text-[10px] text-slate-400">
                  Columna {idx + 1} del documento PDF
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 w-full max-w-2xl">
              <div>
                <Input
                  label="Cargo / Título *"
                  value={firma.cargo}
                  onChange={(e) => handleUpdateField(firma.id, 'cargo', e.target.value)}
                  placeholder="Ej. Entrega Conforme / TI"
                />
              </div>

              <div>
                <Input
                  label="Nombre Predeterminado (Opcional)"
                  value={firma.nombre || ''}
                  onChange={(e) => handleUpdateField(firma.id, 'nombre', e.target.value)}
                  placeholder="Dejar vacío si es dinámico"
                />
              </div>

              <div>
                <Input
                  label="Aclaración / Pie *"
                  value={firma.aclaracion}
                  onChange={(e) => handleUpdateField(firma.id, 'aclaracion', e.target.value)}
                  placeholder="Ej. Firma y Sello / C.I."
                />
              </div>
            </div>

            {/* Controles de ordenamiento y eliminación */}
            <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={idx === 0}
                onClick={() => handleMoveFirma(idx, 'up')}
                className="p-1.5 h-8 w-8"
                title="Mover a la izquierda / arriba"
              >
                <ArrowUp className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={idx === firmas.length - 1}
                onClick={() => handleMoveFirma(idx, 'down')}
                className="p-1.5 h-8 w-8"
                title="Mover a la derecha / abajo"
              >
                <ArrowDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => handleRemoveFirma(firma.id)}
                className="p-1.5 h-8 w-8 ml-1"
                title="Eliminar firmante"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Pie informativo */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
        <span>Los cambios se guardan automáticamente y se aplican a todas las descargas de Actas de Asignación.</span>
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          Total Firmas: {firmas.length}
        </span>
      </div>
    </div>
  );
}
