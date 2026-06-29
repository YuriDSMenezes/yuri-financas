import { describe, expect, it } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "./AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";
import type { AuthSession } from "./types.js";

const session: AuthSession = { userId: "u1", token: "t1" };

function Probe() {
  const { session, loading, signIn, signOut } = useAuth();
  return (
    <div>
      <span data-testid="state">
        {loading ? "loading" : session ? `in:${session.userId}` : "out"}
      </span>
      <button onClick={() => void signIn("e", "p")}>in</button>
      <button onClick={() => void signOut()}>out</button>
    </div>
  );
}

describe("AuthProvider", () => {
  it("loads an existing session on mount", async () => {
    render(
      <AuthProvider client={fakeAuthClient({ initialSession: session })}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("in:u1"),
    );
  });

  it("signIn sets the session and signOut clears it", async () => {
    render(
      <AuthProvider client={fakeAuthClient({ signInResult: session })}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("out"),
    );
    await userEvent.click(screen.getByText("in"));
    expect(screen.getByTestId("state")).toHaveTextContent("in:u1");
    await userEvent.click(screen.getByText("out"));
    expect(screen.getByTestId("state")).toHaveTextContent("out");
  });

  it("reacts to external auth changes via onAuthChange", async () => {
    const client = fakeAuthClient({ initialSession: null });
    render(
      <AuthProvider client={client}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("out"),
    );
    act(() => client.emit(session));
    expect(screen.getByTestId("state")).toHaveTextContent("in:u1");
  });

  it("throws when useAuth is used outside a provider", () => {
    function Bare() {
      useAuth();
      return null;
    }
    expect(() => render(<Bare />)).toThrow(/within an AuthProvider/);
  });
});
