import { Alerta, EstadoAlerta, EstadoOrden, OrdenCompra, Product, TipoAlerta } from "@prisma/client";
import ordenCompraRepository from "../../src/repositories/orden-compra.repository";
import productService from "../../src/services/product.service";
import alertaService from "../../src/services/alerta.service";
import inventarioService from "../../src/services/inventario.service";
import ordenCompraService from "../../src/services/orden-compra.service";
import BadRequestError from "../../src/errors/BadRequestError";
import NotFoundError from "../../src/errors/NotFoundError";

jest.mock("../../src/repositories/orden-compra.repository");
jest.mock("../../src/services/product.service");
jest.mock("../../src/services/alerta.service");
jest.mock("../../src/services/inventario.service");

const mockedRepository = ordenCompraRepository as jest.Mocked<typeof ordenCompraRepository>;
const mockedProductService = productService as jest.Mocked<typeof productService>;
const mockedAlertaService = alertaService as jest.Mocked<typeof alertaService>;
const mockedInventarioService = inventarioService as jest.Mocked<typeof inventarioService>;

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

function buildAlerta(overrides: Partial<Alerta> = {}): Alerta {
  return {
    id: 1,
    productId: 1,
    tipo: TipoAlerta.STOCK_BAJO,
    estado: EstadoAlerta.ACTIVA,
    createdAt: new Date(),
    resolvedAt: null,
    ...overrides,
  };
}

function buildOrden(overrides: Partial<OrdenCompra> = {}): OrdenCompra {
  return {
    id: 1,
    productId: 1,
    proveedor: "Proveedor Test",
    cantidad: 10,
    estado: EstadoOrden.PENDIENTE,
    alertaId: null,
    motivoRechazo: null,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("OrdenCompraService.crearManual", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rechaza una cantidad menor a 2x el stock minimo", async () => {
    mockedProductService.findById.mockResolvedValue(buildProduct({ stockMinimo: 10 }));

    await expect(
      ordenCompraService.crearManual({ productId: 1, cantidad: 15 }),
    ).rejects.toThrow(BadRequestError);

    expect(mockedRepository.create).not.toHaveBeenCalled();
  });

  it("crea la orden con el proveedor tomado del producto", async () => {
    const product = buildProduct({ stockMinimo: 10, proveedor: "Distribuidora Andina" });
    mockedProductService.findById.mockResolvedValue(product);
    mockedRepository.create.mockResolvedValue(buildOrden());

    await ordenCompraService.crearManual({ productId: 1, cantidad: 20 });

    expect(mockedRepository.create).toHaveBeenCalledWith({
      productId: product.id,
      proveedor: product.proveedor,
      cantidad: 20,
    });
  });
});

describe("OrdenCompraService.crearDesdeAlerta", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("propaga NotFoundError si la alerta no existe", async () => {
    mockedAlertaService.findById.mockRejectedValue(new NotFoundError("Alerta no encontrada."));

    await expect(ordenCompraService.crearDesdeAlerta(99, 100)).rejects.toThrow(NotFoundError);
  });

  it("rechaza si la alerta no esta activa", async () => {
    mockedAlertaService.findById.mockResolvedValue(buildAlerta({ estado: EstadoAlerta.RESUELTA }));

    await expect(ordenCompraService.crearDesdeAlerta(1, 100)).rejects.toThrow(BadRequestError);

    expect(mockedRepository.create).not.toHaveBeenCalled();
  });

  it("crea la orden con el alertaId asociado", async () => {
    const alerta = buildAlerta();
    const product = buildProduct({ stockMinimo: 10 });
    mockedAlertaService.findById.mockResolvedValue(alerta);
    mockedProductService.findById.mockResolvedValue(product);
    mockedRepository.create.mockResolvedValue(buildOrden({ alertaId: alerta.id }));

    await ordenCompraService.crearDesdeAlerta(alerta.id, 20);

    expect(mockedRepository.create).toHaveBeenCalledWith({
      productId: product.id,
      proveedor: product.proveedor,
      cantidad: 20,
      alertaId: alerta.id,
    });
  });
});

describe("OrdenCompraService.findAll", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("delega en el repositorio", async () => {
    const ordenes = [buildOrden()];
    mockedRepository.findAll.mockResolvedValue(ordenes);

    await expect(ordenCompraService.findAll()).resolves.toBe(ordenes);
  });
});

describe("OrdenCompraService.findById", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("lanza NotFoundError si la orden no existe", async () => {
    mockedRepository.findById.mockResolvedValue(null);

    await expect(ordenCompraService.findById(1)).rejects.toThrow(NotFoundError);
  });
});

describe("OrdenCompraService.aprobar", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("aprueba una orden pendiente", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.PENDIENTE }));
    mockedRepository.aprobar.mockResolvedValue(buildOrden({ estado: EstadoOrden.APROBADA }));

    await ordenCompraService.aprobar(1);

    expect(mockedRepository.aprobar).toHaveBeenCalledWith(1);
  });

  it("rechaza aprobar una orden que no esta pendiente", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.APROBADA }));

    await expect(ordenCompraService.aprobar(1)).rejects.toThrow(BadRequestError);

    expect(mockedRepository.aprobar).not.toHaveBeenCalled();
  });
});

describe("OrdenCompraService.rechazar", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rechaza una orden pendiente con motivo valido", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.PENDIENTE }));
    mockedRepository.rechazar.mockResolvedValue(
      buildOrden({ estado: EstadoOrden.RECHAZADA, motivoRechazo: "Proveedor sin stock disponible" }),
    );

    await ordenCompraService.rechazar(1, "Proveedor sin stock disponible");

    expect(mockedRepository.rechazar).toHaveBeenCalledWith(1, "Proveedor sin stock disponible");
  });

  it("rechaza si el motivo tiene menos de 10 caracteres", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.PENDIENTE }));

    await expect(ordenCompraService.rechazar(1, "corto")).rejects.toThrow(BadRequestError);

    expect(mockedRepository.rechazar).not.toHaveBeenCalled();
  });

  it("rechaza si la orden no esta pendiente", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.RECIBIDA }));

    await expect(
      ordenCompraService.rechazar(1, "Motivo con longitud suficiente"),
    ).rejects.toThrow(BadRequestError);

    expect(mockedRepository.rechazar).not.toHaveBeenCalled();
  });
});

describe("OrdenCompraService.recibir", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("incrementa el stock via inventarioService y marca la orden como recibida", async () => {
    const orden = buildOrden({ id: 5, productId: 2, cantidad: 40, estado: EstadoOrden.APROBADA });
    mockedRepository.findById.mockResolvedValue(orden);
    mockedRepository.marcarRecibida.mockResolvedValue(buildOrden({ estado: EstadoOrden.RECIBIDA }));

    await ordenCompraService.recibir(5);

    expect(mockedInventarioService.registrarEntrada).toHaveBeenCalledWith({
      productId: 2,
      cantidad: 40,
      motivo: "Recepcion de orden de compra #5",
    });
    expect(mockedRepository.marcarRecibida).toHaveBeenCalledWith(5);
  });

  it("rechaza recibir una orden que no esta aprobada", async () => {
    mockedRepository.findById.mockResolvedValue(buildOrden({ estado: EstadoOrden.PENDIENTE }));

    await expect(ordenCompraService.recibir(1)).rejects.toThrow(BadRequestError);

    expect(mockedInventarioService.registrarEntrada).not.toHaveBeenCalled();
    expect(mockedRepository.marcarRecibida).not.toHaveBeenCalled();
  });
});
