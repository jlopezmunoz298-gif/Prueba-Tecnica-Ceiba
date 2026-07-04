import { MovimientoInventario } from "@prisma/client";
import { ICreateMovimientoInventario } from "./dto/create-movimiento.model";
import movimientoInventarioRepository from "../repositories/movimiento-inventario.repository";
import NotFoundError from "../errors/NotFoundError";

class MovimientoInventarioService {
  async create(
    movimiento: ICreateMovimientoInventario,
  ): Promise<MovimientoInventario> {
    return movimientoInventarioRepository.create(movimiento);
  }

  async findByProductId(productId: number): Promise<MovimientoInventario[]> {
    const movimientos =
      await movimientoInventarioRepository.findByProductId(productId);

    if (!movimientos || movimientos.length == 0) {
      throw new NotFoundError("No existe historial para este producto.");
    }

    return movimientos;
  }
}

export default new MovimientoInventarioService();
