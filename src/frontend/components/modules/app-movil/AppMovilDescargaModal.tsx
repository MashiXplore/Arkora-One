// src/frontend/components/modules/app-movil/AppMovilDescargaModal.tsx
// Modal de código QR generado 100% en local para instalar Arkora_Movil.apk directamente en el celular

'use client';

import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { useAppMovilEnlaceQr } from '@/frontend/hooks/useAppMovil';
import { appMovilFrontendService } from '@/frontend/services/app-movil.service';
import { Badge, Button, Modal, showToast } from '@/frontend/components/ui';
import { Copy, Download, QrCode, ShieldCheck, X } from 'lucide-react';
import type { BuiltInApkStatus } from '@/types/app-movil.types';

export interface AppMovilDescargaModalProps {
  isOpen: boolean;
  apkStatus: BuiltInApkStatus | null;
  onClose: () => void;
}

export function AppMovilDescargaModal({
  isOpen,
  apkStatus,
  onClose,
}: AppMovilDescargaModalProps) {
  const { data: qrRes, isLoading } = useAppMovilEnlaceQr(isOpen);
  const qrData = qrRes?.success ? qrRes.data : null;

  const { data: qrDataUrl } = useQuery({
    queryKey: ['app-movil', 'qr-svg-dataurl', qrData?.qrPayload],
    queryFn: () =>
      QRCode.toDataURL(qrData!.qrPayload, {
        width: 220,
        margin: 1,
        color: {
          dark: '#141515',
          light: '#ffffff',
        },
      }),
    enabled: Boolean(qrData?.qrPayload),
  });

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!qrData?.downloadUrl) return;
    await navigator.clipboard.writeText(qrData.downloadUrl);
    showToast.success('Enlace de descarga copiado');
  };

  const versionNombre = apkStatus?.version_nombre ?? qrData?.version.version_nombre ?? '1.0.0';
  const tamanoBytes = apkStatus?.tamano_bytes ?? qrData?.version.tamano_bytes ?? 0;
  const sha256 = apkStatus?.sha256 ?? qrData?.version.sha256 ?? '—';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" hideHeader={true}>
      <div className="flex flex-col max-h-[88vh]">
        {/* Cabecera directa */}
        <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-b border-[#edebe9] dark:border-[#2f3130] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#eff6fc] dark:bg-[#002e5a]/50 border border-[#c7e0f4] dark:border-[#004883] flex items-center justify-center text-[#0078d4]">
              <QrCode className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
              Instalar Arkora Móvil v{versionNombre} en Android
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

        {/* Contenido 2 columnas cero scroll */}
        <div className="p-4 bg-[#faf9f8] dark:bg-[#141515] grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          {/* Columna QR */}
          <div className="md:col-span-5 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col items-center justify-center gap-2">
            {isLoading || !qrDataUrl ? (
              <div className="w-48 h-48 rounded-[6px] bg-[#f3f2f1] dark:bg-[#252726] animate-pulse" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Código QR Arkora Móvil v${versionNombre}`}
                className="w-48 h-48 rounded-[4px] border border-[#edebe9]"
              />
            )}
            <Badge variant="info">Escanear con celular en la misma red Wi-Fi</Badge>
          </div>

          {/* Columna Datos de Integridad y Enlace LAN */}
          <div className="md:col-span-7 bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] rounded-[6px] p-3 flex flex-col justify-between space-y-2.5">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase text-[#605e5c] dark:text-[#a19f9d]">
                Instalador Integrado del Sistema
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#141515] border border-[#edebe9] dark:border-[#2f3130]">
                  <div className="text-[10px] uppercase text-[#605e5c] dark:text-[#a19f9d]">
                    Versión Android
                  </div>
                  <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    v{versionNombre}
                  </div>
                </div>
                <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#141515] border border-[#edebe9] dark:border-[#2f3130]">
                  <div className="text-[10px] uppercase text-[#605e5c] dark:text-[#a19f9d]">
                    Tamaño del APK
                  </div>
                  <div className="font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
                    {tamanoBytes > 0
                      ? `${(tamanoBytes / (1024 * 1024)).toFixed(2)} MB`
                      : 'Compilando...'}
                  </div>
                </div>
              </div>

              <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#141515] border border-[#edebe9] dark:border-[#2f3130] space-y-0.5">
                <div className="flex items-center gap-1 text-[10px] uppercase text-[#107c10] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Huella de Integridad SHA-256</span>
                </div>
                <div className="font-mono text-[11px] text-[#1a1c1c] dark:text-[#f1f0ef] break-all leading-snug">
                  {sha256}
                </div>
              </div>

              <div className="p-2 rounded-[4px] bg-[#faf9f8] dark:bg-[#141515] border border-[#edebe9] dark:border-[#2f3130] space-y-0.5">
                <div className="text-[10px] uppercase text-[#605e5c] dark:text-[#a19f9d]">
                  Enlace de Instalación en Red Local
                </div>
                <div className="font-mono text-[11px] text-[#0078d4] break-all leading-snug">
                  {qrData?.downloadUrl ?? 'Generando enlace...'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie depurado sin botón Cancelar */}
        <div className="bg-white dark:bg-[#1f2120] px-5 py-3 border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!qrData?.downloadUrl}
            onClick={handleCopy}
            leftIcon={<Copy className="w-3.5 h-3.5" />}
          >
            Copiar Enlace
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              window.location.href = appMovilFrontendService.getDirectApkDownloadUrl();
            }}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Descargar APK
          </Button>
        </div>
      </div>
    </Modal>
  );
}
