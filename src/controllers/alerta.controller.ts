import { Request, Response } from "express";
import alertaService from "../services/alerta.service";

class AlertaController {
  async findAll(req: Request, res: Response) {
    const estado = req.query.estado as string | undefined;

    const alertas = await alertaService.findAll(estado);

    res.json(alertas);
  }
}

export default new AlertaController();
