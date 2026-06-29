/**
 * Shared domain types for the Personal Finance Tracker.
 *
 * Single source of truth consumed by both the API and the web client so their
 * data shapes cannot drift apart. Dependency-free, types only (no business
 * logic — see ADR-004). All money is integer minor units (centavos).
 */

/** Integer minor units (centavos). Never a float. */
export type Centavos = number;

/** Month identifier, ISO `YYYY-MM`. */
export type MonthString = string;

/** Date identifier, ISO `YYYY-MM-DD` (may be in the future). */
export type DateString = string;

/** Traffic-light color for a projected month. */
export type TrafficColor = "green" | "yellow" | "red";

/** Kind of cash movement. `investment` is an outflow that consumes investable capacity. */
export type TransactionType = "income" | "expense" | "investment";

/** Supported currency codes (single-currency MVP). */
export type CurrencyCode = "BRL";

// ---------------------------------------------------------------------------
// Persisted entities (see TechSpec "Data Models")
// ---------------------------------------------------------------------------

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: Centavos;
  categoryId: string | null;
  date: DateString;
  note: string | null;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  userId: string;
  type: TransactionType;
  amount: Centavos;
  categoryId: string | null;
  dayOfMonth: number;
  startMonth: MonthString;
  endMonth: MonthString | null;
  active: boolean;
  note: string | null;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  archived: boolean;
}

export interface InvestmentBalance {
  id: string;
  userId: string;
  name: string;
  balance: Centavos;
  asOfDate: DateString;
}

export interface Settings {
  userId: string;
  startingBalance: Centavos;
  startingMonth: MonthString;
  horizonMonth: MonthString;
  monthlyInvestmentGoal: Centavos;
  minimumReserve: Centavos;
  currency: CurrencyCode;
}

/** The two targets that drive the traffic light. */
export interface Targets {
  monthlyInvestmentGoal: Centavos;
  minimumReserve: Centavos;
}

// ---------------------------------------------------------------------------
// Projection (see TechSpec "Core Interfaces")
// ---------------------------------------------------------------------------

export interface ProjectionInput {
  startingBalance: Centavos;
  /** First projected month, `YYYY-MM`. `startingBalance` is the cash at its start. */
  startMonth: MonthString;
  /** Inclusive end month, `YYYY-MM`. */
  horizonMonth: MonthString;
  targets: Targets;
  /** Includes future-dated transactions. */
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  /** Phase 2 sandbox; folded in when present, never persisted. */
  hypotheticals?: Transaction[];
}

export interface MonthProjection {
  month: MonthString;
  income: Centavos;
  expenses: Centavos;
  endingBalance: Centavos;
  /** Amount fundable toward the investment goal this month. */
  investable: Centavos;
  light: TrafficColor;
  /** Human-readable explanation for the color. */
  reason: string;
}

// ---------------------------------------------------------------------------
// API DTOs (see TechSpec "Data Models")
// ---------------------------------------------------------------------------

export interface CategorySpend {
  categoryId: string | null;
  name: string;
  total: Centavos;
}

export interface CurrentMonthSummary extends MonthProjection {
  byCategory: CategorySpend[];
}

export interface DashboardResponse {
  currentMonth: CurrentMonthSummary;
  projection: MonthProjection[];
  netWorth: Centavos;
}

/** Standard API error envelope (see TechSpec "Implementation Design"). */
export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

// ---------------------------------------------------------------------------
// Request bodies (server-set fields omitted)
// ---------------------------------------------------------------------------

export type CreateTransactionInput = Omit<
  Transaction,
  "id" | "userId" | "createdAt"
>;
export type UpdateTransactionInput = Partial<CreateTransactionInput>;

export type CreateRecurringRuleInput = Omit<RecurringRule, "id" | "userId">;
export type UpdateRecurringRuleInput = Partial<CreateRecurringRuleInput>;

export type CreateCategoryInput = Omit<Category, "id" | "userId">;
export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export type CreateInvestmentBalanceInput = Omit<
  InvestmentBalance,
  "id" | "userId"
>;
export type UpdateInvestmentBalanceInput = Partial<CreateInvestmentBalanceInput>;

export type UpsertSettingsInput = Omit<Settings, "userId">;

export interface SimulateInput {
  hypotheticals: CreateTransactionInput[];
}
