import BadRequestError from "../errors/BadRequestError";
import { ICreateProduct } from "../services/dto/create-product.model";


export function validarCreateProduct(product: ICreateProduct) {

    if (!product.nombre || product.nombre.length < 3 || product.nombre.length > 100) {
        throw new BadRequestError("El nombre debe tener entre 3 y 100 letras.");
    }

    if (!/^[A-Za-z]{3,10}-[0-9]{3,10}$/.test(product.sku)) {
        throw new BadRequestError("SKU invalido.");
    }

    if(!product.categoria){
        throw new BadRequestError("La categoria es obligatoria.");
    }

    if(!product.precio || product.precio <= 0){
        throw new BadRequestError("El precio es obligatorio y debe ser mayor a 0.");
    }

    if(product.stock === undefined || product.stock === null || product.stock < 0){
        throw new BadRequestError("El stock es obligatorio y debe ser mayor o igual a 0.");
    }

    if(!product.stockMinimo || product.stockMinimo <= 0){
        throw new BadRequestError("El stock minimo es obligatorio y debe ser mayor a 0.");
    }

    if(!product.proveedor){
        throw new BadRequestError("El proveedor es obligatorio.");
    }
}