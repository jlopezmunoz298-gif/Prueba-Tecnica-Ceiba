import prisma from "../prisma/prisma";
import { EstadoAlerta, Prisma, Product } from "@prisma/client";
import { ICreateProduct } from "../services/dto/create-product.model";
import { IProductFilters } from "../services/dto/product-filters.model";
import { ProductMapper } from "../services/mapper/product.mapper";

class ProductRepository {
  async create(product: ICreateProduct): Promise<Product> {
    return prisma.product.create({
      data: ProductMapper.toCreateInput(product),
    });
  }

  async findAll(filters?: IProductFilters): Promise<Product[]> {
    const where: Prisma.ProductWhereInput = {};

    if (filters?.categoria) {
      where.categoria = filters.categoria;
    }

    if (filters?.proveedor) {
      where.proveedor = filters.proveedor;
    }

    if (filters?.alertaActiva) {
      where.alertas = { some: { estado: EstadoAlerta.ACTIVA } };
    }

    if (filters?.stockMin !== undefined || filters?.stockMax !== undefined) {
      where.stock = {
        ...(filters.stockMin !== undefined && { gte: filters.stockMin }),
        ...(filters.stockMax !== undefined && { lte: filters.stockMax }),
      };
    }

    return prisma.product.findMany({ where });
  }

  async findById(id: number): Promise<Product | null> {
    return prisma.product.findUnique({
      where: { id },
    });
  }

  async findBySku(sku: string): Promise<Product | null> {
    return prisma.product.findUnique({
      where: { sku },
    });
  }

  async incrementarStock(id: number, cantidad: number): Promise<Product> {
    return prisma.product.update({
      where: { id },
      data: {
        stock: {
          increment: cantidad,
        },
      },
    });
  }

  async disminuirStock(id: number, cantidad: number): Promise<Product> {
    return prisma.product.update({
      where: { id },
      data: {
        stock: {
          decrement: cantidad,
        },
      },
    });
  }

  async delete(id: number): Promise<Product> {
    return prisma.product.delete({
      where: { id },
    });
  }
}

export default new ProductRepository();
