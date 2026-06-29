import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "./app.js";
import type { Config } from "./config.js";
import type { LogEntry } from "./middleware/logging.js";

const config: Config = {
  port: 0,
  supabaseJwtSecret: "test-secret",
  allowedOrigins: ["https://app.example.com"],
};

function tokenFor(sub: string): string {
  return jwt.sign({ sub }, config.supabaseJwtSecret, { algorithm: "HS256" });
}

describe("API app", () => {
  it("serves the health check without authentication", async () => {
    const app = createApp(config);
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("rejects a protected /api route without a token (401 envelope)", async () => {
    const app = createApp(config);
    const res = await request(app).get("/api/me");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: "unauthorized", message: "missing bearer token" },
    });
  });

  it("serves a protected /api route with a valid token (200)", async () => {
    const app = createApp(config);
    const res = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${tokenFor("user-9")}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: "user-9" } });
  });

  it("rejects a tampered token on /api with 401", async () => {
    const badToken = jwt.sign({ sub: "user-9" }, "other-secret", {
      algorithm: "HS256",
    });
    const app = createApp(config);
    const res = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${badToken}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthorized");
  });

  it("sets CORS headers for the configured allowed origin", async () => {
    const app = createApp(config);
    const res = await request(app)
      .get("/health")
      .set("Origin", "https://app.example.com");
    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://app.example.com",
    );
  });

  it("emits a structured log entry per request", async () => {
    const entries: LogEntry[] = [];
    const app = createApp(config, { logger: (e) => entries.push(e) });
    await request(app).get("/health");
    expect(entries).toHaveLength(1);
    const entry = entries[0]!;
    expect(entry.route).toBe("/health");
    expect(entry.status).toBe(200);
    expect(typeof entry.requestId).toBe("string");
    expect(typeof entry.durationMs).toBe("number");
  });
});
