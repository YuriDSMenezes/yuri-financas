import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { InvestmentBalance } from "@pft/shared";
import { Investments } from "./Investments.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";

type FetchImpl = (url: string, init?: RequestInit) => Response | Promise<Response>;

function json(status: number, body?: unknown): Response {
  const text = body === undefined ? null : JSON.stringify(body);
  return new Response(text, { status, headers: { "Content-Type": "application/json" } });
}

function balance(o: Partial<InvestmentBalance> = {}): InvestmentBalance {
  return {
    id: "b1",
    userId: "u",
    name: "Tesouro Selic",
    balance: 1_500_000,
    asOfDate: "2026-06-28",
    ...o,
  };
}

function setup(impl: FetchImpl) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => impl(url, init));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <AuthProvider client={fakeAuthClient({ initialSession: { userId: "u", token: "t" } })}>
      <MemoryRouter>
        <Investments />
      </MemoryRouter>
    </AuthProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.restoreAllMocks());

describe("Investments", () => {
  it("lists balances and shows the net-worth total", async () => {
    setup((url) =>
      url.endsWith("/api/investments")
        ? json(200, [balance(), balance({ id: "b2", name: "CDB", balance: 1_000_000 })])
        : json(200, {}),
    );
    await waitFor(() => expect(screen.getByText("Tesouro Selic")).toBeInTheDocument());
    // 1.500.000 + 1.000.000 = 2.500.000 centavos → R$ 25.000,00
    expect(screen.getByTestId("net-worth")).toHaveTextContent("25.000,00");
  });

  it("adds a new balance via POST then reloads", async () => {
    let list: InvestmentBalance[] = [];
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/investments") && method === "GET") return json(200, list);
      if (url.endsWith("/api/investments") && method === "POST") {
        list = [balance({ name: "CDB", balance: 1_000_000 })];
        return json(201, list[0]);
      }
      return json(200, {});
    });
    await waitFor(() => expect(screen.getByText(/nenhum investimento/i)).toBeInTheDocument());
    await userEvent.type(screen.getByLabelText("Nome"), "CDB");
    await userEvent.type(screen.getByLabelText(/saldo atual/i), "10000");
    await userEvent.click(screen.getByRole("button", { name: "Salvar saldo" }));
    await waitFor(() => expect(screen.getByText("CDB")).toBeInTheDocument());

    const post = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/api/investments") && (init as RequestInit)?.method === "POST",
    );
    expect(JSON.parse((post![1] as RequestInit).body as string).balance).toBe(1_000_000);
  });

  it("records a contribution as an investment-type transaction", async () => {
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/investments") && method === "GET") return json(200, []);
      if (url.endsWith("/api/transactions") && method === "POST") return json(201, { id: "t1" });
      return json(200, {});
    });
    await waitFor(() => expect(screen.getByText(/nenhum investimento/i)).toBeInTheDocument());
    await userEvent.type(screen.getByLabelText(/valor do aporte/i), "2000");
    await userEvent.click(screen.getByRole("button", { name: "Registrar aporte" }));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith("/api/transactions") &&
          (init as RequestInit)?.method === "POST",
      );
      expect(post).toBeTruthy();
      expect(JSON.parse((post![1] as RequestInit).body as string)).toMatchObject({
        type: "investment",
        amount: 200_000,
      });
    });
  });
});
