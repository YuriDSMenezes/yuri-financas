/**
 * Supabase-backed AuthClient (ADR-002). Excluded from coverage — thin external
 * adapter exercised in the real app, not unit tests.
 */
import { createClient, type Session } from "@supabase/supabase-js";
import type { AuthClient, AuthSession } from "./types.js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

function mapSession(session: Session | null): AuthSession | null {
  return session
    ? { userId: session.user.id, token: session.access_token }
    : null;
}

export const supabaseAuthClient: AuthClient = {
  async getSession() {
    const { data } = await supabase.auth.getSession();
    return mapSession(data.session);
  },
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    const session = mapSession(data.session);
    if (error || !session) {
      throw new Error(error?.message ?? "login failed");
    }
    return session;
  },
  async signOut() {
    await supabase.auth.signOut();
  },
  onAuthChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(mapSession(session));
    });
    return () => data.subscription.unsubscribe();
  },
};
