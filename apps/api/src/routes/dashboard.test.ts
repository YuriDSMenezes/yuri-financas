import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import type { Express } from "express";
import type { Transaction } from "@pft/shared";
import {
  createTestApp,
  createTestDb,
  testToken,
  type TestContext,
} from "../db/testHarness.js";
import { summarizeByCategory } from "./dashboard.js";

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

function txn(o: Partial<Transaction>): Transaction {
  return {
    id: randomUUID(),
    userId,
    type: "expense",
    amount: 0,
    categoryId: null,
    date: "2026-07-01",
    note: null,
    createdAt: "2026-06-28T00:00:00.000Z",
    ...o,
  };
}

describe("summarizeByCategory", () => {
  it("sums only the current month's expenses per category", () => {
    const names = new Map([["c1", "Food"]]);
    const result = summarizeByCategory(
      [
        txn({ amount: 1000, categoryId: "c1", date: "2026-07-05" }),
        txn({ amount: 500, categoryId: "c1", date: "2026-07-20" }),
        txn({ amount: 999, categoryId: "c1", date: "2026-08-01" }), // other month
        txn({ amount: 700, type: "income", date: "2026-07-10" }), // not an expense
        txn({ amount: 300, categoryId: null, date: "2026-07-11" }), // uncategorized
      ],
      "2026-07",
      names,
    );
    const food = result.find((r) => r.categoryId === "c1");
    const uncategorized = result.find((r) => r.categoryId === null);
    expect(food).toEqual({ categoryId: "c1", name: "Food", total: 1500 });
    expect(uncategorized).toEqual({
      categoryId: null,
      name: "Uncategorized",
      total: 300,
    });
  });

  it("labels an unknown category id as Unknown", () => {
    const result = summarizeByCategory(
      [txn({ amount: 100, categoryId: "missing", date: "2026-07-01" })],
      "2026-07",
      new Map(),
    );
    expect(result[0]?.name).toBe("Unknown");
  });
});

describe("dashboard API", () => {
  const settings = {
    startingBalance: 1_000_000,
    startingMonth: "2026-07",
    horizonMonth: "2026-08",
    monthlyInvestmentGoal: 500_000,
    minimumReserve: 500_000,
    currency: "BRL",
  };

  async function seed() {
    await request(app).put("/api/settings").set("Authorization", auth()).send(settings);
    await request(app)
      .post("/api/recurring")
      .set("Authorization", auth())
      .send({
        type: "income",
        amount: 800_000,
        categoryId: null,
        dayOfMonth: 5,
        startMonth: "2026-07",
        endMonth: null,
        active: true,
        note: "salary",
      });
    await request(app)
      .post("/api/recurring")
      .set("Authorization", auth())
      .send({
        type: "expense",
        amount: 300_000,
        categoryId: null,
        dayOfMonth: 10,
        startMonth: "2026-07",
        endMonth: null,
        active: true,
        note: "rent",
      });
    // R$1k discretionary expense planned for August → turns August yellow
    await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send({
        type: "expense",
        amount: 100_000,
        categoryId: null,
        date: "2026-08-10",
        note: "trip",
      });
    await request(app)
      .post("/api/investments")
      .set("Authorization", auth())
      .send({ name: "Tesouro", balance: 2_500_000, asOfDate: "2026-06-28" });
  }

  it("requires authentication", async () => {
    expect((await request(app).get("/api/dashboard")).status).toBe(401);
  });

  it("returns 404 when settings are not configured", async () => {
    const res = await request(app).get("/api/dashboard").set("Authorization", auth());
    expect(res.status).toBe(404);
  });

  it("returns the combined dashboard with correct lights, summary, and net worth", async () => {
    await seed();
    const res = await request(app).get("/api/dashboard").set("Authorization", auth());
    expect(res.status).toBe(200);

    // projection: July green (surplus 5k funds 5k goal), August yellow (surplus 4k < 5k goal)
    expect(res.body.projection).toHaveLength(2);
    expect(res.body.projection[0]).toMatchObject({ month: "2026-07", light: "green" });
    expect(res.body.projection[1]).toMatchObject({ month: "2026-08", light: "yellow" });
    expect(res.body.projection[1].reason).toMatch(/investment goal/i);

    // current month summary is July
    expect(res.body.currentMonth.month).toBe("2026-07");
    expect(res.body.currentMonth.income).toBe(800_000);
    expect(res.body.currentMonth.expenses).toBe(300_000);
    expect(Array.isArray(res.body.currentMonth.byCategory)).toBe(true);

    // net worth from investment balances
    expect(res.body.netWorth).toBe(2_500_000);
  });

  it("includes a by-category breakdown for the current month", async () => {
    await request(app).put("/api/settings").set("Authorization", auth()).send(settings);
    const cat = await request(app)
      .post("/api/categories")
      .set("Authorization", auth())
      .send({ name: "Food" });
    await request(app)
      .post("/api/transactions")
      .set("Authorization", auth())
      .send({
        type: "expense",
        amount: 45_000,
        categoryId: cat.body.id,
        date: "2026-07-15",
        note: null,
      });
    const res = await request(app).get("/api/dashboard").set("Authorization", auth());
    const food = res.body.currentMonth.byCategory.find(
      (c: { name: string }) => c.name === "Food",
    );
    expect(food.total).toBe(45_000);
  });
});
