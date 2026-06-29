/**
 * Dashboard endpoint (TechSpec data-flow). Loads the user's settings, recurring
 * rules, transactions, and investments, runs the pure projection on demand
 * (ADR-003), and assembles the combined DashboardResponse: current-month summary
 * with a by-category spending breakdown, the month-by-month projection to the
 * configured horizon, and net worth.
 *
 * The "current month" is the configured `settings.startingMonth`, keeping the
 * projection deterministic (the engine never reads the clock — ADR-003).
 */

import { Router } from "express";
import type {
  CategorySpend,
  DashboardResponse,
  MonthProjection,
  Transaction,
} from "@pft/shared";
import { buildProjection } from "../projection/buildProjection.js";
import { notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import { listTransactions } from "../db/transactions.js";
import { listCategories } from "../db/categories.js";
import { listRecurringRules } from "../db/recurring.js";
import { listInvestmentBalances } from "../db/investments.js";
import { getSettings } from "../db/settings.js";

function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Sum current-month expenses grouped by category, resolving category names. */
export function summarizeByCategory(
  transactions: Transaction[],
  month: string,
  categoryNames: Map<string, string>,
): CategorySpend[] {
  const totals = new Map<string | null, number>();
  for (const txn of transactions) {
    if (txn.type !== "expense" || monthOf(txn.date) !== month) continue;
    totals.set(txn.categoryId, (totals.get(txn.categoryId) ?? 0) + txn.amount);
  }
  return [...totals.entries()].map(([categoryId, total]) => ({
    categoryId,
    name: categoryId ? (categoryNames.get(categoryId) ?? "Unknown") : "Uncategorized",
    total,
  }));
}

export function createDashboardRouter(db: Db): Router {
  const router = Router();

  router.get("/dashboard", async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const settings = await getSettings(db, userId);
      if (!settings) {
        next(notFound("settings not configured"));
        return;
      }

      const [transactions, recurringRules, investments, categories] =
        await Promise.all([
          listTransactions(db, userId),
          listRecurringRules(db, userId),
          listInvestmentBalances(db, userId),
          listCategories(db, userId),
        ]);

      const projection: MonthProjection[] = buildProjection({
        startingBalance: settings.startingBalance,
        startMonth: settings.startingMonth,
        horizonMonth: settings.horizonMonth,
        targets: {
          monthlyInvestmentGoal: settings.monthlyInvestmentGoal,
          minimumReserve: settings.minimumReserve,
        },
        transactions,
        recurringRules,
      });

      const currentMonthName = settings.startingMonth;
      const base =
        projection.find((m) => m.month === currentMonthName) ?? projection[0];
      if (!base) {
        next(notFound("projection horizon is empty"));
        return;
      }

      const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
      const byCategory = summarizeByCategory(
        transactions,
        base.month,
        categoryNames,
      );
      const netWorth = investments.reduce((sum, inv) => sum + inv.balance, 0);

      const response: DashboardResponse = {
        currentMonth: { ...base, byCategory },
        projection,
        netWorth,
      };
      res.json(response);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
