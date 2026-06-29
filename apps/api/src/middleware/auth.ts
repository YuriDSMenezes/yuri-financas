/**
 * Supabase JWT verification middleware (ADR-002). Every `/api` request must
 * carry a valid `Authorization: Bearer <jwt>`; the token is verified (HS256)
 * against the configured Supabase JWT secret and the user id (`sub`) is attached
 * to the request.
 */

import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { unauthorized } from "../errors.js";

export interface AuthedUser {
  id: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export function authMiddleware(secret: string): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      next(unauthorized("missing bearer token"));
      return;
    }
    const token = header.slice("Bearer ".length);
    try {
      const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
      const sub = typeof payload === "string" ? undefined : payload.sub;
      if (!sub || typeof sub !== "string") {
        next(unauthorized("token missing subject"));
        return;
      }
      req.user = { id: sub };
      next();
    } catch {
      next(unauthorized("invalid token"));
    }
  };
}
