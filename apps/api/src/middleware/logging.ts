/**
 * Structured request logging (see TechSpec "Monitoring and Observability").
 * Emits one JSON line per request on completion with requestId, route, status,
 * and durationMs. The sink is injectable so tests can capture entries.
 */

import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export interface LogEntry {
  requestId: string;
  route: string;
  method: string;
  status: number;
  durationMs: number;
}

export type Logger = (entry: LogEntry) => void;

export const consoleLogger: Logger = (entry) => {
  console.log(JSON.stringify(entry));
};

export function requestLogger(log: Logger = consoleLogger): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();
    const start = Date.now();
    req.requestId = requestId;
    res.on("finish", () => {
      log({
        requestId,
        route: req.originalUrl,
        method: req.method,
        status: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}
