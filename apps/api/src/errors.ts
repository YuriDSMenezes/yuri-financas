/**
 * Error model and the consistent `{ error: { code, message } }` envelope used by
 * every endpoint (see TechSpec "Implementation Design").
 */

import type { ErrorRequestHandler } from "express";
import type { ApiError } from "@pft/shared";

/** An HTTP error carrying the status code and a machine-readable code. */
export class ApiHttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

export const badRequest = (message: string, code = "bad_request"): ApiHttpError =>
  new ApiHttpError(400, code, message);

export const unauthorized = (message = "unauthorized"): ApiHttpError =>
  new ApiHttpError(401, "unauthorized", message);

export const notFound = (message = "resource not found"): ApiHttpError =>
  new ApiHttpError(404, "not_found", message);

/** Render any error as the standard API envelope. */
export function toErrorEnvelope(err: unknown): ApiError {
  if (err instanceof ApiHttpError) {
    return { error: { code: err.code, message: err.message } };
  }
  return { error: { code: "internal_error", message: "internal server error" } };
}

/** Express terminal error handler: maps errors to the envelope + status. */
export function errorHandler(): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    const status = err instanceof ApiHttpError ? err.status : 500;
    res.status(status).json(toErrorEnvelope(err));
  };
}
