// src/backend/services/bitacora.service.ts
// Lógica de negocio para Bitácora Técnica y Movimientos Internos
// Skill: api-design-principles, typescript-pro

import { bitacoraRepository } from '@/backend/repositories/bitacora.repository';
import type { CreateBitacoraInput, UpdateBitacoraInput } from '@/backend/validators/bitacora.validator';
import type { TipoEventoBitacora, EstadoBitacora } from '@prisma/client';

export class BitacoraService {
  async getEventos(params: {
    page: number;
    pageSize: number;
    search?: string;
    tipo_evento?: TipoEventoBitacora;
    estado?: EstadoBitacora;
    equipo_id?: number;
    tecnico_id?: number;
  }) {
    return bitacoraRepository.findAll(params);
  }

  async getEventoById(id: number) {
    return bitacoraRepository.findById(id);
  }

  async createEvento(data: CreateBitacoraInput, registradoPorId: number) {
    return bitacoraRepository.create({
      ...data,
      registrado_por_id: registradoPorId,
    });
  }

  async updateEvento(id: number, data: UpdateBitacoraInput) {
    return bitacoraRepository.update(id, data);
  }

  async deleteEvento(id: number) {
    return bitacoraRepository.delete(id);
  }

  async getMetrics() {
    return bitacoraRepository.getMetrics();
  }
}

export const bitacoraService = new BitacoraService();
