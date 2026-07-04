import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import alertaController from "../controllers/alerta.controller";

const router = Router();

router.get("/", asyncHandler(alertaController.findAll));

export default router;
