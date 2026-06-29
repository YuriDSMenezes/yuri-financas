import { describe, expect, it } from "vitest";
import request from "supertest";
import express from "express";
import { corsMiddleware } from "./cors.js";

function appWith(origins: string[]) {
  const app = express();
  app.use(corsMiddleware(origins));
  app.get("/ping", (_req, res) => res.json({ ok: true }));
  return app;
}

describe("corsMiddleware", () => {
  const allowed = ["https://app.example.com"];

  it("allows a listed origin with CORS headers", async () => {
    const res = await request(appWith(allowed))
      .get("/ping")
      .set("Origin", "https://app.example.com");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://app.example.com",
    );
  });

  it("does not set CORS headers for an unlisted origin", async () => {
    const res = await request(appWith(allowed))
      .get("/ping")
      .set("Origin", "https://evil.example.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("answers a preflight OPTIONS request with 204 and allow headers", async () => {
    const res = await request(appWith(allowed))
      .options("/ping")
      .set("Origin", "https://app.example.com");
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
    expect(res.headers["access-control-allow-headers"]).toContain(
      "Authorization",
    );
  });
});
