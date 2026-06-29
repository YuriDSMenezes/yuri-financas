import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { App } from "./App.js";
import { AuthProvider } from "./auth/AuthContext.js";
import { fakeAuthClient } from "./test/fakeAuthClient.js";
import type { AuthClient } from "./auth/types.js";

const session = { userId: "owner-1", token: "tkn" };

function renderApp(client: AuthClient, route = "/") {
  return render(
    <AuthProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  // The Dashboard fetches on mount; return 404 so it settles into the welcome
  // state quickly without real network access.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      new Response(
        JSON.stringify({ error: { code: "not_found", message: "no settings" } }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      ),
    ),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App routing + auth", () => {
  it("redirects an unauthenticated user to the login screen", async () => {
    renderApp(fakeAuthClient({ initialSession: null }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument(),
    );
  });

  it("renders the dashboard shell when a session is already present (persisted across reload)", async () => {
    renderApp(fakeAuthClient({ initialSession: session }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument(),
    );
  });

  it("logs in via the form and lands on the authenticated shell", async () => {
    renderApp(fakeAuthClient({ initialSession: null, signInResult: session }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument(),
    );
    await userEvent.type(screen.getByLabelText("E-mail"), "me@test.com");
    await userEvent.type(screen.getByLabelText("Senha"), "secret");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument(),
    );
  });

  it("logs out from the shell and returns to login", async () => {
    renderApp(fakeAuthClient({ initialSession: session }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument(),
    );
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument(),
    );
  });

  it("shows an error message when login fails", async () => {
    renderApp(fakeAuthClient({ initialSession: null, signInResult: "fail" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument(),
    );
    await userEvent.type(screen.getByLabelText("E-mail"), "me@test.com");
    await userEvent.type(screen.getByLabelText("Senha"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
  });
});
