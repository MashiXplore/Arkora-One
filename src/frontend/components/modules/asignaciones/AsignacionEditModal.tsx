// src/frontend/components/modules/asignaciones/AsignacionEditModal.tsx
// Modal de edición, reasignación o devolución de custodia de equipos TI (Cumple Regla 2 de AGENTS.md)
// Skill: react-modernization

'use client';

import { AsignacionModal } from './AsignacionModal';
import type { EquipoWithRelations } from '@/types/equipo.types';

export interface AsignacionEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipo: EquipoWithRelations | null;
}

export function AsignacionEditModal({ isOpen, onClose, equipo }: AsignacionEditModalProps) {
  return <AsignacionModal isOpen={isOpen} onClose={onClose} defaultEquipo={equipo} />;
}
