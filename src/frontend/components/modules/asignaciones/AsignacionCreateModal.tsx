// src/frontend/components/modules/asignaciones/AsignacionCreateModal.tsx
// Modal de creación de nueva asignación de equipos TI (Cumple Regla 2 de AGENTS.md)
// Skill: react-modernization

'use client';

import { AsignacionModal } from './AsignacionModal';

export interface AsignacionCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AsignacionCreateModal({ isOpen, onClose }: AsignacionCreateModalProps) {
  return <AsignacionModal isOpen={isOpen} onClose={onClose} defaultEquipo={null} />;
}
