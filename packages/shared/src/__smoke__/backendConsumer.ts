/**
 * Simulates back-end (API) usage of the shared package: build a DashboardResponse
 * from domain entities and validate an incoming request body. Exists to prove the
 * API side can import and type-check against @pft/shared.
 */
import {
  validateCreateTransaction,
  type DashboardResponse,
  type InvestmentBalance,
  type MonthProjection,
} from "../index.js";

export function buildSampleDashboard(): DashboardResponse {
  const month: MonthProjection = {
    month: "2026-06",
    income: 800000,
    expenses: 300000,
    endingBalance: 1500000,
    investable: 200000,
    light: "green",
    reason: "all targets met",
  };
  const investments: InvestmentBalance[] = [
    {
      id: "inv-1",
      userId: "owner",
      name: "Tesouro Selic",
      balance: 2500000,
      asOfDate: "2026-06-28",
    },
  ];
  const netWorth = investments.reduce((sum, i) => sum + i.balance, 0);
  return {
    currentMonth: { ...month, byCategory: [] },
    projection: [month],
    netWorth,
  };
}

export function acceptsTransactionBody(body: unknown): boolean {
  return validateCreateTransaction(body).valid;
}
