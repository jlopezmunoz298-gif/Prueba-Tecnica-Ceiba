import { OrdenCompra, EstadoAlerta, EstadoOrden } from "@prisma/client";
import ordenCompraRepository from "../repositories/orden-compra.repository";
import productService from "./product.service";
import alertaService from "./alerta.service";
import inventarioService from "./inventario.service";
import BadRequestError from "../errors/BadRequestError";
import NotFoundError from "../errors/NotFoundError";
import { ICrearOrdenManual } from "./dto/create-orden-compra.model";

class OrdenCompraService {
  async crearManual(dto: ICrearOrdenManual): Promise<OrdenCompra> {
    const product = await productService.findById(dto.productId);

    this.validarCantidad(dto.cantidad, product.stockMinimo);

    return ordenCompraRepository.create({
      productId: product.id,
      proveedor: product.proveedor,
      cantidad: dto.cantidad,
    });
  }

  async crearDesdeAlerta(alertaId: number, cantidad: number): Promise<OrdenCompra> {
    const alerta = await alertaService.findById(alertaId);

    if (alerta.estado !== EstadoAlerta.ACTIVA) {
      throw new BadRequestError("Solo se puede generar una orden desde una alerta activa.");
    }

    const product = await productService.findById(alerta.productId);

    this.validarCantidad(cantidad, product.stockMinimo);

    return ordenCompraRepository.create({
      productId: product.id,
      proveedor: product.proveedor,
      cantidad,
      alertaId: alerta.id,
    });
  }

  async findAll(): Promise<OrdenCompra[]> {
    return ordenCompraRepository.findAll();
  }

  async findById(id: number): Promise<OrdenCompra> {
    const orden = await ordenCompraRepository.findById(id);

    if (!orden) {
      throw new NotFoundError("Orden de compra no encontrada.");
    }

    return orden;
  }

  async aprobar(id: number): Promise<OrdenCompra> {
    const orden = await this.findById(id);

    if (orden.estado !== EstadoOrden.PENDIENTE) {
      throw new BadRequestError("Solo se pueden aprobar ordenes pendientes.");
    }

    return ordenCompraRepository.aprobar(id);
  }

  async rechazar(id: number, motivo: string): Promise<OrdenCompra> {
    const orden = await this.findById(id);

    if (orden.estado !== EstadoOrden.PENDIENTE) {
      throw new BadRequestError("Solo se pueden rechazar ordenes pendientes.");
    }

    this.validarMotivoRechazo(motivo);

    return ordenCompraRepository.rechazar(id, motivo);
  }

  async recibir(id: number): Promise<OrdenCompra> {
    const orden = await this.findById(id);

    if (orden.estado !== EstadoOrden.APROBADA) {
      throw new BadRequestError("Solo se pueden recibir ordenes aprobadas.");
    }

    await inventarioService.registrarEntrada({
      productId: orden.productId,
      cantidad: orden.cantidad,
      motivo: `Recepcion de orden de compra #${orden.id}`,
    });

    return ordenCompraRepository.marcarRecibida(id);
  }

  private validarCantidad(cantidad: number, stockMinimo: number): void {
    const cantidadMinima = stockMinimo * 2;

    if (cantidad < cantidadMinima) {
      throw new BadRequestError(
        `La cantidad de la orden debe ser de al menos ${cantidadMinima} unidades (2x el stock minimo).`,
      );
    }
  }

  private validarMotivoRechazo(motivo: string): void {
    if (!motivo || motivo.trim().length < 10) {
      throw new BadRequestError("El motivo de rechazo debe tener al menos 10 caracteres.");
    }
  }
}

export default new OrdenCompraService();
