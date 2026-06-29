/**
 * Express application factory. Wires JSON parsing, structured logging, an
 * unauthenticated health check, the JWT-protected `/api` router, and the
 * terminal error handler. The HTTP server bootstrap lives in `server.ts`.
 */

import express, { type Express } from "express";
import type { Config } from "./config.js";
import type { Db } from "./db/index.js";
import { errorHandler } from "./errors.js";
import { authMiddleware } from "./middleware/auth.js";
import { corsMiddleware } from "./middleware/cors.js";
import { requestLogger, type Logger } from "./middleware/logging.js";
import { createApiRouter } from "./routes/index.js";

export interface AppOptions {
  logger?: Logger;
  db?: Db;
}

export function createApp(config: Config, options: AppOptions = {}): Express {
  const app = express();

  app.use(corsMiddleware(config.allowedOrigins));
  app.use(express.json());
  app.use(
    options.logger ? requestLogger(options.logger) : requestLogger(),
  );

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(
    "/api",
    authMiddleware(config.supabaseJwtSecret),
    createApiRouter(options.db ? { db: options.db } : {}),
  );

  app.use(errorHandler());

  return app;
}
