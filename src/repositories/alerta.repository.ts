import prisma from "../prisma/prisma";
import { Alerta, EstadoAlerta } from "@prisma/client";

class AlertaRepository {
  async create(productId: number): Promise<Alerta> {
    return prisma.alerta.create({
      data: { productId },
    });
  }

  async findById(id: number): Promise<Alerta | null> {
    return prisma.alerta.findUnique({
      where: { id },
    });
  }

  async findActivaByProductId(productId: number): Promise<Alerta | null> {
    return prisma.alerta.findFirst({
      where: { productId, estado: EstadoAlerta.ACTIVA },
    });
  }

  async resolver(id: number): Promise<Alerta> {
    return prisma.alerta.update({
      where: { id },
      data: {
        estado: EstadoAlerta.RESUELTA,
        resolvedAt: new Date(),
      },
    });
  }

  async findAll(estado?: EstadoAlerta): Promise<Alerta[]> {
    return prisma.alerta.findMany({
      where: estado ? { estado } : undefined,
    });
  }
}

export default new AlertaRepository();
