import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { DashboardResponse } from "@pft/shared";
import { Dashboard } from "./Dashboard.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";

const dashboard: DashboardResponse = {
  currentMonth: {
    month: "2026-07",
    income: 800_000,
    expenses: 300_000,
    endingBalance: 1_500_000,
    investable: 500_000,
    light: "green",
    reason: "on track: reserve kept and investment goal fully fundable",
    byCategory: [{ categoryId: "c1", name: "Food", total: 45_000 }],
  },
  projection: [
    {
      month: "2026-07",
      income: 800_000,
      expenses: 300_000,
      endingBalance: 1_500_000,
      investable: 500_000,
      light: "green",
      reason: "on track",
    },
    {
      month: "2026-08",
      income: 800_000,
      expenses: 400_000,
      endingBalance: 1_900_000,
      investable: 400_000,
      light: "yellow",
      reason: "investment goal only partially fundable (400000 of 500000 centavos)",
    },
  ],
  netWorth: 2_500_000,
};

function stubFetch(status: number, body: unknown) {
  const text = body === undefined ? "" : JSON.stringify(body);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      new Response(text.length > 0 ? text : null, {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    ),
  );
}

function renderDashboard() {
  return render(
    <AuthProvider client={fakeAuthClient({ initialSession: { userId: "u", token: "t" } })}>
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    </AuthProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Dashboard", () => {
  it("shows a loading state first", () => {
    stubFetch(200, dashboard);
    renderDashboard();
    expect(screen.getByText(/carregando painel/i)).toBeInTheDocument();
  });

  it("renders summary, net worth, by-category, and projection with lights", async () => {
    stubFetch(200, dashboard);
    renderDashboard();

    await waitFor(() =>
      expect(screen.getByTestId("income")).toHaveTextContent("8.000,00"),
    );
    expect(screen.getByTestId("expenses")).toHaveTextContent("3.000,00");
    expect(screen.getByTestId("investable")).toHaveTextContent("5.000,00");
    expect(screen.getByTestId("net-worth")).toHaveTextContent("25.000,00");

    // by-category breakdown
    expect(screen.getByText("Food")).toBeInTheDocument();
    expect(screen.getByText(/450,00/)).toBeInTheDocument();

    // projection timeline with both months and their balances
    expect(screen.getByTestId("balance-2026-07")).toBeInTheDocument();
    expect(screen.getByTestId("balance-2026-08")).toBeInTheDocument();

    // the PRD yellow month shows the investment-goal reason
    expect(screen.getByText(/investment goal only partially fundable/i)).toBeInTheDocument();
    // at least one "Atenção" (yellow) badge is present
    expect(screen.getAllByText("Atenção").length).toBeGreaterThanOrEqual(1);
  });

  it("shows a welcome prompt when settings are not configured (404)", async () => {
    stubFetch(404, { error: { code: "not_found", message: "settings not configured" } });
    renderDashboard();
    await waitFor(() =>
      expect(screen.getByText(/configure suas metas/i)).toBeInTheDocument(),
    );
  });

  it("shows an error with retry when the request fails", async () => {
    stubFetch(500, { error: { code: "internal_error", message: "boom" } });
    renderDashboard();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: /tentar novamente/i }),
    ).toBeInTheDocument();
  });
});
