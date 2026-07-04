import { Request, Response } from "express";
import movimientoInventarioService from "../services/movimiento-inventario.service";

class MovimientoInventarioController {
    async findByProductId(req: Request, res: Response) {
        const product = await movimientoInventarioService.findByProductId(Number(req.params.productId));

        res.json(product);
      }
}

export default new MovimientoInventarioController();