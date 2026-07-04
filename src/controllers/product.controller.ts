import { Request, Response } from "express";
import productService from "../services/product.service";
import { IProductFilters } from "../services/dto/product-filters.model";

class ProductController {
  async create(req: Request, res: Response) {
    const product = await productService.create(req.body);

    res.status(201).json(product);
  }

  async findAll(req: Request, res: Response) {
    const filters: IProductFilters = {
      categoria: req.query.categoria as string | undefined,
      proveedor: req.query.proveedor as string | undefined,
      alertaActiva: req.query.alertaActiva === "true" ? true : undefined,
      stockMin: req.query.stockMin !== undefined ? Number(req.query.stockMin) : undefined,
      stockMax: req.query.stockMax !== undefined ? Number(req.query.stockMax) : undefined,
    };

    const products = await productService.findAll(filters);

    res.json(products);
  }

  async findById(req: Request, res: Response) {
    const id = Number(req.params.id);

    const product = await productService.findById(id);

    res.json(product);
  }
}

export default new ProductController();
