import { ProductMapper } from "../../../src/services/mapper/product.mapper";
import { ICreateProduct } from "../../../src/services/dto/create-product.model";

describe("ProductMapper.toCreateInput", () => {
  it("recorta espacios en nombre y proveedor, y normaliza el SKU a mayusculas", () => {
    const dto: ICreateProduct = {
      nombre: "  Agua Mineral  ",
      sku: "  beb-001  ",
      categoria: "Bebidas",
      precio: 1500,
      stock: 50,
      stockMinimo: 20,
      proveedor: "  Distribuidora Andina  ",
    };

    const result = ProductMapper.toCreateInput(dto);

    expect(result.nombre).toBe("Agua Mineral");
    expect(result.sku).toBe("BEB-001");
    expect(result.proveedor).toBe("Distribuidora Andina");
  });

  it("usa el stock recibido cuando esta definido, incluyendo 0", () => {
    const dto: ICreateProduct = {
      nombre: "Producto",
      sku: "ABC-123",
      categoria: "Bebidas",
      precio: 100,
      stock: 0,
      stockMinimo: 10,
      proveedor: "Proveedor",
    };

    const result = ProductMapper.toCreateInput(dto);

    expect(result.stock).toBe(0);
  });

  it("mantiene categoria, precio y stockMinimo sin modificar", () => {
    const dto: ICreateProduct = {
      nombre: "Producto",
      sku: "ABC-123",
      categoria: "Snacks",
      precio: 250,
      stock: 5,
      stockMinimo: 10,
      proveedor: "Proveedor",
    };

    const result = ProductMapper.toCreateInput(dto);

    expect(result.categoria).toBe("Snacks");
    expect(result.precio).toBe(250);
    expect(result.stockMinimo).toBe(10);
  });
});
