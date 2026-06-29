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

const validSettings = {
  startingBalance: 1_000_000,
  startingMonth: "2026-06",
  horizonMonth: "2026-12",
  monthlyInvestmentGoal: 200_000,
  minimumReserve: 500_000,
  currency: "BRL",
};

describe("settings API", () => {
  it("returns 404 before settings are configured", async () => {
    const res = await request(app).get("/api/settings").set("Authorization", auth());
    expect(res.status).toBe(404);
  });

  it("PUT persists both targets and GET returns them", async () => {
    const put = await request(app)
      .put("/api/settings")
      .set("Authorization", auth())
      .send(validSettings);
    expect(put.status).toBe(200);
    expect(put.body.monthlyInvestmentGoal).toBe(200_000);
    expect(put.body.minimumReserve).toBe(500_000);

    const got = await request(app).get("/api/settings").set("Authorization", auth());
    expect(got.body.startingBalance).toBe(1_000_000);
  });

  it("two PUTs result in exactly one settings row (upsert)", async () => {
    await request(app).put("/api/settings").set("Authorization", auth()).send(validSettings);
    const second = await request(app)
      .put("/api/settings")
      .set("Authorization", auth())
      .send({ ...validSettings, monthlyInvestmentGoal: 300_000 });
    expect(second.body.monthlyInvestmentGoal).toBe(300_000);

    const { rows } = await ctx.db.query<{ count: string }>(
      "select count(*)::text as count from public.settings where user_id = $1",
      [userId],
    );
    expect(Number(rows[0]!.count)).toBe(1);
  });

  it("rejects settings missing minimumReserve with 400", async () => {
    const { minimumReserve, ...withoutReserve } = validSettings;
    const res = await request(app)
      .put("/api/settings")
      .set("Authorization", auth())
      .send(withoutReserve);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });
});
