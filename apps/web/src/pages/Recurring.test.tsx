import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { RecurringRule } from "@pft/shared";
import { Recurring } from "./Recurring.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";

type FetchImpl = (url: string, init?: RequestInit) => Response | Promise<Response>;

function json(status: number, body?: unknown): Response {
  const text = body === undefined ? null : JSON.stringify(body);
  return new Response(text, {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function rule(o: Partial<RecurringRule> = {}): RecurringRule {
  return {
    id: "r1",
    userId: "u",
    type: "income",
    amount: 800_000,
    categoryId: null,
    dayOfMonth: 5,
    startMonth: "2026-06",
    endMonth: null,
    active: true,
    note: "salary",
    ...o,
  };
}

function setup(impl: FetchImpl) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
    impl(url, init),
  );
  vi.stubGlobal("fetch", fetchMock);
  render(
    <AuthProvider client={fakeAuthClient({ initialSession: { userId: "u", token: "t" } })}>
      <MemoryRouter>
        <Recurring />
      </MemoryRouter>
    </AuthProvider>,
  );
  return fetchMock;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Recurring", () => {
  it("lists existing rules", async () => {
    setup((url) => (url.endsWith("/api/recurring") ? json(200, [rule()]) : json(200, {})));
    await waitFor(() => expect(screen.getByText(/salary/)).toBeInTheDocument());
    expect(screen.getByText(/dia 5/)).toBeInTheDocument();
  });

  it("adds a new rule then reloads the list", async () => {
    let list: RecurringRule[] = [];
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/recurring") && method === "GET") return json(200, list);
      if (url.endsWith("/api/recurring") && method === "POST") {
        list = [rule({ note: "rent", type: "expense", amount: 300_000 })];
        return json(201, list[0]);
      }
      return json(200, {});
    });
    await waitFor(() =>
      expect(screen.getByText(/nenhuma recorrência/i)).toBeInTheDocument(),
    );
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "3000");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(screen.getByText(/· rent/)).toBeInTheDocument());

    const posted = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/api/recurring") &&
        (init as RequestInit)?.method === "POST",
    );
    const body = JSON.parse((posted![1] as RequestInit).body as string);
    expect(body.amount).toBe(300_000);
  });

  it("pauses a rule via PATCH active=false", async () => {
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/recurring") && method === "GET") return json(200, [rule()]);
      if (url.includes("/api/recurring/") && method === "PATCH") return json(200, rule({ active: false }));
      return json(200, {});
    });
    await waitFor(() => expect(screen.getByText(/salary/)).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Pausar" }));

    const patch = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).includes("/api/recurring/") &&
        (init as RequestInit)?.method === "PATCH",
    );
    expect(JSON.parse((patch![1] as RequestInit).body as string)).toEqual({
      active: false,
    });
  });

  it("deletes a rule", async () => {
    const fetchMock = setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/recurring") && method === "GET") return json(200, [rule()]);
      if (url.includes("/api/recurring/") && method === "DELETE") return json(204);
      return json(200, {});
    });
    await waitFor(() => expect(screen.getByText(/salary/)).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
    const deleted = fetchMock.mock.calls.some(
      ([url, init]) =>
        String(url).includes("/api/recurring/") &&
        (init as RequestInit)?.method === "DELETE",
    );
    expect(deleted).toBe(true);
  });
});
