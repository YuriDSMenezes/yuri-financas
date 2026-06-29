import { describe, expect, it } from "vitest";
import {
  acceptsTransactionBody,
  buildSampleDashboard,
} from "./backendConsumer.js";
import { newQuickExpense, toMonthRows } from "./webConsumer.js";

describe("shared types integration smoke", () => {
  it("a back-end-style module imports the shared types and produces a DashboardResponse", () => {
    const dashboard = buildSampleDashboard();
    expect(dashboard.netWorth).toBe(2500000);
    expect(dashboard.currentMonth.light).toBe("green");
  });

  it("a web-style module imports the shared types and projects view rows", () => {
    const rows = toMonthRows(buildSampleDashboard());
    expect(rows).toEqual([
      { month: "2026-06", color: "green", label: "all targets met" },
    ]);
  });

  it("both sides agree on the request-body contract", () => {
    const body = newQuickExpense(100000, "2026-07-01");
    expect(acceptsTransactionBody(body)).toBe(true);
  });
});
