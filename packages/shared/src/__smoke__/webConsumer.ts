/**
 * Simulates web (React client) usage of the shared package: render-friendly
 * projection of a DashboardResponse into view rows. Exists to prove the web side
 * can import and type-check against @pft/shared.
 */
import type {
  CreateTransactionInput,
  DashboardResponse,
  TrafficColor,
} from "../index.js";

export interface MonthRow {
  month: string;
  color: TrafficColor;
  label: string;
}

export function toMonthRows(dashboard: DashboardResponse): MonthRow[] {
  return dashboard.projection.map((m) => ({
    month: m.month,
    color: m.light,
    label: m.reason,
  }));
}

export function newQuickExpense(
  amount: number,
  date: string,
): CreateTransactionInput {
  return {
    type: "expense",
    amount,
    categoryId: null,
    date,
    note: null,
  };
}
