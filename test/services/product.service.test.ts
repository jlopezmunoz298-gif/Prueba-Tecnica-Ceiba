import { Product } from "@prisma/client";
import productRepository from "../../src/repositories/product.repository";
import productService from "../../src/services/product.service";
import BadRequestError from "../../src/errors/BadRequestError";
import NotFoundError from "../../src/errors/NotFoundError";
import { ICreateProduct } from "../../src/services/dto/create-product.model";

jest.mock("../../src/repositories/product.repository");

const mockedRepository = productRepository as jest.Mocked<typeof productRepository>;

function buildCreateDto(overrides: Partial<ICreateProduct> = {}): ICreateProduct {
  return {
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

describe("ProductService.findAll", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("delega en el repositorio sin filtros", async () => {
    mockedRepository.findAll.mockResolvedValue([]);

    await productService.findAll();

    expect(mockedRepository.findAll).toHaveBeenCalledWith(undefined);
  });

  it("rechaza si stockMin es mayor que stockMax", async () => {
    await expect(
      productService.findAll({ stockMin: 50, stockMax: 10 }),
    ).rejects.toThrow(BadRequestError);

    expect(mockedRepository.findAll).not.toHaveBeenCalled();
  });

  it("rechaza si stockMin no es un numero valido", async () => {
    await expect(
      productService.findAll({ stockMin: NaN }),
    ).rejects.toThrow(BadRequestError);
  });

  it("rechaza si stockMax es negativo", async () => {
    await expect(
      productService.findAll({ stockMax: -5 }),
    ).rejects.toThrow(BadRequestError);
  });

  it("delega en el repositorio con filtros validos", async () => {
    mockedRepository.findAll.mockResolvedValue([]);

    const filters = {
      categoria: "Snacks",
      proveedor: "SnacksCorp",
      alertaActiva: true,
      stockMin: 10,
      stockMax: 100,
    };

    await productService.findAll(filters);

    expect(mockedRepository.findAll).toHaveBeenCalledWith(filters);
  });
});

describe("ProductService.create", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rechaza datos invalidos antes de consultar el repositorio", async () => {
    await expect(
      productService.create(buildCreateDto({ nombre: "ab" })),
    ).rejects.toThrow(BadRequestError);

    expect(mockedRepository.findBySku).not.toHaveBeenCalled();
    expect(mockedRepository.create).not.toHaveBeenCalled();
  });

  it("rechaza si ya existe un producto con el mismo SKU", async () => {
    mockedRepository.findBySku.mockResolvedValue(buildProduct());

    await expect(productService.create(buildCreateDto())).rejects.toThrow(BadRequestError);

    expect(mockedRepository.create).not.toHaveBeenCalled();
  });

  it("crea el producto cuando los datos son validos y el SKU esta disponible", async () => {
    mockedRepository.findBySku.mockResolvedValue(null);
    const dto = buildCreateDto();
    mockedRepository.create.mockResolvedValue(buildProduct());

    await productService.create(dto);

    expect(mockedRepository.create).toHaveBeenCalledWith(dto);
  });
});

describe("ProductService.findById", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("lanza NotFoundError si el producto no existe", async () => {
    mockedRepository.findById.mockResolvedValue(null);

    await expect(productService.findById(99)).rejects.toThrow(NotFoundError);
  });

  it("retorna el producto cuando existe", async () => {
    const product = buildProduct();
    mockedRepository.findById.mockResolvedValue(product);

    await expect(productService.findById(1)).resolves.toBe(product);
  });
});

describe("ProductService.incrementarStock / disminuirStock", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("delega el incremento de stock en el repositorio", async () => {
    mockedRepository.incrementarStock.mockResolvedValue(buildProduct({ stock: 15 }));

    await productService.incrementarStock(1, 5);

    expect(mockedRepository.incrementarStock).toHaveBeenCalledWith(1, 5);
  });

  it("delega la disminucion de stock en el repositorio", async () => {
    mockedRepository.disminuirStock.mockResolvedValue(buildProduct({ stock: 5 }));

    await productService.disminuirStock(1, 5);

    expect(mockedRepository.disminuirStock).toHaveBeenCalledWith(1, 5);
  });
});
