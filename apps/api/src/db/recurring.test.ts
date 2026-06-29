import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { CreateRecurringRuleInput } from "@pft/shared";
import { createTestDb, type TestContext } from "./testHarness.js";
import {
  createRecurringRule,
  deleteRecurringRule,
  listRecurringRules,
  updateRecurringRule,
} from "./recurring.js";

let ctx: TestContext;
const userA = randomUUID();
const userB = randomUUID();

beforeEach(async () => {
  ctx = await createTestDb();
});
afterEach(async () => {
  await ctx.close();
});

function input(o: Partial<CreateRecurringRuleInput> = {}): CreateRecurringRuleInput {
  return {
    type: "income",
    amount: 800_000,
    categoryId: null,
    dayOfMonth: 5,
    startMonth: "2026-01",
    endMonth: null,
    active: true,
    note: "salary",
    ...o,
  };
}

describe("recurring repository", () => {
  it("creates and reads back with integer centavos and number dayOfMonth", async () => {
    const created = await createRecurringRule(ctx.db, userA, input());
    expect(created.amount).toBe(800_000);
    expect(created.dayOfMonth).toBe(5);
    expect(typeof created.amount).toBe("number");
  });

  it("updates every patchable field", async () => {
    const created = await createRecurringRule(ctx.db, userA, input());
    const updated = await updateRecurringRule(ctx.db, userA, created.id, {
      type: "expense",
      amount: 123_000,
      categoryId: null,
      dayOfMonth: 10,
      startMonth: "2026-02",
      endMonth: "2026-11",
      active: false,
      note: "changed",
    });
    expect(updated).toMatchObject({
      type: "expense",
      amount: 123_000,
      dayOfMonth: 10,
      startMonth: "2026-02",
      endMonth: "2026-11",
      active: false,
      note: "changed",
    });
  });

  it("returns the current row on an empty patch and null for unknown id", async () => {
    const created = await createRecurringRule(ctx.db, userA, input());
    expect((await updateRecurringRule(ctx.db, userA, created.id, {}))?.id).toBe(created.id);
    expect(await updateRecurringRule(ctx.db, userA, randomUUID(), { active: false })).toBeNull();
  });

  it("scopes by user and supports delete", async () => {
    const created = await createRecurringRule(ctx.db, userA, input());
    expect(await listRecurringRules(ctx.db, userB)).toHaveLength(0);
    expect(await deleteRecurringRule(ctx.db, userA, created.id)).toBe(true);
    expect(await deleteRecurringRule(ctx.db, userA, created.id)).toBe(false);
  });
});
