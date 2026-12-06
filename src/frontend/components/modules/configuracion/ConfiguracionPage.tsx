// src/frontend/components/modules/configuracion/ConfiguracionPage.tsx
// Módulo de Configuración del Sistema dividido en carpetas independientes:
// Seccion 1: Firmas de Documentos (Órdenes de Servicio, Informes Técnicos, Actas de Asignación)
// Seccion 2: Membrete Institucional (Datos de la institución y logo)
// Seccion 3: Mi Perfil de Usuario (Fotografía, datos personales y seguridad)
// Skill: react-modernization

'use client';

import { useState } from 'react';
import { Breadcrumbs, Button, showToast } from '@/frontend/components/ui';
import { useConfig } from '@/frontend/hooks/useConfig';
import { FirmasOrdenesTab } from './FirmasOrdenesTab';
import { FirmasInformesTab } from './FirmasInformesTab';
import { FirmasAsignacionesTab } from './FirmasAsignacionesTab';
import { InstitucionTab } from './InstitucionTab';
import { PerfilUsuarioTab } from './PerfilUsuarioTab';
import {
  FolderPen,
  Building2,
  UserCheck2,
  ShieldCheck,
  FileCheck2,
  FileText,
  RotateCcw,
} from 'lucide-react';

export function ConfiguracionPage() {
  // Carpeta principal activa: 'firmas' | 'institucion' | 'perfil'
  const [activeFolder, setActiveFolder] = useState<'firmas' | 'institucion' | 'perfil'>('firmas');

  // Subcarpeta / pestaña activa dentro de la carpeta 'firmas'
  const [subTabFirmas, setSubTabFirmas] = useState<'ordenes' | 'informes' | 'asignaciones'>('ordenes');

  const {
    config,
    updateFirmasOrdenes,
    updateFirmasInformes,
    updateFirmasAsignaciones,
    updateInstitucion,
    updateConfig,
    resetToDefault,
  } = useConfig();

  const handleReset = () => {
    resetToDefault();
    showToast.success('Valores de configuración restaurados a su estado predeterminado.');
  };

  return (
    <div className="space-y-3">
      {/* Fila superior compacta: Breadcrumbs + Acción de Reset */}
      <div className="flex flex-row items-center justify-between gap-4">
        <Breadcrumbs
          items={[
            { label: 'Ajustes del Sistema' },
            {
              label:
                activeFolder === 'firmas'
                  ? 'Carpeta: Firmas de Documentos'
                  : activeFolder === 'institucion'
                  ? 'Carpeta: Membrete Institucional'
                  : 'Carpeta: Mi Perfil de Usuario',
            },
          ]}
        />

        <div className="flex items-center gap-2">
          {activeFolder !== 'perfil' && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleReset}
              title="Restaurar parámetros por defecto"
            >
              Restaurar Predeterminados
            </Button>
          )}
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* CARPETAS PRINCIPALES DE CONFIGURACIÓN (NIVEL 1)                       */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
        <Button
          type="button"
          variant={activeFolder === 'firmas' ? 'outline' : 'ghost'}
          size="sm"
          leftIcon={<FolderPen className="w-4 h-4 text-blue-500" />}
          onClick={() => setActiveFolder('firmas')}
          className={`w-full justify-center py-2 px-3 rounded-lg font-semibold text-xs ${
            activeFolder === 'firmas'
              ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Carpeta: Firmas de Documentos
        </Button>

        <Button
          type="button"
          variant={activeFolder === 'institucion' ? 'outline' : 'ghost'}
          size="sm"
          leftIcon={<Building2 className="w-4 h-4 text-emerald-500" />}
          onClick={() => setActiveFolder('institucion')}
          className={`w-full justify-center py-2 px-3 rounded-lg font-semibold text-xs ${
            activeFolder === 'institucion'
              ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Carpeta: Membrete Institucional
        </Button>

        <Button
          type="button"
          variant={activeFolder === 'perfil' ? 'outline' : 'ghost'}
          size="sm"
          leftIcon={<UserCheck2 className="w-4 h-4 text-purple-500" />}
          onClick={() => setActiveFolder('perfil')}
          className={`w-full justify-center py-2 px-3 rounded-lg font-semibold text-xs ${
            activeFolder === 'perfil'
              ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Carpeta: Mi Perfil de Usuario
        </Button>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* CONTENIDO DE CARPETA: FIRMAS DE DOCUMENTOS                           */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {activeFolder === 'firmas' && (
        <div className="space-y-3">
          {/* Subpestañas exclusivas para Firmas */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200/80 dark:border-slate-800 max-w-fit">
            <Button
              type="button"
              variant={subTabFirmas === 'ordenes' ? 'primary' : 'ghost'}
              size="sm"
              leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
              onClick={() => setSubTabFirmas('ordenes')}
              className="py-1 px-3 h-7 text-xs"
            >
              Órdenes de Servicio
            </Button>

            <Button
              type="button"
              variant={subTabFirmas === 'informes' ? 'primary' : 'ghost'}
              size="sm"
              leftIcon={<FileCheck2 className="w-3.5 h-3.5" />}
              onClick={() => setSubTabFirmas('informes')}
              className="py-1 px-3 h-7 text-xs"
            >
              Informes Técnicos
            </Button>

            <Button
              type="button"
              variant={subTabFirmas === 'asignaciones' ? 'primary' : 'ghost'}
              size="sm"
              leftIcon={<FileText className="w-3.5 h-3.5" />}
              onClick={() => setSubTabFirmas('asignaciones')}
              className="py-1 px-3 h-7 text-xs"
            >
              Actas de Asignación
            </Button>
          </div>

          {/* Subpestaña activa */}
          {subTabFirmas === 'ordenes' && (
            <FirmasOrdenesTab
              initialFirmas={config.firmasOrdenes}
              onSave={(firmas) => updateFirmasOrdenes(firmas)}
            />
          )}

          {subTabFirmas === 'informes' && (
            <FirmasInformesTab
              initialFirmas={config.firmasInformes}
              onSave={(firmas) => updateFirmasInformes(firmas)}
            />
          )}

          {subTabFirmas === 'asignaciones' && (
            <FirmasAsignacionesTab
              initialFirmas={config.firmasAsignaciones}
              onSave={(firmas) => updateFirmasAsignaciones(firmas)}
            />
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* CONTENIDO DE CARPETA: MEMBRETE INSTITUCIONAL                         */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {activeFolder === 'institucion' && (
        <InstitucionTab
          initialInstitucion={config.institucion}
          onSave={(inst) => updateInstitucion(inst)}
        />
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* CONTENIDO DE CARPETA: MI PERFIL DE USUARIO                           */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {activeFolder === 'perfil' && <PerfilUsuarioTab />}
    </div>
  );
}
