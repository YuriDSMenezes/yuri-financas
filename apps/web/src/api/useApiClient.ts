import { useMemo } from "react";
import { useAuth } from "../auth/AuthContext.js";
import { API_BASE_URL } from "../config.js";
import { createApiClient, type ApiClient } from "./client.js";

/** An API client bound to the current session's token. */
export function useApiClient(): ApiClient {
  const { session } = useAuth();
  return useMemo(
    () =>
      createApiClient({
        baseUrl: API_BASE_URL,
        getToken: () => session?.token ?? null,
      }),
    [session],
  );
}
