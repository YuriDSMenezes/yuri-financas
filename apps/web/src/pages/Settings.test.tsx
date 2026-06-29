import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Settings } from "./Settings.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";

type FetchImpl = (url: string, init?: RequestInit) => Response | Promise<Response>;

function json(status: number, body?: unknown): Response {
  const text = body === undefined ? null : JSON.stringify(body);
  return new Response(text, { status, headers: { "Content-Type": "application/json" } });
}

function setup(impl: FetchImpl) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => impl(url, init));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <AuthProvider client={fakeAuthClient({ initialSession: { userId: "u", token: "t" } })}>
      <MemoryRouter initialEntries={["/settings"]}>
        <Routes>
          <Route path="/settings" element={<Settings />} />
          <Route path="/" element={<div>PAINEL</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.restoreAllMocks());

describe("Settings", () => {
  it("blocks save when required amounts are invalid", async () => {
    const fetchMock = setup((url) =>
      url.endsWith("/api/settings") ? json(404, { error: { code: "not_found", message: "x" } }) : json(200, {}),
    );
    await userEvent.click(screen.getByRole("button", { name: "Salvar metas" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    const put = fetchMock.mock.calls.some(
      ([, init]) => (init as RequestInit)?.method === "PUT",
    );
    expect(put).toBe(false);
  });

  it("saves targets via PUT and navigates to the dashboard", async () => {
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/settings") && method === "GET")
        return json(404, { error: { code: "not_found", message: "x" } });
      if (url.endsWith("/api/settings") && method === "PUT") return json(200, {});
      return json(200, {});
    });

    await userEvent.type(screen.getByLabelText(/saldo inicial/i), "10000");
    await userEvent.type(screen.getByLabelText(/meta de investimento/i), "2000");
    await userEvent.type(screen.getByLabelText(/reserva mínima/i), "5000");
    await userEvent.click(screen.getByRole("button", { name: "Salvar metas" }));

    await waitFor(() => expect(screen.getByText("PAINEL")).toBeInTheDocument());
    const put = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/api/settings") && (init as RequestInit)?.method === "PUT",
    );
    const body = JSON.parse((put![1] as RequestInit).body as string);
    expect(body).toMatchObject({
      startingBalance: 1_000_000,
      monthlyInvestmentGoal: 200_000,
      minimumReserve: 500_000,
      currency: "BRL",
    });
  });

  it("prefills the form from existing settings", async () => {
    setup((url) =>
      url.endsWith("/api/settings")
        ? json(200, {
            userId: "u",
            startingBalance: 1_000_000,
            startingMonth: "2026-06",
            horizonMonth: "2026-12",
            monthlyInvestmentGoal: 200_000,
            minimumReserve: 500_000,
            currency: "BRL",
          })
        : json(200, {}),
    );
    const reserve = (await screen.findByLabelText(/reserva mínima/i)) as HTMLInputElement;
    await waitFor(() => expect(reserve.value).toBe("5000,00"));
  });
});
