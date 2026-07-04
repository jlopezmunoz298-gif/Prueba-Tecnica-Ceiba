import { Router } from "express";
import productController from "../controllers/product.controller";
import asyncHandler from "../utils/asyncHandler";

const router = Router();

router.get("/", asyncHandler(productController.findAll));

router.get("/:id", asyncHandler(productController.findById));

router.post("/", asyncHandler(productController.create));

export default router;
