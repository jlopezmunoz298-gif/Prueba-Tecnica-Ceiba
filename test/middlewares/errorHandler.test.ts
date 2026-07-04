import { Request, Response } from "express";
import errorHandler from "../../src/middlewares/errorHandler";
import BadRequestError from "../../src/errors/BadRequestError";
import NotFoundError from "../../src/errors/NotFoundError";

function buildResponse(): Response {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("errorHandler", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("responde con el statusCode y mensaje de un BadRequestError", () => {
    const res = buildResponse();
    const err = new BadRequestError("Datos invalidos.");

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Datos invalidos." });
  });

  it("responde con el statusCode y mensaje de un NotFoundError", () => {
    const res = buildResponse();
    const err = new NotFoundError("Recurso no encontrado.");

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Recurso no encontrado." });
  });

  it("responde 500 con mensaje generico para errores no controlados", () => {
    const res = buildResponse();
    const err = new Error("Fallo inesperado");

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Internal server error." });
    expect(consoleErrorSpy).toHaveBeenCalledWith(err);
  });
});
