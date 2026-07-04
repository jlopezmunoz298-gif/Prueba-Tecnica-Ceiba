import { TipoMovimiento } from "@prisma/client";

export interface ICreateMovimientoInventario {

    productId: number;

    tipo: TipoMovimiento;

    cantidad: number;

    motivo: string;

}

export interface IRegistrarMovimientoInventario {

    productId: number;

    cantidad: number;

    motivo: string;

}