// src/frontend/components/modules/visitas/VisitaAnexosTab.tsx
// Pestaña de Anexos Fotográficos (1 a 3 fotos por anexo con título y descripción) y Anexo Agente Arkora

'use client';

import { useState, useRef } from 'react';
import { Button, Input, Badge, showToast } from '@/frontend/components/ui';
import {
  useAddAnexoVisita,
  useRemoveAnexoVisita,
} from '@/frontend/hooks/useVisitas';
import { visitaService } from '@/frontend/services/visita.service';
import { compressImageFile } from '@/frontend/utils/imageCompress';
import {
  ImagePlus,
  Trash2,
  Plus,
  X,
  Cpu,
  Printer,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type {
  AgenciaTelemetriaResumen,
  VisitaAnexoItem,
} from '@/types/visita.types';

export interface VisitaAnexosTabProps {
  visitaId: number;
  anexos: VisitaAnexoItem[];
  isReadOnly: boolean;
  incluirReporteAgente: boolean;
  onToggleIncluirAgente: (checked: boolean) => void;
  telemetria: AgenciaTelemetriaResumen | null;
  onOpenAgenteReport: () => void;
}

export function VisitaAnexosTab({
  visitaId,
  anexos,
  isReadOnly,
  incluirReporteAgente,
  onToggleIncluirAgente,
  telemetria,
  onOpenAgenteReport,
}: VisitaAnexosTabProps) {
  const addMutation = useAddAnexoVisita();
  const removeMutation = useRemoveAnexoVisita();

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<Array<{ file: File; previewUrl: string }>>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files ?? []);
    if (rawFiles.length === 0) return;

    const totalSlot = selectedFiles.length + rawFiles.length;
    if (totalSlot > 3) {
      showToast.error('Cada anexo admite como máximo 3 fotografías');
      return;
    }

    setIsCompressing(true);
    try {
      const processed: Array<{ file: File; previewUrl: string }> = [];
      for (const raw of rawFiles) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(raw.type)) {
          showToast.error(`"${raw.name}" no es JPG, PNG o WEBP`);
          continue;
        }
        const compressed = await compressImageFile(raw);
        processed.push({
          file: compressed,
          previewUrl: URL.createObjectURL(compressed),
        });
      }
      setSelectedFiles((prev) => [...prev, ...processed]);
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePreview = (idx: number) => {
    setSelectedFiles((prev) => {
      const copy = [...prev];
      const removed = copy.splice(idx, 1)[0];
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return copy;
    });
  };

  const handleAddAnexo = async () => {
    if (!titulo.trim()) {
      showToast.error('Ingresa el título del anexo');
      return;
    }
    if (selectedFiles.length < 1 || selectedFiles.length > 3) {
      showToast.error('Adjunta entre 1 y 3 fotografías');
      return;
    }

    try {
      const res = await addMutation.mutateAsync({
        visitaId,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        fotos: selectedFiles.map((s) => s.file),
      });

      if (res.success) {
        showToast.success('Anexo agregado al informe');
        selectedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
        setSelectedFiles([]);
        setTitulo('');
        setDescripcion('');
      } else {
        showToast.error(res.error?.message ?? 'No se pudo subir el anexo');
      }
    } catch {
      showToast.error('Error al guardar el anexo');
    }
  };

  const handleDeleteAnexo = async (anexoId: number) => {
    try {
      const res = await removeMutation.mutateAsync({ visitaId, anexoId });
      if (res.success) {
        showToast.success('Anexo eliminado');
      } else {
        showToast.error(res.error?.message ?? 'No se pudo eliminar');
      }
    } catch {
      showToast.error('Error al eliminar anexo');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Bloque Agente Arkora HW/SW */}
      <div className="p-2.5 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/60 text-[#0078d4] flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] flex items-center gap-2">
              <span>Anexo Técnico: Agente Arkora (HW/SW)</span>
              {telemetria && (
                <Badge variant={telemetria.equipos_desactualizados > 0 ? 'warning' : 'success'} size="sm">
                  {telemetria.total_escaneados}/{telemetria.total_equipos_cpu} escaneados
                </Badge>
              )}
            </div>
            {telemetria && telemetria.equipos_desactualizados > 0 && (
              <span className="text-[10px] text-[#d83b01] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {telemetria.equipos_desactualizados} con último escaneo mayor a 7 días
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={isReadOnly}
              checked={incluirReporteAgente}
              onChange={(e) => onToggleIncluirAgente(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-8 h-4.5 bg-[#c0c7d4] dark:bg-[#404752] peer-checked:bg-[#0078d4] rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-3.5" />
            <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Incluir en Informe PDF
            </span>
          </label>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenAgenteReport}
            disabled={!telemetria}
            leftIcon={<Printer className="w-3.5 h-3.5" />}
          >
            Reporte HW/SW
          </Button>
        </div>
      </div>

      {/* Formulario Nuevo Anexo + Lista de Anexos en 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {!isReadOnly && (
          <div className="lg:col-span-5 p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] space-y-2.5">
            <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] uppercase text-[11px] tracking-wider border-b border-[#edebe9] dark:border-[#2f3130] pb-1.5">
              Agregar Anexo Fotográfico
            </div>

            <Input
              size="sm"
              label="Título del Anexo *"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />

            <div className="space-y-1">
              <label className="block font-semibold text-[#1a1c1c] dark:text-[#f1f0ef] text-[11px]">
                Descripción
              </label>
              <textarea
                rows={2}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-[4px] border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] focus:outline-none focus:border-[#0078d4] resize-none"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleSelectFiles}
              className="hidden"
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef]">
                  Fotografías (1 a 3)
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={selectedFiles.length >= 3 || isCompressing}
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<ImagePlus className="w-3.5 h-3.5 text-[#0078d4]" />}
                >
                  Seleccionar Fotos ({selectedFiles.length}/3)
                </Button>
              </div>

              {selectedFiles.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {selectedFiles.map((item, idx) => (
                    <div
                      key={idx}
                      className="relative h-20 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] overflow-hidden bg-[#faf9f8]"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePreview(idx)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-[#ba1a1a]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              className="w-full"
              isLoading={addMutation.isPending || isCompressing}
              onClick={handleAddAnexo}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Guardar Anexo ({selectedFiles.length})
            </Button>
          </div>
        )}

        {/* Listado de anexos registrados */}
        <div
          className={`${
            isReadOnly ? 'lg:col-span-12' : 'lg:col-span-7'
          } p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] space-y-2`}
        >
          <div className="flex items-center justify-between border-b border-[#edebe9] dark:border-[#2f3130] pb-1.5">
            <span className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef] uppercase text-[11px] tracking-wider">
              Anexos Registrados ({anexos.length})
            </span>
            {anexos.length > 0 && (
              <span className="text-[11px] text-[#107c10] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Incluidos en PDF
              </span>
            )}
          </div>

          <div className="max-h-[250px] overflow-y-auto space-y-2 pr-1">
            {anexos.length === 0 ? (
              <div className="py-10 text-center text-[#605e5c] dark:text-[#a19f9d]">
                No se han agregado anexos fotográficos todavía.
              </div>
            ) : (
              anexos.map((anexo, idx) => (
                <div
                  key={anexo.id}
                  className="p-2.5 rounded-[6px] bg-[#faf9f8] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                        Anexo {idx + 1}: {anexo.titulo}
                      </div>
                      {anexo.descripcion && (
                        <p className="text-[11px] text-[#605e5c] dark:text-[#a19f9d] mt-0.5">
                          {anexo.descripcion}
                        </p>
                      )}
                    </div>
                    {!isReadOnly && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        isLoading={removeMutation.isPending}
                        onClick={() => handleDeleteAnexo(anexo.id)}
                        className="px-1.5 h-7 shrink-0"
                        title="Eliminar anexo"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#ba1a1a]" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {anexo.fotos.map((foto, fIdx) => (
                      <a
                        key={foto.id}
                        href={visitaService.getArchivoUrl(foto.ruta_imagen)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-20 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] overflow-hidden bg-white"
                      >
                        <img
                          src={visitaService.getArchivoUrl(foto.ruta_imagen)}
                          alt={`${anexo.titulo} ${fIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
