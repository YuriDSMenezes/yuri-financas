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

const validRule = {
  type: "income",
  amount: 800_000,
  categoryId: null,
  dayOfMonth: 5,
  startMonth: "2026-01",
  endMonth: null,
  active: true,
  note: "salary",
};

describe("recurring API", () => {
  it("requires authentication", async () => {
    expect((await request(app).get("/api/recurring")).status).toBe(401);
  });

  it("create → list → pause → delete round-trip", async () => {
    const created = await request(app)
      .post("/api/recurring")
      .set("Authorization", auth())
      .send(validRule);
    expect(created.status).toBe(201);
    const id = created.body.id;

    const listed = await request(app).get("/api/recurring").set("Authorization", auth());
    expect(listed.body).toHaveLength(1);

    const paused = await request(app)
      .patch(`/api/recurring/${id}`)
      .set("Authorization", auth())
      .send({ active: false });
    expect(paused.status).toBe(200);
    expect(paused.body.active).toBe(false);

    const deleted = await request(app)
      .delete(`/api/recurring/${id}`)
      .set("Authorization", auth());
    expect(deleted.status).toBe(204);
  });

  it("rejects an invalid dayOfMonth with 400", async () => {
    const res = await request(app)
      .post("/api/recurring")
      .set("Authorization", auth())
      .send({ ...validRule, dayOfMonth: 40 });
    expect(res.status).toBe(400);
  });

  it("rejects a PATCH with a non-boolean active with 400", async () => {
    const created = await request(app)
      .post("/api/recurring")
      .set("Authorization", auth())
      .send(validRule);
    const res = await request(app)
      .patch(`/api/recurring/${created.body.id}`)
      .set("Authorization", auth())
      .send({ active: "yes" });
    expect(res.status).toBe(400);
  });

  it("returns 404 when deleting an unknown rule", async () => {
    const res = await request(app)
      .delete(`/api/recurring/${randomUUID()}`)
      .set("Authorization", auth());
    expect(res.status).toBe(404);
  });
});
