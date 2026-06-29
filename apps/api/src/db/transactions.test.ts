import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { CreateTransactionInput } from "@pft/shared";
import { createTestDb, type TestContext } from "./testHarness.js";
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from "./transactions.js";

let ctx: TestContext;
const userA = randomUUID();
const userB = randomUUID();

beforeEach(async () => {
  ctx = await createTestDb();
});
afterEach(async () => {
  await ctx.close();
});

function input(overrides: Partial<CreateTransactionInput> = {}): CreateTransactionInput {
  return {
    type: "expense",
    amount: 100_000,
    categoryId: null,
    date: "2026-07-15",
    note: null,
    ...overrides,
  };
}

describe("transactions repository", () => {
  it("creates a transaction and reads it back with integer centavos", async () => {
    const created = await createTransaction(ctx.db, userA, input({ amount: 250_000 }));
    expect(created.id).toBeTruthy();
    expect(created.amount).toBe(250_000);
    expect(typeof created.amount).toBe("number");
    const fetched = await getTransaction(ctx.db, userA, created.id);
    expect(fetched?.amount).toBe(250_000);
  });

  it("stores and returns a future-dated transaction within a range query", async () => {
    await createTransaction(ctx.db, userA, input({ date: "2099-12-31" }));
    const inRange = await listTransactions(ctx.db, userA, "2099-01-01", "2099-12-31");
    expect(inRange).toHaveLength(1);
    const outOfRange = await listTransactions(ctx.db, userA, "2026-01-01", "2026-12-31");
    expect(outOfRange).toHaveLength(0);
  });

  it("scopes rows by user: user B cannot see user A's transaction", async () => {
    const created = await createTransaction(ctx.db, userA, input());
    expect(await listTransactions(ctx.db, userB)).toHaveLength(0);
    expect(await getTransaction(ctx.db, userB, created.id)).toBeNull();
  });

  it("updates only provided fields and returns null for unknown id", async () => {
    const created = await createTransaction(ctx.db, userA, input({ amount: 100_000 }));
    const updated = await updateTransaction(ctx.db, userA, created.id, {
      amount: 175_000,
    });
    expect(updated?.amount).toBe(175_000);
    expect(updated?.type).toBe("expense");
    expect(await updateTransaction(ctx.db, userA, randomUUID(), { amount: 1 })).toBeNull();
  });

  it("updates categoryId, date, and note fields", async () => {
    const created = await createTransaction(ctx.db, userA, input());
    const updated = await updateTransaction(ctx.db, userA, created.id, {
      categoryId: null,
      date: "2026-09-01",
      note: "rescheduled",
    });
    expect(updated?.date).toBe("2026-09-01");
    expect(updated?.note).toBe("rescheduled");
    expect(updated?.categoryId).toBeNull();
  });

  it("returns the current row when an update patch is empty", async () => {
    const created = await createTransaction(ctx.db, userA, input());
    const updated = await updateTransaction(ctx.db, userA, created.id, {});
    expect(updated?.id).toBe(created.id);
  });

  it("deletes a transaction and reports success/failure", async () => {
    const created = await createTransaction(ctx.db, userA, input());
    expect(await deleteTransaction(ctx.db, userA, created.id)).toBe(true);
    expect(await deleteTransaction(ctx.db, userA, created.id)).toBe(false);
  });
});
