import { EstadoAlerta, Product, TipoAlerta } from "@prisma/client";
import alertaRepository from "../../src/repositories/alerta.repository";
import alertaService from "../../src/services/alerta.service";
import BadRequestError from "../../src/errors/BadRequestError";
import NotFoundError from "../../src/errors/NotFoundError";

jest.mock("../../src/repositories/alerta.repository");

const mockedRepository = alertaRepository as jest.Mocked<typeof alertaRepository>;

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

function buildAlerta() {
  return {
    id: 1,
    productId: 1,
    tipo: TipoAlerta.STOCK_BAJO,
    estado: EstadoAlerta.ACTIVA,
    createdAt: new Date(),
    resolvedAt: null as Date | null,
  };
}

describe("AlertaService.findById", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("lanza NotFoundError si la alerta no existe", async () => {
    mockedRepository.findById.mockResolvedValue(null);

    await expect(alertaService.findById(99)).rejects.toThrow(NotFoundError);
  });

  it("retorna la alerta cuando existe", async () => {
    const alerta = buildAlerta();
    mockedRepository.findById.mockResolvedValue(alerta);

    await expect(alertaService.findById(1)).resolves.toBe(alerta);
  });
});

describe("AlertaService.evaluarStock", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("crea una alerta cuando el stock baja al minimo y no hay alerta activa", async () => {
    const product = buildProduct({ stock: 5, stockMinimo: 5 });
    mockedRepository.findActivaByProductId.mockResolvedValue(null);

    await alertaService.evaluarStock(product);

    expect(mockedRepository.create).toHaveBeenCalledWith(product.id);
  });

  it("no duplica la alerta si ya existe una activa para el producto", async () => {
    const product = buildProduct({ stock: 2, stockMinimo: 5 });
    mockedRepository.findActivaByProductId.mockResolvedValue(buildAlerta());

    await alertaService.evaluarStock(product);

    expect(mockedRepository.create).not.toHaveBeenCalled();
  });

  it("resuelve la alerta activa cuando el stock sube por encima del minimo", async () => {
    const product = buildProduct({ stock: 10, stockMinimo: 5 });
    const alertaActiva = buildAlerta();
    mockedRepository.findActivaByProductId.mockResolvedValue(alertaActiva);

    await alertaService.evaluarStock(product);

    expect(mockedRepository.resolver).toHaveBeenCalledWith(alertaActiva.id);
  });

  it("no hace nada si el stock esta por encima del minimo y no hay alerta activa", async () => {
    const product = buildProduct({ stock: 10, stockMinimo: 5 });
    mockedRepository.findActivaByProductId.mockResolvedValue(null);

    await alertaService.evaluarStock(product);

    expect(mockedRepository.create).not.toHaveBeenCalled();
    expect(mockedRepository.resolver).not.toHaveBeenCalled();
  });
});

describe("AlertaService.findAll", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("lanza BadRequestError si el estado no es valido", async () => {
    await expect(alertaService.findAll("INVALIDO")).rejects.toThrow(BadRequestError);
  });

  it("delega en el repositorio con un estado valido", async () => {
    mockedRepository.findAll.mockResolvedValue([]);

    await alertaService.findAll("ACTIVA");

    expect(mockedRepository.findAll).toHaveBeenCalledWith("ACTIVA");
  });

  it("delega en el repositorio sin filtro cuando no se pasa estado", async () => {
    mockedRepository.findAll.mockResolvedValue([]);

    await alertaService.findAll();

    expect(mockedRepository.findAll).toHaveBeenCalledWith(undefined);
  });
});
