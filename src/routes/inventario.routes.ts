import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import inventarioController from "../controllers/inventario.controller";

const router = Router();

router.post("/:productId/entrada", asyncHandler(inventarioController.registrarEntrada));

router.post("/:productId/salida", asyncHandler(inventarioController.registrarSalida));

export default router;