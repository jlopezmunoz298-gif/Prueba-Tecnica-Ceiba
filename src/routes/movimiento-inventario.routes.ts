import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import movimientoInventarioController from "../controllers/movimiento-inventario.controller";

const router = Router();

router.get("/:productId", asyncHandler(movimientoInventarioController.findByProductId));

export default router;