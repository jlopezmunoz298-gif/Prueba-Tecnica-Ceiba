import { Prisma } from "@prisma/client";
import { ICreateProduct } from "../dto/create-product.model";

export class ProductMapper {

    static toCreateInput(dto: ICreateProduct): Prisma.ProductCreateInput {

        return {

            nombre: dto.nombre.trim(),

            sku: dto.sku.trim().toUpperCase(),

            categoria: dto.categoria,

            precio: dto.precio,

            stock: dto.stock ?? 0,

            stockMinimo: dto.stockMinimo,

            proveedor: dto.proveedor.trim()

        };

    }

}