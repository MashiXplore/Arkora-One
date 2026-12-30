// src/types/config.types.ts
// Tipos para configuración de firmas de órdenes, informes, actas de asignación y datos institucionales

export interface FirmaConfig {
  id: string;
  cargo: string; // Ej: "Funcionario Solicitante", "Técnico Asignado", "Jefatura TI"
  nombre?: string; // Nombre específico o predeterminado
  aclaracion: string; // Ej: "Firma y Sello", "Firma y C.I."
  dependencia?: string; // Ej: "Unidad de Soporte TI"
  leyenda?: string; // Ej: "Visto Bueno y Aprobación"
}

export interface InstitucionConfig {
  nombre: string;
  subtitulo: string;
  departamento: string;
  ciudad: string;
  sitioWeb?: string;
  telefono?: string;
  logoSistema?: string | null; // Logo del sistema Arkora TI
  logoInformes?: string | null; // Logo institucional Diaconía para PDF/informes
  usarLogoSistemaComoPrincipal?: boolean; // Check para activar como logo principal en sidebar, navbar y pestaña del navegador
}

export interface SystemConfig {
  firmasOrdenes: FirmaConfig[];
  firmasInformes: FirmaConfig[];
  firmasAsignaciones: FirmaConfig[];
  institucion: InstitucionConfig;
}

export const DEFAULT_CONFIG: SystemConfig = {
  firmasOrdenes: [
    {
      id: 'ord-1',
      cargo: 'Funcionario Solicitante',
      nombre: '',
      aclaracion: 'Firma y C.I. del Custodio',
    },
    {
      id: 'ord-2',
      cargo: 'Técnico Responsable',
      nombre: '',
      aclaracion: 'Unidad de Soporte TI',
    },
    {
      id: 'ord-3',
      cargo: 'Jefatura de Agencia / Operaciones',
      nombre: '',
      aclaracion: 'Visto Bueno de Entrega',
    },
  ],
  firmasInformes: [
    {
      id: 'inf-1',
      cargo: 'Técnico Evaluador',
      nombre: '',
      aclaracion: 'Firma y Sello Profesional',
    },
    {
      id: 'inf-2',
      cargo: 'Jefatura de Sistemas e Infraestructura',
      nombre: '',
      aclaracion: 'Visto Bueno y Aprobación',
    },
    {
      id: 'inf-3',
      cargo: 'Gerencia Administrativa y Operativa',
      nombre: '',
      aclaracion: 'Revisión y Conformidad',
    },
    {
      id: 'inf-4',
      cargo: 'Autorización de Compra / Auditoría',
      nombre: '',
      aclaracion: 'Firma de Autorización',
    },
  ],
  firmasAsignaciones: [
    {
      id: 'asig-1',
      cargo: 'Entrega Conforme (Soporte TI / Activos Fijos)',
      nombre: '',
      aclaracion: 'ENTREGA',
      dependencia: 'Departamento de Tecnologías de Información',
    },
    {
      id: 'asig-2',
      cargo: 'Recepción Conforme (Funcionario Custodio)',
      nombre: '',
      aclaracion: 'RECIBE',
      dependencia: 'Agencia / Área Operativa',
    },
    {
      id: 'asig-3',
      cargo: 'Visto Bueno (Jefatura TI / Activos Fijos)',
      nombre: '',
      aclaracion: 'AUTORIZA',
      dependencia: 'Jefatura de TI y Activos Fijos',
    },
    {
      id: 'asig-4',
      cargo: 'Administración y Finanzas',
      nombre: '',
      aclaracion: 'CONFORME',
      dependencia: 'Dirección Administrativa',
    },
  ],
  institucion: {
    nombre: 'Diaconía FRIF - IFD',
    subtitulo: 'Infraestructura y Soporte Técnico',
    departamento: 'Departamento de Tecnologías de Información y Comunicaciones',
    ciudad: 'Bolivia',
    sitioWeb: 'www.diaconia.org.bo',
    telefono: '',
    logoSistema: null,
    logoInformes: null,
    usarLogoSistemaComoPrincipal: true,
  },
};
