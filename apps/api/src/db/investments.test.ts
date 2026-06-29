import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { CreateInvestmentBalanceInput } from "@pft/shared";
import { createTestDb, type TestContext } from "./testHarness.js";
import {
  createInvestmentBalance,
  deleteInvestmentBalance,
  listInvestmentBalances,
  updateInvestmentBalance,
} from "./investments.js";

let ctx: TestContext;
const userA = randomUUID();
const userB = randomUUID();

beforeEach(async () => {
  ctx = await createTestDb();
});
afterEach(async () => {
  await ctx.close();
});

function input(o: Partial<CreateInvestmentBalanceInput> = {}): CreateInvestmentBalanceInput {
  return { name: "Tesouro Selic", balance: 1_500_000, asOfDate: "2026-06-28", ...o };
}

describe("investments repository", () => {
  it("creates and reads back with integer centavos", async () => {
    const created = await createInvestmentBalance(ctx.db, userA, input());
    expect(created.balance).toBe(1_500_000);
    expect(typeof created.balance).toBe("number");
  });

  it("updates name, balance, and asOfDate", async () => {
    const created = await createInvestmentBalance(ctx.db, userA, input());
    const updated = await updateInvestmentBalance(ctx.db, userA, created.id, {
      name: "CDB",
      balance: 1_750_000,
      asOfDate: "2026-07-01",
    });
    expect(updated).toMatchObject({
      name: "CDB",
      balance: 1_750_000,
      asOfDate: "2026-07-01",
    });
  });

  it("returns the current row on empty patch and null for unknown id", async () => {
    const created = await createInvestmentBalance(ctx.db, userA, input());
    expect((await updateInvestmentBalance(ctx.db, userA, created.id, {}))?.id).toBe(created.id);
    expect(await updateInvestmentBalance(ctx.db, userA, randomUUID(), { balance: 1 })).toBeNull();
  });

  it("scopes by user and supports delete", async () => {
    const created = await createInvestmentBalance(ctx.db, userA, input());
    expect(await listInvestmentBalances(ctx.db, userB)).toHaveLength(0);
    expect(await deleteInvestmentBalance(ctx.db, userA, created.id)).toBe(true);
    expect(await deleteInvestmentBalance(ctx.db, userA, created.id)).toBe(false);
  });
});
