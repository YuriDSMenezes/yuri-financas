/**
 * Lightweight runtime validators for API request bodies.
 *
 * These guard the API boundary (ADR-004). They are intentionally minimal —
 * shape + type checks only, no business rules. Each returns a `ValidationResult`
 * with a list of human-readable errors (empty list == valid).
 */

import type {
  CreateCategoryInput,
  CreateInvestmentBalanceInput,
  CreateRecurringRuleInput,
  CreateTransactionInput,
  TransactionType,
  UpsertSettingsInput,
} from "./types.js";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const TRANSACTION_TYPES: readonly TransactionType[] = [
  "income",
  "expense",
  "investment",
];

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True only for safe, non-negative integer centavos. */
export function isCentavos(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function ok(errors: string[]): ValidationResult {
  return { valid: errors.length === 0, errors };
}

export function validateCreateTransaction(body: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObject(body)) return ok(["body must be an object"]);

  if (!TRANSACTION_TYPES.includes(body.type as TransactionType)) {
    errors.push(`type must be one of ${TRANSACTION_TYPES.join(", ")}`);
  }
  if (!isCentavos(body.amount)) {
    errors.push("amount must be a non-negative integer (centavos)");
  }
  if (typeof body.date !== "string" || !DATE_RE.test(body.date)) {
    errors.push("date must be an ISO YYYY-MM-DD string");
  }
  if (
    body.categoryId !== null &&
    body.categoryId !== undefined &&
    typeof body.categoryId !== "string"
  ) {
    errors.push("categoryId must be a string or null");
  }
  if (
    body.note !== null &&
    body.note !== undefined &&
    typeof body.note !== "string"
  ) {
    errors.push("note must be a string or null");
  }
  return ok(errors);
}

export function validateCreateRecurringRule(body: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObject(body)) return ok(["body must be an object"]);

  if (!TRANSACTION_TYPES.includes(body.type as TransactionType)) {
    errors.push(`type must be one of ${TRANSACTION_TYPES.join(", ")}`);
  }
  if (!isCentavos(body.amount)) {
    errors.push("amount must be a non-negative integer (centavos)");
  }
  if (
    typeof body.dayOfMonth !== "number" ||
    !Number.isInteger(body.dayOfMonth) ||
    body.dayOfMonth < 1 ||
    body.dayOfMonth > 31
  ) {
    errors.push("dayOfMonth must be an integer between 1 and 31");
  }
  if (typeof body.startMonth !== "string" || !MONTH_RE.test(body.startMonth)) {
    errors.push("startMonth must be an ISO YYYY-MM string");
  }
  if (
    body.endMonth !== null &&
    body.endMonth !== undefined &&
    (typeof body.endMonth !== "string" || !MONTH_RE.test(body.endMonth))
  ) {
    errors.push("endMonth must be an ISO YYYY-MM string or null");
  }
  if (typeof body.active !== "boolean") {
    errors.push("active must be a boolean");
  }
  return ok(errors);
}

export function validateCreateCategory(body: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObject(body)) return ok(["body must be an object"]);

  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("name must be a non-empty string");
  }
  if (body.archived !== undefined && typeof body.archived !== "boolean") {
    errors.push("archived must be a boolean");
  }
  return ok(errors);
}

export function validateCreateInvestmentBalance(
  body: unknown,
): ValidationResult {
  const errors: string[] = [];
  if (!isObject(body)) return ok(["body must be an object"]);

  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("name must be a non-empty string");
  }
  if (!isCentavos(body.balance)) {
    errors.push("balance must be a non-negative integer (centavos)");
  }
  if (typeof body.asOfDate !== "string" || !DATE_RE.test(body.asOfDate)) {
    errors.push("asOfDate must be an ISO YYYY-MM-DD string");
  }
  return ok(errors);
}

export function validateUpsertSettings(body: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObject(body)) return ok(["body must be an object"]);

  if (!isCentavos(body.startingBalance)) {
    errors.push("startingBalance must be a non-negative integer (centavos)");
  }
  if (typeof body.startingMonth !== "string" || !MONTH_RE.test(body.startingMonth)) {
    errors.push("startingMonth must be an ISO YYYY-MM string");
  }
  if (typeof body.horizonMonth !== "string" || !MONTH_RE.test(body.horizonMonth)) {
    errors.push("horizonMonth must be an ISO YYYY-MM string");
  }
  if (!isCentavos(body.monthlyInvestmentGoal)) {
    errors.push("monthlyInvestmentGoal must be a non-negative integer (centavos)");
  }
  if (!isCentavos(body.minimumReserve)) {
    errors.push("minimumReserve must be a non-negative integer (centavos)");
  }
  if (body.currency !== "BRL") {
    errors.push("currency must be BRL");
  }
  return ok(errors);
}

// Type-only re-exports help callers annotate validated payloads.
export type {
  CreateCategoryInput,
  CreateInvestmentBalanceInput,
  CreateRecurringRuleInput,
  CreateTransactionInput,
  UpsertSettingsInput,
};
