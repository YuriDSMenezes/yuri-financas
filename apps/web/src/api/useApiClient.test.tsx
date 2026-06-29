import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { useApiClient } from "./useApiClient.js";
import { AuthProvider } from "../auth/AuthContext.js";
import { fakeAuthClient } from "../test/fakeAuthClient.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useApiClient", () => {
  it("issues authenticated requests using the current session token", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      new Response("{}", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const client = fakeAuthClient({ initialSession: { userId: "u", token: "t" } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthProvider client={client}>{children}</AuthProvider>
    );
    const { result } = renderHook(() => useApiClient(), { wrapper });

    // The session loads asynchronously; retry until the bound client attaches it.
    await waitFor(async () => {
      await result.current.get("/dashboard");
      const lastInit = fetchMock.mock.calls.at(-1)![1] as RequestInit;
      expect((lastInit.headers as Record<string, string>).Authorization).toBe(
        "Bearer t",
      );
    });
  });
});
