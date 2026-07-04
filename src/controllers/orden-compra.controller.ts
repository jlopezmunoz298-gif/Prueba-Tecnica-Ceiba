import { Request, Response } from "express";
import ordenCompraService from "../services/orden-compra.service";

class OrdenCompraController {
  async crear(req: Request, res: Response) {
    const orden = await ordenCompraService.crearManual(req.body);

    res.status(201).json(orden);
  }

  async crearDesdeAlerta(req: Request, res: Response) {
    const alertaId = Number(req.params.alertaId);

    const orden = await ordenCompraService.crearDesdeAlerta(alertaId, req.body.cantidad);

    res.status(201).json(orden);
  }

  async findAll(req: Request, res: Response) {
    const ordenes = await ordenCompraService.findAll();

    res.json(ordenes);
  }

  async findById(req: Request, res: Response) {
    const id = Number(req.params.id);

    const orden = await ordenCompraService.findById(id);

    res.json(orden);
  }

  async aprobar(req: Request, res: Response) {
    const orden = await ordenCompraService.aprobar(Number(req.params.id));

    res.json(orden);
  }

  async rechazar(req: Request, res: Response) {
    const orden = await ordenCompraService.rechazar(Number(req.params.id), req.body.motivo);

    res.json(orden);
  }

  async recibir(req: Request, res: Response) {
    const orden = await ordenCompraService.recibir(Number(req.params.id));

    res.json(orden);
  }
}

export default new OrdenCompraController();
