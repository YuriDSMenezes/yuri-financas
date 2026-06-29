import { describe, expect, it } from "vitest";
import {
  isCentavos,
  validateCreateCategory,
  validateCreateInvestmentBalance,
  validateCreateRecurringRule,
  validateCreateTransaction,
  validateUpsertSettings,
} from "./validators.js";
import type {
  CreateInvestmentBalanceInput,
  CreateRecurringRuleInput,
  CreateTransactionInput,
  UpsertSettingsInput,
} from "./types.js";

const validTransaction: CreateTransactionInput = {
  type: "expense",
  amount: 100000, // R$ 1.000,00 in centavos
  categoryId: "cat-1",
  date: "2026-07-15",
  note: "groceries",
};

describe("isCentavos", () => {
  it("accepts a non-negative safe integer", () => {
    expect(isCentavos(0)).toBe(true);
    expect(isCentavos(100000)).toBe(true);
  });

  it("rejects floats, negatives, and non-numbers", () => {
    expect(isCentavos(10.5)).toBe(false);
    expect(isCentavos(-1)).toBe(false);
    expect(isCentavos("100")).toBe(false);
    expect(isCentavos(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
  });
});

describe("validateCreateTransaction", () => {
  it("accepts a well-formed transaction payload", () => {
    const result = validateCreateTransaction(validTransaction);
    expect(result).toEqual({ valid: true, errors: [] });
  });

  it("rejects a non-integer (float) amount", () => {
    const result = validateCreateTransaction({ ...validTransaction, amount: 10.5 });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      "amount must be a non-negative integer (centavos)",
    );
  });

  it("rejects an invalid type value", () => {
    const result = validateCreateTransaction({
      ...validTransaction,
      type: "withdrawal",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.startsWith("type must be one of"))).toBe(
      true,
    );
  });

  it("rejects a malformed date", () => {
    const result = validateCreateTransaction({
      ...validTransaction,
      date: "15/07/2026",
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("date must be an ISO YYYY-MM-DD string");
  });

  it("accepts a future-dated transaction", () => {
    const result = validateCreateTransaction({
      ...validTransaction,
      date: "2099-12-31",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a non-object body", () => {
    expect(validateCreateTransaction(null).valid).toBe(false);
    expect(validateCreateTransaction([]).valid).toBe(false);
  });

  it("rejects a non-string categoryId that is not null", () => {
    const result = validateCreateTransaction({
      ...validTransaction,
      categoryId: 42,
    });
    expect(result.valid).toBe(false);
  });
});

describe("validateCreateRecurringRule", () => {
  const validRule: CreateRecurringRuleInput = {
    type: "income",
    amount: 500000,
    categoryId: null,
    dayOfMonth: 5,
    startMonth: "2026-01",
    endMonth: null,
    active: true,
    note: "salary",
  };

  it("accepts a well-formed recurring rule", () => {
    expect(validateCreateRecurringRule(validRule).valid).toBe(true);
  });

  it("rejects a dayOfMonth outside 1..31", () => {
    expect(validateCreateRecurringRule({ ...validRule, dayOfMonth: 0 }).valid).toBe(
      false,
    );
    expect(
      validateCreateRecurringRule({ ...validRule, dayOfMonth: 32 }).valid,
    ).toBe(false);
  });

  it("rejects a malformed startMonth", () => {
    const result = validateCreateRecurringRule({
      ...validRule,
      startMonth: "2026-13",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a non-boolean active", () => {
    expect(
      validateCreateRecurringRule({ ...validRule, active: "yes" }).valid,
    ).toBe(false);
  });

  it("rejects a malformed endMonth when provided", () => {
    expect(
      validateCreateRecurringRule({ ...validRule, endMonth: "2026-1" }).valid,
    ).toBe(false);
  });
});

describe("validateCreateCategory", () => {
  it("accepts a non-empty name", () => {
    expect(validateCreateCategory({ name: "Food", archived: false }).valid).toBe(
      true,
    );
  });

  it("rejects an empty name", () => {
    expect(validateCreateCategory({ name: "   " }).valid).toBe(false);
  });
});

describe("validateCreateInvestmentBalance", () => {
  const valid: CreateInvestmentBalanceInput = {
    name: "Tesouro Selic",
    balance: 1500000,
    asOfDate: "2026-06-28",
  };

  it("accepts a well-formed balance", () => {
    expect(validateCreateInvestmentBalance(valid).valid).toBe(true);
  });

  it("rejects a float balance", () => {
    expect(
      validateCreateInvestmentBalance({ ...valid, balance: 100.25 }).valid,
    ).toBe(false);
  });
});

describe("validateUpsertSettings", () => {
  const validSettings: UpsertSettingsInput = {
    startingBalance: 1000000,
    startingMonth: "2026-06",
    horizonMonth: "2026-12",
    monthlyInvestmentGoal: 200000,
    minimumReserve: 500000,
    currency: "BRL",
  };

  it("accepts well-formed settings", () => {
    expect(validateUpsertSettings(validSettings).valid).toBe(true);
  });

  it("rejects settings missing minimumReserve", () => {
    const { minimumReserve, ...withoutReserve } = validSettings;
    const result = validateUpsertSettings(withoutReserve);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      "minimumReserve must be a non-negative integer (centavos)",
    );
  });

  it("rejects an unsupported currency", () => {
    const result = validateUpsertSettings({ ...validSettings, currency: "USD" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("currency must be BRL");
  });

  it("rejects a float startingBalance and malformed months", () => {
    const result = validateUpsertSettings({
      ...validSettings,
      startingBalance: 10.5,
      startingMonth: "2026-1",
      horizonMonth: "bad",
      monthlyInvestmentGoal: -1,
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "startingBalance must be a non-negative integer (centavos)",
        "startingMonth must be an ISO YYYY-MM string",
        "horizonMonth must be an ISO YYYY-MM string",
        "monthlyInvestmentGoal must be a non-negative integer (centavos)",
      ]),
    );
  });
});

describe("non-object bodies are rejected by every validator", () => {
  it("returns the object-shape error for null/array inputs", () => {
    expect(validateCreateRecurringRule(null).errors).toEqual([
      "body must be an object",
    ]);
    expect(validateCreateCategory(undefined).errors).toEqual([
      "body must be an object",
    ]);
    expect(validateCreateInvestmentBalance(42).errors).toEqual([
      "body must be an object",
    ]);
    expect(validateUpsertSettings([]).errors).toEqual([
      "body must be an object",
    ]);
  });
});

describe("additional field-level branches", () => {
  it("transaction rejects a non-string note", () => {
    const result = validateCreateTransaction({ ...validTransaction, note: 5 });
    expect(result.errors).toContain("note must be a string or null");
  });

  it("transaction accepts a null categoryId and null note", () => {
    const result = validateCreateTransaction({
      ...validTransaction,
      categoryId: null,
      note: null,
    });
    expect(result.valid).toBe(true);
  });

  it("recurring rejects an invalid type and a float amount together", () => {
    const result = validateCreateRecurringRule({
      type: "foo",
      amount: 1.5,
      categoryId: null,
      dayOfMonth: 5,
      startMonth: "2026-01",
      endMonth: null,
      active: true,
      note: null,
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it("category rejects a non-boolean archived flag", () => {
    const result = validateCreateCategory({ name: "Food", archived: "no" });
    expect(result.errors).toContain("archived must be a boolean");
  });

  it("investment rejects an empty name and malformed asOfDate", () => {
    const result = validateCreateInvestmentBalance({
      name: "",
      balance: 1000,
      asOfDate: "2026-6-1",
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "name must be a non-empty string",
        "asOfDate must be an ISO YYYY-MM-DD string",
      ]),
    );
  });
});
