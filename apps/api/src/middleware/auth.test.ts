import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { ApiHttpError } from "../errors.js";
import { authMiddleware } from "./auth.js";

const SECRET = "test-secret";

function runMiddleware(authorization?: string): {
  req: Partial<Request>;
  next: NextFunction;
  error: unknown;
} {
  let error: unknown;
  const next = vi.fn((err?: unknown) => {
    error = err;
  }) as unknown as NextFunction;
  const req = {
    headers: authorization ? { authorization } : {},
  } as Partial<Request>;
  authMiddleware(SECRET)(req as Request, {} as Response, next);
  return { req, next, error };
}

describe("authMiddleware", () => {
  it("accepts a valid signed JWT and attaches the user id from sub", () => {
    const token = jwt.sign({ sub: "user-123" }, SECRET, { algorithm: "HS256" });
    const { req, next, error } = runMiddleware(`Bearer ${token}`);
    expect(error).toBeUndefined();
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ id: "user-123" });
  });

  it("rejects a missing Authorization header with 401", () => {
    const { error } = runMiddleware(undefined);
    expect(error).toBeInstanceOf(ApiHttpError);
    expect((error as ApiHttpError).status).toBe(401);
  });

  it("rejects a non-Bearer Authorization header with 401", () => {
    const { error } = runMiddleware("Basic abc");
    expect((error as ApiHttpError).status).toBe(401);
  });

  it("rejects a token with an invalid signature with 401", () => {
    const token = jwt.sign({ sub: "user-123" }, "wrong-secret", {
      algorithm: "HS256",
    });
    const { error, req } = runMiddleware(`Bearer ${token}`);
    expect((error as ApiHttpError).status).toBe(401);
    expect(req.user).toBeUndefined();
  });

  it("rejects a valid token that has no subject with 401", () => {
    const token = jwt.sign({ foo: "bar" }, SECRET, { algorithm: "HS256" });
    const { error } = runMiddleware(`Bearer ${token}`);
    expect((error as ApiHttpError).status).toBe(401);
    expect((error as ApiHttpError).message).toMatch(/subject/i);
  });
});
