import prisma from "../prisma/prisma";
import { EstadoOrden, OrdenCompra, Prisma } from "@prisma/client";

class OrdenCompraRepository {
  async create(data: Prisma.OrdenCompraUncheckedCreateInput): Promise<OrdenCompra> {
    return prisma.ordenCompra.create({ data });
  }

  async findAll(): Promise<OrdenCompra[]> {
    return prisma.ordenCompra.findMany();
  }

  async findById(id: number): Promise<OrdenCompra | null> {
    return prisma.ordenCompra.findUnique({
      where: { id },
    });
  }

  async aprobar(id: number): Promise<OrdenCompra> {
    return prisma.ordenCompra.update({
      where: { id },
      data: { estado: EstadoOrden.APROBADA },
    });
  }

  async rechazar(id: number, motivo: string): Promise<OrdenCompra> {
    return prisma.ordenCompra.update({
      where: { id },
      data: { estado: EstadoOrden.RECHAZADA, motivoRechazo: motivo },
    });
  }

  async marcarRecibida(id: number): Promise<OrdenCompra> {
    return prisma.ordenCompra.update({
      where: { id },
      data: { estado: EstadoOrden.RECIBIDA },
    });
  }
}

export default new OrdenCompraRepository();
