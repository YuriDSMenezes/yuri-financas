import { describe, expect, it } from "vitest";
import {
  ApiHttpError,
  badRequest,
  notFound,
  toErrorEnvelope,
  unauthorized,
} from "./errors.js";

describe("error helpers", () => {
  it("badRequest builds a 400 with a default code", () => {
    const err = badRequest("invalid amount");
    expect(err.status).toBe(400);
    expect(err.code).toBe("bad_request");
  });

  it("unauthorized builds a 401", () => {
    expect(unauthorized().status).toBe(401);
  });

  it("notFound builds a 404", () => {
    expect(notFound().status).toBe(404);
  });

  it("formats a 404 ApiHttpError as the { error: { code, message } } envelope", () => {
    const envelope = toErrorEnvelope(notFound("transaction not found"));
    expect(envelope).toEqual({
      error: { code: "not_found", message: "transaction not found" },
    });
  });

  it("formats an unknown error as a generic 500 envelope", () => {
    const envelope = toErrorEnvelope(new Error("boom"));
    expect(envelope).toEqual({
      error: { code: "internal_error", message: "internal server error" },
    });
  });

  it("preserves a custom code", () => {
    const err = new ApiHttpError(400, "float_amount", "amount must be integer");
    expect(toErrorEnvelope(err).error.code).toBe("float_amount");
  });
});
