import { Request, Response } from "express";
import asyncHandler from "../../src/utils/asyncHandler";

describe("asyncHandler", () => {
  it("llama a la funcion envuelta con req, res y next", async () => {
    const fn = jest.fn().mockResolvedValue(undefined);
    const req = {} as Request;
    const res = {} as Response;
    const next = jest.fn();

    await asyncHandler(fn)(req, res, next);

    expect(fn).toHaveBeenCalledWith(req, res, next);
    expect(next).not.toHaveBeenCalled();
  });

  it("pasa el error a next() cuando la funcion envuelta rechaza", async () => {
    const error = new Error("fallo");
    const fn = jest.fn().mockRejectedValue(error);
    const req = {} as Request;
    const res = {} as Response;
    const next = jest.fn();

    await asyncHandler(fn)(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
