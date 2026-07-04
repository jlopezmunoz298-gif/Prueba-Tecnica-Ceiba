import prisma from "../prisma/prisma";
import { MovimientoInventario } from "@prisma/client";
import { ICreateMovimientoInventario } from "../services/dto/create-movimiento.model";
import { MovimientoInventarioMapper } from "../services/mapper/movimiento-inventario.mapper";

class MovimientoInventarioRepository {
  async create(movimiento: ICreateMovimientoInventario): Promise<MovimientoInventario> {
    return prisma.movimientoInventario.create({
      data: MovimientoInventarioMapper.toCreateInput(movimiento),
    });
  }

  async findByProductId(productId: number): Promise<MovimientoInventario[]> {
    return prisma.movimientoInventario.findMany({
      where: { productId },
    });
  }
}

export default new MovimientoInventarioRepository();
