import { Product } from "@prisma/client";
import productRepository from "../repositories/product.repository";
import BadRequestError from "../errors/BadRequestError";
import NotFoundError from "../errors/NotFoundError";
import { validarCreateProduct } from "../validators/product.validator";
import { ICreateProduct } from "./dto/create-product.model";
import { IProductFilters } from "./dto/product-filters.model";

class ProductService {

    async create(product: ICreateProduct): Promise<Product> {

        validarCreateProduct(product);

        const existing = await productRepository.findBySku(product.sku);

        if (existing) {
            throw new BadRequestError("Ya existe un producto con este SKU.");
        }

        return productRepository.create(product);
    }

    async findAll(filters?: IProductFilters): Promise<Product[]> {

        this.validarRangoStock(filters?.stockMin, filters?.stockMax);

        return productRepository.findAll(filters);
    }

    async findById(id: number): Promise<Product> {

        const product = await productRepository.findById(id);

        if (!product) {
            throw new NotFoundError("Producto no encontrado.");
        }

        return product;
    }

    async incrementarStock(idProducto: number, cantidad: number): Promise<Product> {
        return productRepository.incrementarStock(idProducto, cantidad);
    }

    async disminuirStock(idProducto: number, cantidad: number): Promise<Product> {
        return productRepository.disminuirStock(idProducto, cantidad);
    }

    private validarRangoStock(stockMin?: number, stockMax?: number): void {

        if (stockMin !== undefined && (isNaN(stockMin) || stockMin < 0)) {
            throw new BadRequestError("stockMin debe ser un numero mayor o igual a 0.");
        }

        if (stockMax !== undefined && (isNaN(stockMax) || stockMax < 0)) {
            throw new BadRequestError("stockMax debe ser un numero mayor o igual a 0.");
        }

        if (stockMin !== undefined && stockMax !== undefined && stockMin > stockMax) {
            throw new BadRequestError("stockMin no puede ser mayor que stockMax.");
        }
    }
}

export default new ProductService();