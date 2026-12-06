// src/frontend/components/modules/visitas/VisitaCierreModal.tsx
// Modal compacto para subir el PDF firmado/sellado y cerrar definitivamente el informe de visita
// Skill: compact-operational-modals (cabecera directa hideHeader, sin botón Cancelar, sin textos de ejemplo)

'use client';

import { useState, useRef } from 'react';
import { Modal, Button, Badge, showToast } from '@/frontend/components/ui';
import { useCerrarVisita } from '@/frontend/hooks/useVisitas';
import { FileCheck2, Upload, Lock, X, FileText } from 'lucide-react';
import type { VisitaAgenciaWithRelations } from '@/types/visita.types';

export interface VisitaCierreModalProps {
  isOpen: boolean;
  visita: VisitaAgenciaWithRelations | null;
  onClose: () => void;
  onClosedSuccess?: (updated: VisitaAgenciaWithRelations) => void;
}

export function VisitaCierreModal({
  isOpen,
  visita,
  onClose,
  onClosedSuccess,
}: VisitaCierreModalProps) {
  const cerrarMutation = useCerrarVisita();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen || !visita) return null;

  const handleClose = () => {
    setSelectedFile(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast.error('Solo se permiten archivos en formato PDF');
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast.error('Selecciona el documento PDF firmado y sellado');
      return;
    }

    try {
      const res = await cerrarMutation.mutateAsync({
        visitaId: visita.id,
        pdfFile: selectedFile,
      });

      if (res.success && res.data) {
        showToast.success(`Informe ${visita.codigo} cerrado con respaldo PDF firmado`);
        onClosedSuccess?.(res.data);
        handleClose();
      } else if (!res.success) {
        showToast.error(res.error?.message ?? 'No se pudo cerrar el informe');
      }
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Error al subir PDF firmado');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      hideHeader={true}
      contentClassName="p-0 overflow-hidden flex flex-col"
    >
      <form onSubmit={handleSubmit} className="flex flex-col text-xs">
        <div className="bg-white dark:bg-[#1f2120] px-4 py-3 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#dff6dd] dark:bg-emerald-950/50 border border-[#a8e0a4] dark:border-emerald-800 flex items-center justify-center text-[#107c10] shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Cerrar Informe con PDF Firmado
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-[#faf9f8] dark:bg-[#141515]">
          <div className="p-3 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between gap-2">
            <div>
              <span className="font-mono font-bold text-[#0078d4] block">{visita.codigo}</span>
              <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                {visita.agencia.nombre}
              </span>
            </div>
            <Badge variant="info">Emitido</Badge>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onClick={() => inputRef.current?.click()}
            className="p-5 rounded-[6px] border-2 border-dashed border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] hover:border-[#0078d4] transition-colors cursor-pointer flex flex-col items-center justify-center text-center gap-2"
          >
            <Upload className="w-6 h-6 text-[#0078d4]" />
            {selectedFile ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#107c10]">
                <FileText className="w-4 h-4" />
                <span className="break-all">{selectedFile.name}</span>
                <span className="text-[#605e5c]">
                  ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                Seleccionar PDF firmado y sellado
              </span>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[#edebe9] dark:border-[#2f3130]">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={cerrarMutation.isPending}
              disabled={!selectedFile}
              leftIcon={<Lock className="w-3.5 h-3.5" />}
            >
              Subir PDF y Cerrar Informe
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
