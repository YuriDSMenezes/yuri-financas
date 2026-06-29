import type { AuthClient, AuthSession } from "../auth/types.js";

/** Configurable in-memory AuthClient for tests. */
export function fakeAuthClient(
  options: {
    initialSession?: AuthSession | null;
    signInResult?: AuthSession | "fail";
  } = {},
): AuthClient & { emit: (s: AuthSession | null) => void } {
  let listener: ((s: AuthSession | null) => void) | null = null;
  const initial = options.initialSession ?? null;
  return {
    getSession: async () => initial,
    signIn: async () => {
      if (options.signInResult === "fail" || !options.signInResult) {
        throw new Error("invalid credentials");
      }
      return options.signInResult;
    },
    signOut: async () => {},
    onAuthChange: (cb) => {
      listener = cb;
      return () => {
        listener = null;
      };
    },
    emit: (s) => listener?.(s),
  };
}
