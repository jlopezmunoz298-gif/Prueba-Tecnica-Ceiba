import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ordenCompraController from "../controllers/orden-compra.controller";

const router = Router();

router.get("/", asyncHandler(ordenCompraController.findAll));

router.get("/:id", asyncHandler(ordenCompraController.findById));

router.post("/", asyncHandler(ordenCompraController.crear));

router.post("/desde-alerta/:alertaId", asyncHandler(ordenCompraController.crearDesdeAlerta));

router.post("/:id/aprobar", asyncHandler(ordenCompraController.aprobar));

router.post("/:id/rechazar", asyncHandler(ordenCompraController.rechazar));

router.post("/:id/recibir", asyncHandler(ordenCompraController.recibir));

export default router;
