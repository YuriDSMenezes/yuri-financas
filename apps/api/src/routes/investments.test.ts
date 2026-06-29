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

const validBalance = {
  name: "Tesouro Selic",
  balance: 1_500_000,
  asOfDate: "2026-06-28",
};

describe("investments API", () => {
  it("create → list → update → delete round-trip with integer centavos", async () => {
    const created = await request(app)
      .post("/api/investments")
      .set("Authorization", auth())
      .send(validBalance);
    expect(created.status).toBe(201);
    expect(created.body.balance).toBe(1_500_000);
    const id = created.body.id;

    const listed = await request(app).get("/api/investments").set("Authorization", auth());
    expect(listed.body).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/investments/${id}`)
      .set("Authorization", auth())
      .send({ balance: 1_750_000 });
    expect(updated.body.balance).toBe(1_750_000);

    const deleted = await request(app)
      .delete(`/api/investments/${id}`)
      .set("Authorization", auth());
    expect(deleted.status).toBe(204);
  });

  it("rejects a float balance with 400", async () => {
    const res = await request(app)
      .post("/api/investments")
      .set("Authorization", auth())
      .send({ ...validBalance, balance: 100.25 });
    expect(res.status).toBe(400);
  });

  it("returns 404 when updating an unknown balance", async () => {
    const res = await request(app)
      .patch(`/api/investments/${randomUUID()}`)
      .set("Authorization", auth())
      .send({ balance: 1 });
    expect(res.status).toBe(404);
  });

  it("returns 404 when deleting an unknown balance", async () => {
    const res = await request(app)
      .delete(`/api/investments/${randomUUID()}`)
      .set("Authorization", auth());
    expect(res.status).toBe(404);
  });
});
