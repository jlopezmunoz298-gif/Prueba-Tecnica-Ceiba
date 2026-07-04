import { Request, Response } from "express";
import inventarioService from "../services/inventario.service";
import { IRegistrarMovimientoInventario } from "../services/dto/create-movimiento.model";

class InventarioController {
  async registrarEntrada(req: Request, res: Response) {
    const movimiento: IRegistrarMovimientoInventario = {
      ...req.body,
      productId: Number(req.params.productId),
    };

    const product = await inventarioService.registrarEntrada(movimiento);

    res.status(201).json(product);
  }

  async registrarSalida(req: Request, res: Response) {
    const movimiento: IRegistrarMovimientoInventario = {
      ...req.body,
      productId: Number(req.params.productId),
    };

    const product = await inventarioService.registrarSalida(movimiento);

    res.status(201).json(product);
  }
}

export default new InventarioController();
