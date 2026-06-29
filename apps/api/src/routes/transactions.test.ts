import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import type { Express } from "express";
import {
  createTestApp,
  createTestDb,
  testToken,
  type TestContext,
} from "../db/testHarness.js";
import type { Db } from "../db/index.js";

let ctx: TestContext;
let app: Express;
const userId = randomUUID();
const auth = () => `Bearer ${testToken(userId)}`;

beforeEach(async () => {
  ctx = await createTestDb();
  app = createTestApp(ctx.db);
});
afterEach(async () => {
  await ctx.close();
});

const validBody = {
  type: "expense",
  amount: 100_000,
  categoryId: null,
  date: "2026-08-10",
  note: "groceries",
};

describe("transactions API", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/transactions");
    expect(res.status).toBe(401);
  });

  it("create → list(range) → update → delete round-trip", async () => {
    const created = await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send(validBody);
    expect(created.status).toBe(201);
    const id = created.body.id;

    const listed = await request(app)
      .get("/api/transactions?from=2026-08-01&to=2026-08-31")
      .set("Authorization", auth());
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);

    const patched = await request(app)
      .patch(`/api/transactions/${id}`)
      .set("Authorization", auth())
      .send({ amount: 120_000 });
    expect(patched.status).toBe(200);
    expect(patched.body.amount).toBe(120_000);

    const deleted = await request(app)
      .delete(`/api/transactions/${id}`)
      .set("Authorization", auth());
    expect(deleted.status).toBe(204);
  });

  it("rejects a float amount with 400", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send({ ...validBody, amount: 100.5 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  it("rejects a PATCH with a float amount with 400", async () => {
    const created = await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send(validBody);
    const res = await request(app)
      .patch(`/api/transactions/${created.body.id}`)
      .set("Authorization", auth())
      .send({ amount: 1.5 });
    expect(res.status).toBe(400);
  });

  it("returns 404 when updating an unknown id", async () => {
    const res = await request(app)
      .patch(`/api/transactions/${randomUUID()}`)
      .set("Authorization", auth())
      .send({ amount: 5000 });
    expect(res.status).toBe(404);
  });

  it("returns 404 when deleting an unknown id", async () => {
    const res = await request(app)
      .delete(`/api/transactions/${randomUUID()}`)
      .set("Authorization", auth());
    expect(res.status).toBe(404);
  });

  it("forwards repository errors to the error handler as 500", async () => {
    const failing: Db = { query: () => Promise.reject(new Error("db down")) };
    const failApp = createTestApp(failing);
    const res = await request(failApp)
      .get("/api/transactions")
      .set("Authorization", auth());
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe("internal_error");
  });

  it("does not return another user's transactions", async () => {
    await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send(validBody);
    const otherUser = `Bearer ${testToken(randomUUID())}`;
    const res = await request(app)
      .get("/api/transactions")
      .set("Authorization", otherUser);
    expect(res.body).toHaveLength(0);
  });
});
