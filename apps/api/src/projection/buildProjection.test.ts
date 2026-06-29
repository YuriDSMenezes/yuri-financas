import { describe, expect, it } from "vitest";
import type {
  ProjectionInput,
  RecurringRule,
  Transaction,
} from "@pft/shared";
import { buildProjection } from "./buildProjection.js";

// --- fixtures -------------------------------------------------------------

let txnSeq = 0;
function txn(partial: Partial<Transaction>): Transaction {
  txnSeq += 1;
  return {
    id: `txn-${txnSeq}`,
    userId: "owner",
    type: "expense",
    amount: 0,
    categoryId: null,
    date: "2026-07-01",
    note: null,
    createdAt: "2026-06-28T00:00:00.000Z",
    ...partial,
  };
}

let ruleSeq = 0;
function rule(partial: Partial<RecurringRule>): RecurringRule {
  ruleSeq += 1;
  return {
    id: `rule-${ruleSeq}`,
    userId: "owner",
    type: "income",
    amount: 0,
    categoryId: null,
    dayOfMonth: 1,
    startMonth: "2026-07",
    endMonth: null,
    active: true,
    note: null,
    ...partial,
  };
}

function input(partial: Partial<ProjectionInput>): ProjectionInput {
  return {
    startingBalance: 0,
    startMonth: "2026-07",
    horizonMonth: "2026-09",
    targets: { monthlyInvestmentGoal: 0, minimumReserve: 0 },
    transactions: [],
    recurringRules: [],
    ...partial,
  };
}

// --- tests ----------------------------------------------------------------

describe("buildProjection — horizon and empty inputs", () => {
  it("yields one entry per month across an inclusive horizon, all green with no flows", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        startMonth: "2026-07",
        horizonMonth: "2026-09",
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 500_000 },
      }),
    );
    expect(result.map((m) => m.month)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
    ]);
    expect(result.every((m) => m.endingBalance === 1_000_000)).toBe(true);
    expect(result.every((m) => m.light === "green")).toBe(true);
  });

  it("returns an empty array when the horizon precedes the start month", () => {
    const result = buildProjection(
      input({ startMonth: "2026-09", horizonMonth: "2026-07" }),
    );
    expect(result).toEqual([]);
  });
});

describe("buildProjection — recurring expansion", () => {
  it("adds a recurring salary to every month's income", () => {
    const result = buildProjection(
      input({
        recurringRules: [rule({ type: "income", amount: 800_000 })],
      }),
    );
    expect(result.map((m) => m.income)).toEqual([800_000, 800_000, 800_000]);
  });

  it("stops contributing after a rule's endMonth", () => {
    const result = buildProjection(
      input({
        recurringRules: [
          rule({ type: "income", amount: 800_000, endMonth: "2026-08" }),
        ],
      }),
    );
    expect(result.map((m) => m.income)).toEqual([800_000, 800_000, 0]);
  });

  it("ignores a paused (inactive) rule", () => {
    const result = buildProjection(
      input({
        recurringRules: [rule({ type: "income", amount: 800_000, active: false })],
      }),
    );
    expect(result.map((m) => m.income)).toEqual([0, 0, 0]);
  });

  it("does not apply a rule before its startMonth", () => {
    const result = buildProjection(
      input({
        recurringRules: [
          rule({ type: "income", amount: 500_000, startMonth: "2026-09" }),
        ],
      }),
    );
    expect(result.map((m) => m.income)).toEqual([0, 0, 500_000]);
  });
});

describe("buildProjection — transactions", () => {
  it("places a future-dated expense in its target month and shifts the balance", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        transactions: [txn({ type: "expense", amount: 100_000, date: "2026-08-20" })],
      }),
    );
    expect(result[1]?.expenses).toBe(100_000);
    expect(result[1]?.endingBalance).toBe(900_000);
    expect(result[2]?.endingBalance).toBe(900_000);
  });

  it("ignores transactions dated outside the projection window", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        transactions: [txn({ type: "expense", amount: 100_000, date: "2025-01-10" })],
      }),
    );
    expect(result.every((m) => m.expenses === 0)).toBe(true);
  });
});

