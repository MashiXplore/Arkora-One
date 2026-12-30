// src/frontend/components/modules/configuracion/InstitucionTab.tsx
// Pestaña para configurar los datos institucionales y logos de la plataforma e informes PDF
// Skill: react-modernization, modern-web-guidance-plugin

'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, Input, showToast } from '@/frontend/components/ui';
import {
  Building2,
  Save,
  Upload,
  Trash2,
  CheckCircle2,
  Sparkles,
  FileText,
  Laptop,
  Image as ImageIcon,
} from 'lucide-react';
import type { SystemConfig, InstitucionConfig } from '@/types/config.types';

export interface InstitucionTabProps {
  initialInstitucion: InstitucionConfig;
  onSave: (institucion: InstitucionConfig) => void;
}

export function InstitucionTab({ initialInstitucion, onSave }: InstitucionTabProps) {
  const [data, setData] = useState<InstitucionConfig>(initialInstitucion);
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);

  const logoSistemaInputRef = useRef<HTMLInputElement>(null);
  const logoInformesInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setData(initialInstitucion);
  }, [initialInstitucion]);

  // Función de optimización y compresión ligera de imágenes a Base64 (~15KB - 30KB)
  const processImageFile = (file: File, maxWidth = 300, maxHeight = 140): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('El archivo seleccionado no es una imagen válida'));
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error('La imagen original no debe exceder los 8MB'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          // Escalar proporcionalmente para mantener nitidez sin inflar el tamaño en almacenamiento
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);

            // Intentar WebP para transparencia + compresión ligera; fallback a PNG
            let dataUrl = '';
            try {
              dataUrl = canvas.toDataURL('image/webp', 0.88);
              if (!dataUrl.startsWith('data:image/webp')) {
                dataUrl = canvas.toDataURL('image/png');
              }
            } catch {
              dataUrl = canvas.toDataURL('image/png');
            }
            resolve(dataUrl);
          } else {
            resolve(event.target?.result as string);
          }
        };
        img.onerror = () => reject(new Error('Error al decodificar la imagen'));
      };
      reader.onerror = () => reject(new Error('Error al leer el archivo'));
      reader.readAsDataURL(file);
    });
  };

  const handleUploadLogoSistema = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingLogo(true);
      const base64 = await processImageFile(file, 240, 240);
      const updated: InstitucionConfig = {
        ...data,
        logoSistema: base64,
        usarLogoSistemaComoPrincipal: true,
      };
      setData(updated);
      onSave(updated);
      showToast.success('Logo de Arkora cargado y aplicado de inmediato al panel y favicon.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la imagen';
      showToast.error(msg);
    } finally {
      setIsProcessingLogo(false);
      if (logoSistemaInputRef.current) logoSistemaInputRef.current.value = '';
    }
  };

  const handleRemoveLogoSistema = () => {
    const updated: InstitucionConfig = {
      ...data,
      logoSistema: null,
    };
    setData(updated);
    onSave(updated);
    if (logoSistemaInputRef.current) logoSistemaInputRef.current.value = '';
    showToast.info('Logo de Arkora removido del panel.');
  };

  const handleUploadLogoInformes = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingLogo(true);
      const base64 = await processImageFile(file, 350, 140);
      const updated: InstitucionConfig = {
        ...data,
        logoInformes: base64,
      };
      setData(updated);
      onSave(updated);
      showToast.success('Logo institucional cargado y aplicado a las actas e informes PDF.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la imagen';
      showToast.error(msg);
    } finally {
      setIsProcessingLogo(false);
      if (logoInformesInputRef.current) logoInformesInputRef.current.value = '';
    }
  };

  const handleRemoveLogoInformes = () => {
    const updated: InstitucionConfig = {
      ...data,
      logoInformes: null,
    };
    setData(updated);
    onSave(updated);
    if (logoInformesInputRef.current) logoInformesInputRef.current.value = '';
    showToast.info('Logo institucional removido de informes.');
  };

  const handleTogglePrincipal = (checked: boolean) => {
    const updated: InstitucionConfig = {
      ...data,
      usarLogoSistemaComoPrincipal: checked,
    };
    setData(updated);
    onSave(updated);
    showToast.info(
      checked
        ? 'Logo de Arkora activado como principal en navegación y pestaña'
        : 'Logo principal desactivado'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(data);
    showToast.success('Configuración institucional y logos guardados correctamente');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-5 text-xs"
    >
      {/* Encabezado */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Membrete y Encabezado Institucional</span>
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Configura los logos oficiales para la plataforma y los encabezados de las Fichas de Orden, Actas e Informes Oficiales PDF.
        </p>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* SECCIÓN: SUBIDA Y GESTIÓN DE LOGOS (ARKORA SISTEMA + DIACONÍA INFORMES) */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* LOGO 1: SISTEMA ARKORA TI */}
        <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Logo del Sistema (Arkora TI)
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                Panel y Favicon
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Logo que identifica al sistema en la barra lateral, barra superior y pestaña del navegador.
            </p>
          </div>

          {/* Caja de Previsualización */}
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
              {data.logoSistema ? (
                <img
                  src={data.logoSistema}
                  alt="Logo Arkora"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-base flex items-center justify-center shadow-xs">
                    A
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  ref={logoSistemaInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleUploadLogoSistema}
                  className="hidden"
                  id="upload-logo-sistema"
                  disabled={isProcessingLogo}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => logoSistemaInputRef.current?.click()}
                  leftIcon={<Upload className="w-3 h-3" />}
                  disabled={isProcessingLogo}
                >
                  {data.logoSistema ? 'Cambiar Logo' : 'Subir Foto Logo'}
                </Button>

                {data.logoSistema && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleRemoveLogoSistema}
                    leftIcon={<Trash2 className="w-3 h-3" />}
                    title="Remover logo y volver al icono estándar"
                  >
                    Quitar
                  </Button>
                )}
              </div>
              <span className="text-[10px] text-slate-400 block">
                Formatos recomendados: PNG o SVG transparente (máx. 5MB)
              </span>
            </div>
          </div>

          {/* Check de Logo Principal */}
          <label className="flex items-start gap-2.5 p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-blue-200/80 dark:border-blue-900/50 cursor-pointer select-none transition-colors hover:border-blue-300">
            <input
              type="checkbox"
              checked={Boolean(data.usarLogoSistemaComoPrincipal)}
              onChange={(e) => handleTogglePrincipal(e.target.checked)}
              className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
            />
            <div className="flex-1 text-[11px] leading-tight">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Activar como Logo Principal en Panel y Pestaña del Navegador
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Sustituye el isotipo predeterminado en el Sidebar, Navbar y Favicon del navegador.
              </span>
            </div>
          </label>
        </div>

        {/* LOGO 2: INSTITUCIONAL DIACONÍA (PARA INFORMES Y DOCUMENTOS PDF) */}
        <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Logo Institucional (Diaconía / Informes PDF)
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                Membrete Oficial
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Logo que se imprime en las Actas de Asignación, Fichas de Servicio e Informes Técnicos.
            </p>
          </div>

          {/* Caja de Previsualización */}
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="w-20 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
              {data.logoInformes ? (
                <img
                  src={data.logoInformes}
                  alt="Logo Informes"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-center px-1">
                  <ImageIcon className="w-5 h-5 text-slate-400 mb-0.5" />
                  <span className="text-[9px] font-medium leading-none">Sin logo</span>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  ref={logoInformesInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleUploadLogoInformes}
                  className="hidden"
                  id="upload-logo-informes"
                  disabled={isProcessingLogo}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => logoInformesInputRef.current?.click()}
                  leftIcon={<Upload className="w-3 h-3" />}
                  disabled={isProcessingLogo}
                >
                  {data.logoInformes ? 'Cambiar Logo' : 'Subir Foto Logo'}
                </Button>

                {data.logoInformes && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleRemoveLogoInformes}
                    leftIcon={<Trash2 className="w-3 h-3" />}
                    title="Remover logo para informes"
                  >
                    Quitar
                  </Button>
                )}
              </div>
              <span className="text-[10px] text-slate-400 block">
                Se imprimirá con alta nitidez en documentos PDF (2x DPI)
              </span>
            </div>
          </div>

          {/* Nota de Membrete */}
          <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Visible en encabezados oficiales impresos y descargables</span>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* SECCIÓN: CAMPOS DE TEXTO DEL MEMBRETE INSTITUCIONAL                   */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div>
          <Input
            id="cfg-inst-nombre"
            label="Nombre de la Institución / Razón Social"
            value={data.nombre}
            onChange={(e) => setData({ ...data, nombre: e.target.value })}
            placeholder="Ej. Diaconía FRIF - IFD"
          />
        </div>

        <div>
          <Input
            id="cfg-inst-subtitulo"
            label="Subtítulo o Tipo de Entidad"
            value={data.subtitulo}
            onChange={(e) => setData({ ...data, subtitulo: e.target.value })}
            placeholder="Ej. Entidad Financiera de Desarrollo"
          />
        </div>

        <div>
          <Input
            id="cfg-inst-depto"
            label="Departamento o Unidad Responsable"
            value={data.departamento}
            onChange={(e) => setData({ ...data, departamento: e.target.value })}
            placeholder="Ej. Departamento de Tecnologías de Información"
          />
        </div>

        <div>
          <Input
            id="cfg-inst-ciudad"
            label="Sede / País"
            value={data.ciudad}
            onChange={(e) => setData({ ...data, ciudad: e.target.value })}
            placeholder="Bolivia"
          />
        </div>

        <div>
          <Input
            id="cfg-inst-sitioweb"
            label="Sitio Web Institucional"
            value={data.sitioWeb ?? ''}
            onChange={(e) => setData({ ...data, sitioWeb: e.target.value })}
            placeholder="www.diaconia.org.bo"
          />
        </div>

        <div>
          <Input
            id="cfg-inst-telefono"
            label="Teléfono Institucional"
            value={data.telefono ?? ''}
            onChange={(e) => setData({ ...data, telefono: e.target.value })}
            placeholder=""
          />
        </div>
      </div>

      {/* Botón Guardar Cambios */}
      <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
        <Button variant="primary" size="sm" type="submit" leftIcon={<Save className="w-3.5 h-3.5" />}>
          Guardar Cambios
        </Button>
      </div>
    </form>
  );
}
