import { MovimientoInventario, TipoMovimiento } from "@prisma/client";
import movimientoInventarioRepository from "../../src/repositories/movimiento-inventario.repository";
import movimientoInventarioService from "../../src/services/movimiento-inventario.service";
import NotFoundError from "../../src/errors/NotFoundError";
import { ICreateMovimientoInventario } from "../../src/services/dto/create-movimiento.model";

jest.mock("../../src/repositories/movimiento-inventario.repository");

const mockedRepository = movimientoInventarioRepository as jest.Mocked<typeof movimientoInventarioRepository>;

function buildMovimiento(overrides: Partial<MovimientoInventario> = {}): MovimientoInventario {
  return {
    id: 1,
    productId: 1,
    tipo: TipoMovimiento.ENTRY,
    cantidad: 10,
    motivo: "reposicion",
    createdAt: new Date(),
    ...overrides,
  };
}

describe("MovimientoInventarioService.create", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("delega la creacion en el repositorio", async () => {
    const dto: ICreateMovimientoInventario = {
      productId: 1,
      tipo: TipoMovimiento.EXIT,
      cantidad: 5,
      motivo: "venta",
    };
    mockedRepository.create.mockResolvedValue(buildMovimiento(dto));

    await movimientoInventarioService.create(dto);

    expect(mockedRepository.create).toHaveBeenCalledWith(dto);
  });
});

describe("MovimientoInventarioService.findByProductId", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("lanza NotFoundError si no existe historial para el producto", async () => {
    mockedRepository.findByProductId.mockResolvedValue([]);

    await expect(movimientoInventarioService.findByProductId(1)).rejects.toThrow(NotFoundError);
  });

  it("retorna el historial cuando existen movimientos", async () => {
    const movimientos = [buildMovimiento()];
    mockedRepository.findByProductId.mockResolvedValue(movimientos);

    await expect(movimientoInventarioService.findByProductId(1)).resolves.toBe(movimientos);
  });
});
