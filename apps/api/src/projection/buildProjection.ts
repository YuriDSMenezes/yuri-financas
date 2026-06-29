/**
 * The core forecast-and-traffic-light engine (ADR-001, ADR-003).
 *
 * Pure and deterministic: given a starting balance, recurring rules, and
 * (possibly future-dated) transactions, it produces a month-by-month running
 * balance and a green/yellow/red light per month driven by two targets — a
 * monthly investment goal and a minimum cash reserve.
 *
 * All arithmetic is in integer centavos. No I/O, no clock reads (ADR-003), so
 * the Phase 2 sandbox can reuse it by passing `hypotheticals`.
 *
 * Traffic-light semantics (precedence red > yellow > green), resolving the PRD
 * Open Question:
 *   - red    — ending balance is negative OR below the minimum reserve.
 *   - yellow — above the reserve, but the monthly investment goal is not fully
 *              fundable this month, OR the month draws the cash buffer down
 *              (net cash flow negative while still above the reserve).
 *   - green  — reserve kept and the investment goal fully fundable.
 *
 * Definitions per month:
 *   discretionary        = income - expenses
 *   balanceBeforeInvest  = previousEndingBalance + discretionary
 *   endingBalance        = balanceBeforeInvest - investmentOutflow
 *   roomAboveReserve     = balanceBeforeInvest - minimumReserve
 *   grossCapacity        = clamp(min(discretionary, roomAboveReserve), >= 0)
 *   investable (reported)= max(0, grossCapacity - investmentOutflow)
 * "Goal fully fundable" compares grossCapacity (the month's ability to invest)
 * against the goal, independent of what was actually contributed.
 */

import type {
  MonthProjection,
  ProjectionInput,
  Transaction,
  TrafficColor,
} from "@pft/shared";
import { monthIndex, monthOf, monthRange } from "./month.js";

interface MonthBucket {
  income: number;
  expenses: number;
  investment: number;
}

interface Light {
  light: TrafficColor;
  reason: string;
}

function classify(
  endingBalance: number,
  grossCapacity: number,
  investmentGoal: number,
  monthNet: number,
  minimumReserve: number,
): Light {
  if (endingBalance < 0) {
    return { light: "red", reason: "projected balance goes negative" };
  }
  if (endingBalance < minimumReserve) {
    return {
      light: "red",
      reason: "projected balance falls below the minimum reserve",
    };
  }
  if (grossCapacity < investmentGoal) {
    return {
      light: "yellow",
      reason: `investment goal only partially fundable (${grossCapacity} of ${investmentGoal} centavos)`,
    };
  }
  if (monthNet < 0) {
    return {
      light: "yellow",
      reason: "drawing down the reserve buffer this month",
    };
  }
  return {
    light: "green",
    reason: "on track: reserve kept and investment goal fully fundable",
  };
}

export function buildProjection(input: ProjectionInput): MonthProjection[] {
  const { startingBalance, startMonth, horizonMonth, targets } = input;
  const months = monthRange(startMonth, horizonMonth);

  const buckets = new Map<string, MonthBucket>();
  for (const month of months) {
    buckets.set(month, { income: 0, expenses: 0, investment: 0 });
  }

  const applyTransaction = (txn: Transaction): void => {
    const bucket = buckets.get(monthOf(txn.date));
    if (!bucket) return; // outside the projection window — ignored
    if (txn.type === "income") bucket.income += txn.amount;
    else if (txn.type === "expense") bucket.expenses += txn.amount;
    else bucket.investment += txn.amount;
  };

  for (const txn of input.transactions) applyTransaction(txn);
  if (input.hypotheticals) {
    for (const txn of input.hypotheticals) applyTransaction(txn);
  }

  const horizonIndex = monthIndex(horizonMonth);
  for (const rule of input.recurringRules) {
    if (!rule.active) continue;
    const ruleStart = monthIndex(rule.startMonth);
    const ruleEnd = rule.endMonth ? monthIndex(rule.endMonth) : horizonIndex;
    for (const month of months) {
      const mi = monthIndex(month);
      if (mi < ruleStart || mi > ruleEnd) continue;
      const bucket = buckets.get(month)!;
      if (rule.type === "income") bucket.income += rule.amount;
      else if (rule.type === "expense") bucket.expenses += rule.amount;
      else bucket.investment += rule.amount;
    }
  }

  const projection: MonthProjection[] = [];
  let previousEndingBalance = startingBalance;

  for (const month of months) {
    const bucket = buckets.get(month)!;
    const discretionary = bucket.income - bucket.expenses;
    const balanceBeforeInvesting = previousEndingBalance + discretionary;
    const endingBalance = balanceBeforeInvesting - bucket.investment;
    const roomAboveReserve = balanceBeforeInvesting - targets.minimumReserve;
    const grossCapacity = Math.max(
      0,
      Math.min(discretionary, roomAboveReserve),
    );
    const investable = Math.max(0, grossCapacity - bucket.investment);
    const monthNet = endingBalance - previousEndingBalance;

    const { light, reason } = classify(
      endingBalance,
      grossCapacity,
      targets.monthlyInvestmentGoal,
      monthNet,
      targets.minimumReserve,
    );

    projection.push({
      month,
      income: bucket.income,
      expenses: bucket.expenses,
      endingBalance,
      investable,
      light,
      reason,
    });

    previousEndingBalance = endingBalance;
  }

  return projection;
}
