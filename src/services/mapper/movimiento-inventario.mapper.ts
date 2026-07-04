import { Prisma } from "@prisma/client";
import { ICreateMovimientoInventario } from "../dto/create-movimiento.model";

export class MovimientoInventarioMapper {

    static toCreateInput(dto: ICreateMovimientoInventario): Prisma.MovimientoInventarioUncheckedCreateInput  {

        return {

            productId: dto.productId,

            tipo: dto.tipo,

            cantidad: dto.cantidad,

            motivo: dto.motivo
        };

    }

}