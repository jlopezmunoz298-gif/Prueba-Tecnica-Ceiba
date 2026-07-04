import { Product, TipoMovimiento } from "@prisma/client";
import productService from "./product.service";
import BadRequestError from "../errors/BadRequestError";
import movimientoInventarioService from "./movimiento-inventario.service";
import alertaService from "./alerta.service";
import { ICreateMovimientoInventario, IRegistrarMovimientoInventario } from "./dto/create-movimiento.model";

class InventarioService {
  async registrarEntrada(
    movimiento: IRegistrarMovimientoInventario,
  ): Promise<Product> {
    this.validarCantidad(movimiento.cantidad);

    await productService.findById(movimiento.productId);

    const product = await productService.incrementarStock(
      movimiento.productId,
      movimiento.cantidad,
    );

    await movimientoInventarioService.create({
      ...movimiento,
      tipo: TipoMovimiento.ENTRY,
    });

    await alertaService.evaluarStock(product);

    return product;
  }

  async registrarSalida(
    movimiento: IRegistrarMovimientoInventario,
  ): Promise<Product> {
    this.validarCantidad(movimiento.cantidad);

    const product = await productService.findById(movimiento.productId);

    if (movimiento.cantidad > product.stock) {
      throw new BadRequestError(
        "La cantidad a disminuir es mayor que el stock actual.",
      );
    }

    const result = await productService.disminuirStock(
      movimiento.productId,
      movimiento.cantidad,
    );

    await movimientoInventarioService.create({
      ...movimiento,
      tipo: TipoMovimiento.EXIT,
    });

    await alertaService.evaluarStock(result);

    return result;
  }

  private validarCantidad(cantidad: number): void {
    if (cantidad <= 0) {
      throw new BadRequestError("La cantidad debe ser mayor que cero.");
    }
  }
}

export default new InventarioService();
