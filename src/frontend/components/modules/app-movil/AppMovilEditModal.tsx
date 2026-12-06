// src/frontend/components/modules/app-movil/AppMovilEditModal.tsx
// Modal compacto de 2 columnas con cero scroll para configurar módulos y opciones de la App Android (Regla 12 AGENTS.md)

'use client';

import { useState } from 'react';
import { useSaveConfigMovil } from '@/frontend/hooks/useAppMovil';
import { Button, Input, Modal, showToast } from '@/frontend/components/ui';
import { Check, Settings, X } from 'lucide-react';
import {
  DEFAULT_MOBILE_APP_CONFIG,
  type MobileAppAdminConfig,
  type MobileModulosConfig,
} from '@/types/app-movil.types';

export interface AppMovilEditModalProps {
  isOpen: boolean;
  initialConfig: MobileAppAdminConfig | null;
  defaultServerLanUrl: string;
  onClose: () => void;
}

const MODULOS_LABELS: { key: keyof MobileModulosConfig; label: string }[] = [
  { key: 'equipos', label: 'Módulo Equipos' },
  { key: 'funcionarios', label: 'Módulo Funcionarios' },
  { key: 'ordenes', label: 'Órdenes de Servicio' },
  { key: 'informes', label: 'Informes Técnicos' },
  { key: 'escanerQr', label: 'Escáner Cámara QR / Etiqueta' },
  { key: 'administracion', label: 'Panel Administración (Rol Admin)' },
];

function AppMovilConfigForm({
  initialConfig,
  defaultServerLanUrl,
  onClose,
}: {
  initialConfig: MobileAppAdminConfig;
  defaultServerLanUrl: string;
  onClose: () => void;
}) {
  const saveMutation = useSaveConfigMovil();

  const [modulos, setModulos] = useState<MobileModulosConfig>(initialConfig.modulos);
  const [permitirFotosCamara, setPermitirFotosCamara] = useState(
    initialConfig.permitirFotosCamara
  );
  const [permitirCompartirPdf, setPermitirCompartirPdf] = useState(
    initialConfig.permitirCompartirPdf
  );
  const [avisoOperativo, setAvisoOperativo] = useState(initialConfig.avisoOperativo);
  const [urlServidorSugerida, setUrlServidorSugerida] = useState(
    initialConfig.urlServidorSugerida || defaultServerLanUrl
  );

  const toggleModulo = (key: keyof MobileModulosConfig) => {
    setModulos((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const res = await saveMutation.mutateAsync({
      modulos,
      permitirFotosCamara,
      permitirCompartirPdf,
      avisoOperativo: avisoOperativo.trim(),
      urlServidorSugerida: urlServidorSugerida.trim() || null,
    });

    if (res.success) {
      showToast.success('Configuración móvil guardada');
      onClose();
    } else {
      showToast.error(res.error?.message ?? 'Error al guardar configuración');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col max-h-[88vh]">
      {/* Cabecera directa sin subtítulos */}
      <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/50 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4]">
            <Settings className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
            Configuración de Arkora Móvil
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#605e5c] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Cuerpo 2 Columnas Cero Scroll */}
      <div className="p-4 bg-[#faf9f8] dark:bg-[#141515] grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
        {/* Columna 1: Módulos Habilitados en Android */}
        <div className="md:col-span-6 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 space-y-2">
          <div className="text-[11px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d]">
            Módulos Visibles en Android
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {MODULOS_LABELS.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#141515] cursor-pointer select-none"
              >
                <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  checked={modulos[item.key]}
                  onChange={() => toggleModulo(item.key)}
                  className="w-4 h-4 rounded-[4px] accent-[#0078d4]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Columna 2: Parámetros de Conexión y Capacidades */}
        <div className="md:col-span-6 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between space-y-3">
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d]">
              Red Local & Funciones del Dispositivo
            </div>

            <Input
              size="sm"
              name="urlServidorSugerida"
              label="Servidor Principal (Red Local / Dominio)"
              value={urlServidorSugerida}
              onChange={(e) => setUrlServidorSugerida(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />

            <Input
              size="sm"
              name="avisoOperativo"
              label="Aviso Operativo en Inicio Móvil"
              value={avisoOperativo}
              onChange={(e) => setAvisoOperativo(e.target.value)}
            />

            <div className="space-y-1.5 pt-1">
              <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#141515] cursor-pointer select-none">
                <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                  Permitir captura de fotos con cámara
                </span>
                <input
                  type="checkbox"
                  checked={permitirFotosCamara}
                  onChange={(e) => setPermitirFotosCamara(e.target.checked)}
                  className="w-4 h-4 rounded-[4px] accent-[#107c10]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] border border-[#edebe9] dark:border-[#2f3130] bg-[#faf9f8] dark:bg-[#141515] cursor-pointer select-none">
                <span className="font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]">
                  Permitir exportar y compartir PDF
                </span>
                <input
                  type="checkbox"
                  checked={permitirCompartirPdf}
                  onChange={(e) => setPermitirCompartirPdf(e.target.checked)}
                  className="w-4 h-4 rounded-[4px] accent-[#107c10]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Pie depurado sin botón Cancelar */}
      <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end gap-2 shrink-0">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={saveMutation.isPending}
          leftIcon={<Check className="w-3.5 h-3.5" />}
        >
          Guardar Configuración
        </Button>
      </div>
    </form>
  );
}

export function AppMovilEditModal({
  isOpen,
  initialConfig,
  defaultServerLanUrl,
  onClose,
}: AppMovilEditModalProps) {
  const cfg = initialConfig ?? DEFAULT_MOBILE_APP_CONFIG;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" hideHeader={true}>
      {isOpen && (
        <AppMovilConfigForm
          key={`cfg-movil-${JSON.stringify(cfg)}`}
          initialConfig={cfg}
          defaultServerLanUrl={defaultServerLanUrl}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
