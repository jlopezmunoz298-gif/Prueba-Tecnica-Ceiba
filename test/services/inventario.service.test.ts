import { Product } from "@prisma/client";
import productService from "../../src/services/product.service";
import movimientoInventarioService from "../../src/services/movimiento-inventario.service";
import alertaService from "../../src/services/alerta.service";
import inventarioService from "../../src/services/inventario.service";
import BadRequestError from "../../src/errors/BadRequestError";

jest.mock("../../src/services/product.service");
jest.mock("../../src/services/movimiento-inventario.service");
jest.mock("../../src/services/alerta.service");

const mockedProductService = productService as jest.Mocked<typeof productService>;
const mockedMovimientoService = movimientoInventarioService as jest.Mocked<typeof movimientoInventarioService>;
const mockedAlertaService = alertaService as jest.Mocked<typeof alertaService>;

function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    nombre: "Producto Test",
    sku: "ABC-123",
    categoria: "Bebidas",
    precio: 100,
    stock: 10,
    stockMinimo: 5,
    proveedor: "Proveedor Test",
    ...overrides,
  };
}

describe("InventarioService.registrarEntrada", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rechaza cantidades menores o iguales a cero", async () => {
    await expect(
      inventarioService.registrarEntrada({ productId: 1, cantidad: 0, motivo: "test" }),
    ).rejects.toThrow(BadRequestError);

    expect(mockedProductService.incrementarStock).not.toHaveBeenCalled();
  });

  it("incrementa el stock, registra el movimiento y evalua la alerta", async () => {
    const productoActualizado = buildProduct({ stock: 15 });
    mockedProductService.findById.mockResolvedValue(buildProduct());
    mockedProductService.incrementarStock.mockResolvedValue(productoActualizado);

    const result = await inventarioService.registrarEntrada({
      productId: 1,
      cantidad: 5,
      motivo: "reposicion",
    });

    expect(mockedProductService.incrementarStock).toHaveBeenCalledWith(1, 5);
    expect(mockedMovimientoService.create).toHaveBeenCalled();
    expect(mockedAlertaService.evaluarStock).toHaveBeenCalledWith(productoActualizado);
    expect(result).toBe(productoActualizado);
  });
});

describe("InventarioService.registrarSalida", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rechaza si la cantidad a disminuir es mayor que el stock actual", async () => {
    mockedProductService.findById.mockResolvedValue(buildProduct({ stock: 3 }));

    await expect(
      inventarioService.registrarSalida({ productId: 1, cantidad: 5, motivo: "venta" }),
    ).rejects.toThrow(BadRequestError);

    expect(mockedProductService.disminuirStock).not.toHaveBeenCalled();
  });

  it("disminuye el stock, registra el movimiento y evalua la alerta", async () => {
    const productoActualizado = buildProduct({ stock: 2, stockMinimo: 5 });
    mockedProductService.findById.mockResolvedValue(buildProduct({ stock: 10, stockMinimo: 5 }));
    mockedProductService.disminuirStock.mockResolvedValue(productoActualizado);

    const result = await inventarioService.registrarSalida({
      productId: 1,
      cantidad: 8,
      motivo: "venta",
    });

    expect(mockedProductService.disminuirStock).toHaveBeenCalledWith(1, 8);
    expect(mockedMovimientoService.create).toHaveBeenCalled();
    expect(mockedAlertaService.evaluarStock).toHaveBeenCalledWith(productoActualizado);
    expect(result).toBe(productoActualizado);
  });
});
