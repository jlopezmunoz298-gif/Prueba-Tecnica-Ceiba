import { Alerta, EstadoAlerta, Product } from "@prisma/client";
import alertaRepository from "../repositories/alerta.repository";
import BadRequestError from "../errors/BadRequestError";
import NotFoundError from "../errors/NotFoundError";

class AlertaService {
  async findById(id: number): Promise<Alerta> {
    const alerta = await alertaRepository.findById(id);

    if (!alerta) {
      throw new NotFoundError("Alerta no encontrada.");
    }

    return alerta;
  }

  async evaluarStock(product: Product): Promise<void> {
    const alertaActiva = await alertaRepository.findActivaByProductId(product.id);

    if (product.stock <= product.stockMinimo) {
      if (!alertaActiva) {
        await alertaRepository.create(product.id);
      }
      return;
    }

    if (alertaActiva) {
      await alertaRepository.resolver(alertaActiva.id);
    }
  }

  async findAll(estado?: string): Promise<Alerta[]> {
    if (estado && !Object.values(EstadoAlerta).includes(estado as EstadoAlerta)) {
      throw new BadRequestError("Estado de alerta invalido.");
    }

    return alertaRepository.findAll(estado as EstadoAlerta | undefined);
  }
}

export default new AlertaService();
