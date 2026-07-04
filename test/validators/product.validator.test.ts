import { validarCreateProduct } from "../../src/validators/product.validator";
import { ICreateProduct } from "../../src/services/dto/create-product.model";
import BadRequestError from "../../src/errors/BadRequestError";

function buildProduct(overrides: Partial<ICreateProduct> = {}): ICreateProduct {
  return {
    nombre: "Producto Valido",
    sku: "ABC-123",
    categoria: "Bebidas",
    precio: 100,
    stock: 10,
    stockMinimo: 5,
    proveedor: "Proveedor Test",
    ...overrides,
  };
}

describe("validarCreateProduct", () => {
  it("no lanza error con un producto valido", () => {
    expect(() => validarCreateProduct(buildProduct())).not.toThrow();
  });

  it("acepta stock en 0 (RF-01: mayor o igual a 0, inicia en 0)", () => {
    expect(() => validarCreateProduct(buildProduct({ stock: 0 }))).not.toThrow();
  });

  it("rechaza stock negativo", () => {
    expect(() => validarCreateProduct(buildProduct({ stock: -1 }))).toThrow(BadRequestError);
  });

  it("rechaza nombre con menos de 3 caracteres", () => {
    expect(() => validarCreateProduct(buildProduct({ nombre: "ab" }))).toThrow(BadRequestError);
  });

  it("rechaza nombre con mas de 100 caracteres", () => {
    expect(() => validarCreateProduct(buildProduct({ nombre: "a".repeat(101) }))).toThrow(BadRequestError);
  });

  it("rechaza un SKU con formato invalido", () => {
    expect(() => validarCreateProduct(buildProduct({ sku: "12345" }))).toThrow(BadRequestError);
  });

  it("acepta un SKU con formato valido", () => {
    expect(() => validarCreateProduct(buildProduct({ sku: "LAC-001" }))).not.toThrow();
  });

  it("rechaza categoria vacia", () => {
    expect(() => validarCreateProduct(buildProduct({ categoria: "" }))).toThrow(BadRequestError);
  });

  it("rechaza precio en 0", () => {
    expect(() => validarCreateProduct(buildProduct({ precio: 0 }))).toThrow(BadRequestError);
  });

  it("rechaza precio negativo", () => {
    expect(() => validarCreateProduct(buildProduct({ precio: -10 }))).toThrow(BadRequestError);
  });

  it("rechaza stockMinimo en 0 (debe ser mayor a 0)", () => {
    expect(() => validarCreateProduct(buildProduct({ stockMinimo: 0 }))).toThrow(BadRequestError);
  });

  it("rechaza stockMinimo negativo", () => {
    expect(() => validarCreateProduct(buildProduct({ stockMinimo: -5 }))).toThrow(BadRequestError);
  });

  it("rechaza proveedor vacio", () => {
    expect(() => validarCreateProduct(buildProduct({ proveedor: "" }))).toThrow(BadRequestError);
  });
});
