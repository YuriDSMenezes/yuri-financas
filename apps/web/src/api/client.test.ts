import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError, createApiClient } from "./client.js";

function mockFetch(status: number, body: unknown) {
  const text = body === undefined ? "" : JSON.stringify(body);
  const responseBody = text.length > 0 ? text : null;
  return vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(responseBody, {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createApiClient", () => {
  it("attaches the current JWT to requests when present", async () => {
    const fetchMock = mockFetch(200, { ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const client = createApiClient({
      baseUrl: "http://api.test",
      getToken: () => "jwt-abc",
    });
    await client.get("/dashboard");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://api.test/dashboard");
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: "Bearer jwt-abc",
    });
  });

  it("omits the Authorization header when there is no token", async () => {
    const fetchMock = mockFetch(200, {});
    vi.stubGlobal("fetch", fetchMock);
    const client = createApiClient({
      baseUrl: "http://api.test",
      getToken: () => null,
    });
    await client.get("/dashboard");
    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("surfaces a server error envelope as a typed ApiClientError", async () => {
    vi.stubGlobal(
      "fetch",
      mockFetch(400, { error: { code: "validation_error", message: "bad amount" } }),
    );
    const client = createApiClient({ baseUrl: "", getToken: () => "t" });
    await expect(client.post("/transactions", {})).rejects.toMatchObject({
      status: 400,
      code: "validation_error",
      message: "bad amount",
    });
    await expect(client.post("/transactions", {})).rejects.toBeInstanceOf(
      ApiClientError,
    );
  });

  it("supports PUT and PATCH verbs", async () => {
    const fetchMock = mockFetch(200, { ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const client = createApiClient({ baseUrl: "", getToken: () => null });
    await client.put("/settings", { a: 1 });
    await client.patch("/x/1", { b: 2 });
    expect((fetchMock.mock.calls[0]![1] as RequestInit).method).toBe("PUT");
    expect((fetchMock.mock.calls[1]![1] as RequestInit).method).toBe("PATCH");
  });

  it("falls back to http_error when the error body has no envelope", async () => {
    vi.stubGlobal("fetch", mockFetch(500, undefined));
    const client = createApiClient({ baseUrl: "", getToken: () => null });
    await expect(client.get("/x")).rejects.toMatchObject({
      status: 500,
      code: "http_error",
    });
  });

  it("serializes a JSON body and returns null on a 204 no-content response", async () => {
    const fetchMock = mockFetch(204, undefined);
    vi.stubGlobal("fetch", fetchMock);
    const client = createApiClient({ baseUrl: "", getToken: () => null });
    const result = await client.del("/transactions/1");
    expect(result).toBeNull();
  });
});
