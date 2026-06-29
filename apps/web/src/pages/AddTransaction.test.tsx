import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AddTransaction } from "./AddTransaction.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";
import { todayIso } from "../format/parseAmount.js";

type FetchImpl = (url: string, init?: RequestInit) => Response | Promise<Response>;

function json(status: number, body?: unknown): Response {
  const text = body === undefined ? null : JSON.stringify(body);
  return new Response(text, {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function setup(impl: FetchImpl) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
    impl(url, init),
  );
  vi.stubGlobal("fetch", fetchMock);
  render(
    <AuthProvider client={fakeAuthClient({ initialSession: { userId: "u", token: "t" } })}>
      <MemoryRouter initialEntries={["/add"]}>
        <Routes>
          <Route path="/add" element={<AddTransaction />} />
          <Route path="/" element={<div>PAINEL</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
  return fetchMock;
}

const defaultImpl: FetchImpl = (url, init) => {
  const method = init?.method ?? "GET";
  if (url.endsWith("/api/categories") && method === "GET") return json(200, []);
  if (url.endsWith("/api/transactions") && method === "POST")
    return json(201, { id: "t1" });
  if (url.endsWith("/api/categories") && method === "POST")
    return json(201, { id: "c-new", userId: "u", name: "Mercado", archived: false });
  return json(200, {});
};

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("AddTransaction", () => {
  it("defaults the date to today", async () => {
    setup(defaultImpl);
    const dateInput = screen.getByLabelText("Data") as HTMLInputElement;
    await waitFor(() => expect(dateInput.value).toBe(todayIso()));
  });

  it("blocks submit when the amount is invalid and shows an error", async () => {
    const fetchMock = setup(defaultImpl);
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/valor válido/i);
    const posted = fetchMock.mock.calls.some(
      ([url, init]) =>
        String(url).endsWith("/api/transactions") &&
        (init as RequestInit)?.method === "POST",
    );
    expect(posted).toBe(false);
  });

  it("submits a future-dated expense and navigates back to the dashboard", async () => {
    const fetchMock = setup(defaultImpl);
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "1.234,56");
    const dateInput = screen.getByLabelText("Data");
    await userEvent.clear(dateInput);
    await userEvent.type(dateInput, "2099-12-31");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(screen.getByText("PAINEL")).toBeInTheDocument());

    const post = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/api/transactions") &&
        (init as RequestInit)?.method === "POST",
    );
    expect(post).toBeTruthy();
    const body = JSON.parse((post![1] as RequestInit).body as string);
    expect(body).toMatchObject({
      type: "expense",
      amount: 123456,
      date: "2099-12-31",
      categoryId: null,
    });
  });

  it("preselects the last-used category from localStorage", async () => {
    localStorage.setItem("pft.lastCategory", "Mercado");
    setup(defaultImpl);
    const categoryInput = screen.getByLabelText("Categoria") as HTMLInputElement;
    expect(categoryInput.value).toBe("Mercado");
  });

  it("surfaces a server validation error", async () => {
    setup((url, init) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/api/categories")) return json(200, []);
      if (url.endsWith("/api/transactions") && method === "POST")
        return json(400, { error: { code: "validation_error", message: "amount" } });
      return json(200, {});
    });
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "10");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/não foi possível salvar/i),
    );
  });
});