describe("buildProjection — traffic light", () => {
  it("flags red with a negative-balance reason when the balance goes below zero", () => {
    const result = buildProjection(
      input({
        startingBalance: 50_000,
        horizonMonth: "2026-07",
        transactions: [txn({ type: "expense", amount: 200_000, date: "2026-07-05" })],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 0 },
      }),
    );
    expect(result[0]?.light).toBe("red");
    expect(result[0]?.reason).toMatch(/negative/i);
  });

  it("flags red when the positive balance falls below the minimum reserve", () => {
    const result = buildProjection(
      input({
        startingBalance: 600_000,
        horizonMonth: "2026-07",
        transactions: [txn({ type: "expense", amount: 200_000, date: "2026-07-05" })],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 500_000 },
      }),
    );
    expect(result[0]?.light).toBe("red");
    expect(result[0]?.reason).toMatch(/reserve/i);
  });

  it("turns yellow when a future R$1k expense makes the investment goal only partially fundable (PRD scenario)", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000, // R$10k
        startMonth: "2026-07",
        horizonMonth: "2026-08",
        recurringRules: [
          rule({ type: "income", amount: 800_000 }), // R$8k salary
          rule({ type: "expense", amount: 300_000 }), // R$3k fixed costs
        ],
        // R$1k discretionary expense planned for August
        transactions: [txn({ type: "expense", amount: 100_000, date: "2026-08-10" })],
        targets: { monthlyInvestmentGoal: 500_000, minimumReserve: 500_000 },
      }),
    );
    // July: surplus 5k fully funds the 5k goal → green
    expect(result[0]?.light).toBe("green");
    // August: surplus drops to 4k (< 5k goal) but balance stays well positive → yellow
    expect(result[1]?.light).toBe("yellow");
    expect(result[1]?.reason).toMatch(/investment goal/i);
    expect(result[1]?.endingBalance).toBeGreaterThan(0);
  });

  it("is green when the reserve is kept and the goal is fully fundable", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        horizonMonth: "2026-07",
        recurringRules: [
          rule({ type: "income", amount: 800_000 }),
          rule({ type: "expense", amount: 300_000 }),
        ],
        targets: { monthlyInvestmentGoal: 500_000, minimumReserve: 500_000 },
      }),
    );
    expect(result[0]?.light).toBe("green");
  });

  it("turns yellow when the month draws the buffer down while staying above reserve", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        horizonMonth: "2026-07",
        transactions: [txn({ type: "expense", amount: 200_000, date: "2026-07-09" })],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 500_000 },
      }),
    );
    expect(result[0]?.light).toBe("yellow");
    expect(result[0]?.reason).toMatch(/drawing down/i);
  });
});

describe("buildProjection — investments and integer math", () => {
  it("treats an investment-type transaction as an outflow that reduces investable", () => {
    const baseline = buildProjection(
      input({
        startingBalance: 1_000_000,
        horizonMonth: "2026-07",
        recurringRules: [rule({ type: "income", amount: 800_000 })],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 500_000 },
      }),
    );
    const withContribution = buildProjection(
      input({
        startingBalance: 1_000_000,
        horizonMonth: "2026-07",
        recurringRules: [rule({ type: "income", amount: 800_000 })],
        transactions: [txn({ type: "investment", amount: 300_000, date: "2026-07-12" })],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 500_000 },
      }),
    );
    expect(withContribution[0]?.investable).toBe(
      (baseline[0]?.investable ?? 0) - 300_000,
    );
    expect(withContribution[0]?.endingBalance).toBe(
      (baseline[0]?.endingBalance ?? 0) - 300_000,
    );
  });

  it("applies a recurring investment rule as an outflow each month", () => {
    const result = buildProjection(
      input({
        startingBalance: 1_000_000,
        horizonMonth: "2026-08",
        recurringRules: [
          rule({ type: "income", amount: 800_000 }),
          rule({ type: "investment", amount: 200_000 }),
        ],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 0 },
      }),
    );
    // each month: +800k income, -200k invested ⇒ net +600k
    expect(result[0]?.endingBalance).toBe(1_600_000);
    expect(result[1]?.endingBalance).toBe(2_200_000);
  });

  it("is deterministic: identical input yields identical output", () => {
    const spec = input({
      startingBalance: 1_000_000,
      recurringRules: [rule({ type: "income", amount: 800_000 })],
      transactions: [txn({ type: "expense", amount: 100_000, date: "2026-08-10" })],
      targets: { monthlyInvestmentGoal: 200_000, minimumReserve: 500_000 },
    });
    expect(buildProjection(spec)).toEqual(buildProjection(spec));
  });

  it("keeps amounts as exact integers across many accumulated months", () => {
    const result = buildProjection(
      input({
        startingBalance: 333_333,
        startMonth: "2026-01",
        horizonMonth: "2026-12",
        recurringRules: [
          rule({ type: "income", amount: 111_111, startMonth: "2026-01" }),
          rule({ type: "expense", amount: 77_777, startMonth: "2026-01" }),
        ],
        targets: { monthlyInvestmentGoal: 0, minimumReserve: 0 },
      }),
    );
    expect(result).toHaveLength(12);
    for (const m of result) {
      expect(Number.isInteger(m.endingBalance)).toBe(true);
      expect(Number.isInteger(m.investable)).toBe(true);
    }
    // 333_333 + 12 * (111_111 - 77_777) = 333_333 + 12 * 33_334 = 733_341
    expect(result[11]?.endingBalance).toBe(733_341);
  });
});

describe("buildProjection — hypotheticals (Phase 2 reuse)", () => {
  it("folds in hypotheticals when present without affecting the real-only run", () => {
    const base = input({
      startingBalance: 1_000_000,
      horizonMonth: "2026-07",
      recurringRules: [rule({ type: "income", amount: 800_000 })],
      targets: { monthlyInvestmentGoal: 500_000, minimumReserve: 500_000 },
    });
    const real = buildProjection(base);
    const simulated = buildProjection({
      ...base,
      hypotheticals: [txn({ type: "expense", amount: 700_000, date: "2026-07-15" })],
    });
    expect(real[0]?.expenses).toBe(0);
    expect(simulated[0]?.expenses).toBe(700_000);
    expect(simulated[0]?.light).not.toBe(real[0]?.light);
  });
});
