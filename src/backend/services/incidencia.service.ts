// src/backend/services/incidencia.service.ts
// Lógica de negocio para Incidencias e Histórico Integral 360° de Equipos TI
// Skill: api-design-principles, typescript-pro

import { incidenciaRepository } from '@/backend/repositories/incidencia.repository';
import type {
  CreateIncidenciaInput,
  UpdateIncidenciaInput,
  EscalarIncidenciaInput,
} from '@/backend/validators/incidencia.validator';
import type {
  CategoriaIncidencia,
  SeveridadIncidencia,
  EstadoIncidencia,
} from '@prisma/client';

export class IncidenciaService {
  async getIncidencias(params: {
    page: number;
    pageSize: number;
    search?: string;
    estado?: EstadoIncidencia;
    severidad?: SeveridadIncidencia;
    categoria?: CategoriaIncidencia;
    equipo_id?: number;
    tecnico_id?: number;
  }) {
    return incidenciaRepository.findAll(params);
  }

  async getIncidenciaById(id: number) {
    return incidenciaRepository.findById(id);
  }

  async createIncidencia(data: CreateIncidenciaInput, reportadoPorId: number) {
    return incidenciaRepository.create({
      ...data,
      reportado_por_id: reportadoPorId,
    });
  }

  async updateIncidencia(id: number, data: UpdateIncidenciaInput) {
    return incidenciaRepository.update(id, data);
  }

  async deleteIncidencia(id: number) {
    return incidenciaRepository.delete(id);
  }

  async escalarAOrden(incidenciaId: number, payload: EscalarIncidenciaInput, userId: number) {
    return incidenciaRepository.escalarAOrden(incidenciaId, payload, userId);
  }

  async getMetrics() {
    return incidenciaRepository.getMetrics();
  }

  async getEquipoHistorial(equipoId: number) {
    return incidenciaRepository.getEquipoHistorialCompleto(equipoId);
  }
}

export const incidenciaService = new IncidenciaService();
