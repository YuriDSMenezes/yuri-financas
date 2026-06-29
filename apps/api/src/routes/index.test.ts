import { describe, expect, it } from "vitest";
import express from "express";
import request from "supertest";
import { errorHandler } from "../errors.js";
import { createApiRouter } from "./index.js";

describe("createApiRouter /me guard", () => {
  it("returns 401 when no authenticated user is present on the request", async () => {
    // Mount the router WITHOUT the auth middleware, so req.user is unset and the
    // defensive guard is exercised.
    const app = express();
    app.use("/api", createApiRouter());
    app.use(errorHandler());

    const res = await request(app).get("/api/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthorized");
  });
});
